import { NextRequest, NextResponse } from "next/server";
import {
  createGoogleAuthorizationUrl,
  OAUTH_COOKIE_MAX_AGE,
  OAUTH_RETURN_TO_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
} from "@/lib/oauth/google";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { authorizationUrl, state, verifier, returnTo } = createGoogleAuthorizationUrl(
    request.nextUrl.searchParams.get("next") ?? undefined,
  );
  const response = NextResponse.redirect(authorizationUrl);

  for (const [name, value] of [
    [OAUTH_STATE_COOKIE, state],
    [OAUTH_VERIFIER_COOKIE, verifier],
    [OAUTH_RETURN_TO_COOKIE, returnTo],
  ]) {
    response.cookies.set(name, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: OAUTH_COOKIE_MAX_AGE,
    });
  }

  response.headers.set("Cache-Control", "no-store");
  return response;
}
