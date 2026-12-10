"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BrandMark from "./BrandMark";
import type { AuthenticatedUser } from "@/lib/types";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Stories", href: "/blogs" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [authMessage, setAuthMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error ?? "Unable to check your session.");
        }
        if (active) {
          setUser(result.user);
          setAuthMessage("");
        }
      } catch (error) {
        if (active) {
          console.error("Could not check the current session.", error);
          setAuthMessage("Session unavailable");
        }
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    setAuthMessage("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Unable to log out.");
      }
      setUser(null);
      setMenuOpen(false);
      router.refresh();
    } catch (error) {
      setAuthMessage(
        error instanceof Error ? error.message : "Unable to log out.",
      );
    }
  }

  return (
    <header className="sticky top-0 z-20 border-b border-ink/10 bg-paper/95 backdrop-blur-[14px]">
      <div className="relative mx-auto flex h-[82px] w-[min(1200px,_calc(100%_-_64px))] items-center justify-between max-sm:h-[70px] max-sm:w-[calc(100%_-_40px)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5"
          aria-label="The Insight Hub — home"
          onClick={() => setMenuOpen(false)}
        >
          <BrandMark className="size-9" />
          <span className="font-serif text-2xl font-bold tracking-[-1.2px] max-sm:text-[22px]">
            The <span className="font-normal italic text-orange">Insight Hub</span>
          </span>
        </Link>

        <button
          type="button"
          className="hidden size-[42px] flex-col items-center justify-center gap-1.5 rounded-full border border-line bg-transparent max-sm:flex"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
        >
          <span
            className={`h-[1.5px] w-4 bg-ink transition-transform motion-reduce:transition-none ${menuOpen ? "translate-y-[3.75px] rotate-45" : ""}`}
          />
          <span
            className={`h-[1.5px] w-4 bg-ink transition-transform motion-reduce:transition-none ${menuOpen ? "-translate-y-[3.75px] -rotate-45" : ""}`}
          />
        </button>

        <nav
          id="primary-navigation"
          className={`${menuOpen ? "flex" : "hidden"} absolute top-[69px] right-[-20px] left-[-20px] flex-col items-stretch gap-0 border-b border-line bg-paper px-5 pt-2.5 pb-5 shadow-[0_12px_20px_rgb(30_45_38/8%)] sm:static sm:flex sm:h-full sm:flex-row sm:items-center sm:gap-[38px] sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none`}
          aria-label="Primary navigation"
        >
          {navigation.map((item) => {
            const isActive = item.href === pathname;

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`relative inline-flex min-h-12 items-center border-b border-line text-[13px] text-[#60695f] transition-colors hover:text-ink motion-reduce:transition-none sm:h-full sm:min-h-0 sm:border-0 ${isActive ? "text-ink after:absolute after:right-0 after:bottom-5 after:left-0 after:h-0.5 after:bg-orange after:content-[''] max-sm:after:hidden" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center text-[13px] font-bold text-green transition-colors hover:text-orange sm:min-h-0"
                aria-current={pathname === "/dashboard" ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              <button
                type="button"
                className="inline-flex min-h-11 items-center justify-center self-start text-[13px] text-[#60695f] transition-colors hover:text-ink sm:min-h-0 sm:self-auto"
                onClick={() => void handleLogout()}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center text-[13px] text-[#60695f] transition-colors hover:text-ink motion-reduce:transition-none sm:min-h-0"
                aria-current={pathname === "/login" ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center justify-center self-start rounded-[3px] bg-green px-[17px] text-xs font-bold text-white transition-[background,transform] hover:-translate-y-0.5 hover:bg-green-dark motion-reduce:transition-none sm:min-h-0 sm:self-auto sm:py-[13px]"
                aria-current={pathname === "/signup" ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                Sign up <span className="ml-3.5 text-base text-[#f2ad8d]" aria-hidden="true">↗</span>
              </Link>
            </>
          )}
        </nav>
      </div>
      {authMessage && (
        <p className="absolute right-5 top-full z-30 bg-white px-3 py-2 text-xs text-orange shadow" role="status">
          {authMessage}
        </p>
      )}
    </header>
  );
}
