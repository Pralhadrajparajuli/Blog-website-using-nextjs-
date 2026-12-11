"use client";

import { useState } from "react";
import {
  FaFacebookF,
  FaLink,
  FaWhatsapp,
  FaXTwitter,
} from "react-icons/fa6";

export default function StoryShare({ title }: { title: string }) {
  const [message, setMessage] = useState("");

  async function copyStoryLink(successMessage: string) {
    setMessage("");

    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage(successMessage);
    } catch {
      setMessage(
        "Could not copy the link. You can copy it from your browser's address bar.",
      );
    }
  }

  function openShareWindow(url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function shareOnFacebook() {
    const url = new URL("https://www.facebook.com/sharer/sharer.php");
    url.searchParams.set("u", window.location.href);
    url.searchParams.set("quote", title);
    openShareWindow(url.toString());
  }

  function shareOnWhatsApp() {
    const url = new URL("https://wa.me/");
    url.searchParams.set("text", `${title} ${window.location.href}`);
    openShareWindow(url.toString());
  }

  function shareOnX() {
    const url = new URL("https://twitter.com/intent/tweet");
    url.searchParams.set("url", window.location.href);
    url.searchParams.set("text", title);
    openShareWindow(url.toString());
  }

  const buttonClassName =
    "inline-flex min-h-10 items-center justify-center gap-2 border border-line px-4 text-xs font-bold text-green transition-colors hover:border-green hover:bg-green hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green motion-reduce:transition-none";

  return (
    <section
      className="mt-10 border-t border-line pt-8"
      aria-labelledby="share-story-heading"
    >
      <h2
        className="mb-2 font-serif text-2xl font-normal tracking-[-0.5px]"
        id="share-story-heading"
      >
        Enjoyed reading this story?
      </h2>
      <p className="text-sm text-muted">Share it with your friends!</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className={buttonClassName}
          type="button"
          onClick={shareOnFacebook}
        >
          <FaFacebookF className="size-4 shrink-0" aria-hidden="true" />
          Facebook
        </button>
        <button
          className={buttonClassName}
          type="button"
          onClick={shareOnWhatsApp}
        >
          <FaWhatsapp className="size-4 shrink-0" aria-hidden="true" />
          WhatsApp
        </button>
        <button className={buttonClassName} type="button" onClick={shareOnX}>
          <FaXTwitter className="size-4 shrink-0" aria-hidden="true" />
          X
        </button>
        <button
          className={buttonClassName}
          type="button"
          onClick={() => void copyStoryLink("Story link copied.")}
        >
          <FaLink className="size-4 shrink-0" aria-hidden="true" />
          Copy Link
        </button>
      </div>
      <p className="mt-3 min-h-5 text-xs text-muted" role="status" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
