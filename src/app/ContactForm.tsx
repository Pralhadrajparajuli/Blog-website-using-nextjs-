"use client";

import { useState, type FormEvent } from "react";

export default function ContactForm() {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Unable to send your message.");
      }

      setMessage(result.message);
      form.reset();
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
    <form className="space-y-5" onSubmit={handleSubmit}>
      <label className="block space-y-2 text-xs font-bold text-ink">
        Your name
        <input
          className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors focus:border-green"
          type="text"
          name="name"
          autoComplete="name"
          minLength={2}
          maxLength={80}
          required
        />
      </label>

      <label className="block space-y-2 text-xs font-bold text-ink">
        Email address
        <input
          className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors focus:border-green"
          type="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </label>

      <label className="block space-y-2 text-xs font-bold text-ink">
        Subject
        <input
          className="h-12 w-full border border-line bg-paper px-3.5 text-sm font-normal outline-none transition-colors focus:border-green"
          type="text"
          name="subject"
          minLength={3}
          maxLength={120}
          required
        />
      </label>

      <label className="block space-y-2 text-xs font-bold text-ink">
        Message
        <textarea
          className="min-h-40 w-full resize-y border border-line bg-paper px-3.5 py-3 text-sm font-normal outline-none transition-colors focus:border-green"
          name="message"
          minLength={10}
          maxLength={5000}
          required
        />
      </label>

      <button
        className="flex h-12 w-full items-center justify-center gap-3 bg-green text-sm font-bold text-white transition-colors hover:bg-green-dark disabled:cursor-wait disabled:opacity-70"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Sending..." : "Send message"}
        <span className="text-orange" aria-hidden="true">↗</span>
      </button>

      <p className="min-h-5 text-sm leading-5 text-muted" role="status" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
