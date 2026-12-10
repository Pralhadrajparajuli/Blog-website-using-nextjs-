"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import BrandMark from "./BrandMark";

export default function AuthForm({
  mode,
  redirectTo = "/dashboard",
  initialMessage = "",
}: {
  mode: "login" | "signup";
  redirectTo?: string;
  initialMessage?: string;
}) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const [message, setMessage] = useState(initialMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const googleOAuthUrl = `/api/oauth/google/start?next=${encodeURIComponent(redirectTo)}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Unable to authenticate.");
      }

      router.push(redirectTo);
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to reach the server. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-[calc(100vh_-_82px)] place-items-center px-5 py-16">
      <section className="w-full max-w-[440px] border border-line bg-white p-8 shadow-[0_16px_50px_rgb(32_52_45/8%)] sm:p-10">
        <div className="mb-7 flex items-center gap-3">
          <BrandMark className="size-10" />
          <span className="font-serif text-lg font-bold tracking-[-0.7px]">
            The <span className="font-normal italic text-orange">Insight Hub</span>
          </span>
        </div>

        <p className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[1.4px] text-muted uppercase">
          <span className="size-[7px] rounded-full bg-orange" />
          {isSignup ? "Join the community" : "Welcome back"}
        </p>
        <h1 className="mb-3 font-serif text-4xl font-normal tracking-[-1.5px]">
          {isSignup ? "Create your account" : "Log in"}
        </h1>
        <p className="mb-7 text-sm leading-6 text-muted">
          {isSignup
            ? "Create an account to join the conversation and manage your profile."
            : "Log in to manage your account and stories."}
        </p>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {isSignup && (
            <label className="block space-y-2 text-xs font-bold text-ink">
              Name
              <input
                className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors placeholder:text-muted focus:border-green"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Your name"
                minLength={2}
                maxLength={80}
                required
              />
            </label>
          )}

          <label className="block space-y-2 text-xs font-bold text-ink">
            Email address
            <input
              className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors placeholder:text-muted focus:border-green"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              maxLength={254}
              required
            />
          </label>

          <label className="block space-y-2 text-xs font-bold text-ink">
            Password
            <input
              className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors placeholder:text-muted focus:border-green"
              type="password"
              name="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder="8 to 72 characters"
              maxLength={72}
              minLength={8}
              required
            />
          </label>

          {isSignup && (
            <label className="block space-y-2 text-xs font-bold text-ink">
              Confirm password
              <input
                className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors placeholder:text-muted focus:border-green"
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Enter your password again"
                maxLength={72}
                minLength={8}
                required
              />
            </label>
          )}

          <button
            className="flex h-12 w-full items-center justify-center gap-3 bg-green text-sm font-bold text-white transition-colors hover:bg-green-dark"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Please wait..." : isSignup ? "Create account" : "Log in"}
            <span className="text-orange" aria-hidden="true">↗</span>
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[10px] font-bold tracking-[1.2px] text-muted uppercase">
          <span className="h-px flex-1 bg-line" />
          <span>Or continue with</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <a
          className="flex h-12 w-full items-center justify-center border border-line bg-white text-sm font-bold text-ink transition-colors hover:border-green hover:bg-paper"
          href={googleOAuthUrl}
        >
          {isSignup ? "Sign up with Google" : "Continue with Google"}
        </a>

        <p className="mt-5 min-h-10 text-sm leading-5 text-muted" role="status" aria-live="polite">
          {message}
        </p>

        <p className="mt-3 border-t border-line pt-5 text-sm text-muted">
          {isSignup ? "Already have an account?" : "New to The Insight Hub?"}{" "}
          <Link
            className="font-bold text-green underline decoration-orange underline-offset-4"
            href={
              redirectTo === "/dashboard"
                ? isSignup
                  ? "/login"
                  : "/signup"
                : `${isSignup ? "/login" : "/signup"}?next=${encodeURIComponent(redirectTo)}`
            }
          >
            {isSignup ? "Log in" : "Sign up"}
          </Link>
        </p>
      </section>
    </main>
  );
}
