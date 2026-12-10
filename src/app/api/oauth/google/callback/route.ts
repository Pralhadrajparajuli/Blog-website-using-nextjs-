import { NextRequest, NextResponse } from "next/server";
import { createAuthToken, setSessionCookie } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { duplicateKeyError } from "@/lib/http";
import {
  exchangeGoogleCode,
  getGoogleProfile,
  getOAuthRedirectUri,
  isValidOAuthState,
  OAUTH_RETURN_TO_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
} from "@/lib/oauth/google";
import { getSafeReturnPath } from "@/lib/return-to";
import { UserModel } from "@/models/User";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const code = query.get("code");
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const actualState = query.get("state");
  const verifier = request.cookies.get(OAUTH_VERIFIER_COOKIE)?.value;
  const returnTo = getSafeReturnPath(
    request.cookies.get(OAUTH_RETURN_TO_COOKIE)?.value,
  );

  if (
    query.has("error") ||
    !code ||
    !expectedState ||
    !verifier ||
    !isValidOAuthState(expectedState, actualState)
  ) {
    return clearOAuthCookies(
      redirectToLogin(
        request,
        query.has("error") ? "google_cancelled" : "invalid_oauth_response",
      ),
    );
  }

  const accessToken = await exchangeGoogleCode(code, verifier);
  const profile = await getGoogleProfile(accessToken);

  await connectToDatabase();
  let user = await UserModel.findOne({ googleId: profile.sub }).exec();

  if (!user) {
    const existingEmail = await UserModel.exists({ email: profile.email }).exec();
    if (existingEmail) {
      return clearOAuthCookies(redirectToLogin(request, "account_exists"));
    }

    try {
      user = await UserModel.create({
        name: profile.name?.trim().slice(0, 80) || "Google user",
        email: profile.email,
        googleId: profile.sub,
        role: "User",
      });
    } catch (error) {
      if (!duplicateKeyError(error)) {
        throw error;
      }

      user = await UserModel.findOne({ googleId: profile.sub }).exec();
      if (!user) {
        return clearOAuthCookies(redirectToLogin(request, "account_exists"));
      }
    }
  }

  const token = await createAuthToken(user._id.toString());
  const response = NextResponse.redirect(
    new URL(returnTo, getOAuthRedirectUri()),
  );
  setSessionCookie(response, token);
  return clearOAuthCookies(response);
}

function redirectToLogin(request: NextRequest, error: string) {
  const loginUrl = new URL("/login", getOAuthRedirectUri());
  loginUrl.searchParams.set("oauthError", error);
  loginUrl.searchParams.set(
    "next",
    getSafeReturnPath(request.cookies.get(OAUTH_RETURN_TO_COOKIE)?.value),
  );
  return NextResponse.redirect(loginUrl);
}

function clearOAuthCookies(response: NextResponse) {
  for (const name of [
    OAUTH_STATE_COOKIE,
    OAUTH_VERIFIER_COOKIE,
    OAUTH_RETURN_TO_COOKIE,
  ]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }

  response.headers.set("Cache-Control", "no-store");
  return response;
}
