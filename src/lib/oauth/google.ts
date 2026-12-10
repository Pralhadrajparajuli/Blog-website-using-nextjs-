import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getSafeReturnPath } from "@/lib/return-to";

export const OAUTH_STATE_COOKIE = "google_oauth_state";
export const OAUTH_VERIFIER_COOKIE = "google_oauth_verifier";
export const OAUTH_RETURN_TO_COOKIE = "google_oauth_return_to";
export const OAUTH_COOKIE_MAX_AGE = 60 * 10;

interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name?: string;
}

function getGoogleOAuthConfig(): GoogleOAuthConfig {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } =
    process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new Error(
      "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI must be configured.",
    );
  }

  const redirectUri = new URL(GOOGLE_REDIRECT_URI);
  if (
    redirectUri.protocol !== "https:" &&
    !(redirectUri.protocol === "http:" && redirectUri.hostname === "localhost")
  ) {
    throw new Error("GOOGLE_REDIRECT_URI must use HTTPS outside localhost.");
  }

  return {
    clientId: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    redirectUri: redirectUri.toString(),
  };
}

export function createGoogleAuthorizationUrl(returnTo: string | undefined) {
  const config = getGoogleOAuthConfig();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizationUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  return {
    authorizationUrl,
    state,
    verifier,
    returnTo: getSafeReturnPath(returnTo),
  };
}

export function isValidOAuthState(expected: string, actual: string | null) {
  if (!actual) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

export async function exchangeGoogleCode(code: string, verifier: string) {
  const config = getGoogleOAuthConfig();
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: config.redirectUri,
    }),
    cache: "no-store",
  });

  if (!tokenResponse.ok) {
    throw new Error("Google authorization code exchange failed.");
  }

  const tokenData: unknown = await tokenResponse.json();
  if (
    !isRecord(tokenData) ||
    typeof tokenData.access_token !== "string" ||
    !tokenData.access_token
  ) {
    throw new Error("Google returned an invalid token response.");
  }

  return tokenData.access_token;
}

export async function getGoogleProfile(accessToken: string) {
  const profileResponse = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );

  if (!profileResponse.ok) {
    throw new Error("Google profile lookup failed.");
  }

  const profileData: unknown = await profileResponse.json();
  if (
    !isRecord(profileData) ||
    typeof profileData.sub !== "string" ||
    !profileData.sub ||
    typeof profileData.email !== "string" ||
    !profileData.email ||
    profileData.email_verified !== true ||
    (profileData.name !== undefined && typeof profileData.name !== "string")
  ) {
    throw new Error("Google returned an invalid or unverified profile.");
  }

  return {
    sub: profileData.sub,
    email: profileData.email.trim().toLowerCase(),
    name: profileData.name,
  } satisfies GoogleProfile;
}

export function getOAuthRedirectUri() {
  return getGoogleOAuthConfig().redirectUri;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
