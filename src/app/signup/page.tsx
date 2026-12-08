import AuthForm from "../AuthForm";
import { getSafeReturnPath } from "@/lib/return-to";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const redirectTo = getSafeReturnPath(typeof next === "string" ? next : undefined);

  return <AuthForm mode="signup" redirectTo={redirectTo} />;
}
