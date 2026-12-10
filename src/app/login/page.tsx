import AuthForm from "../AuthForm";
import { getSafeReturnPath } from "@/lib/return-to";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    oauthError?: string | string[];
  }>;
}) {
  const { next, oauthError } = await searchParams;
  const redirectTo = getSafeReturnPath(typeof next === "string" ? next : undefined);
  const oauthErrorMessage =
    typeof oauthError === "string"
      ? {
          account_exists:
            "An account with this email already exists. Log in with your password instead.",
          google_cancelled: "Google sign-in was cancelled.",
          invalid_oauth_response:
            "Google sign-in could not be verified. Please try again.",
        }[oauthError]
      : undefined;

  return (
    <AuthForm
      mode="login"
      redirectTo={redirectTo}
      initialMessage={oauthErrorMessage}
    />
  );
}
