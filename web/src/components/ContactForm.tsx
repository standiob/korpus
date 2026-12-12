"use client";

import Link from "next/link";
import { useState } from "react";

const input =
  "w-full rounded border border-ink/20 bg-white px-3 py-2 focus:border-brown focus:outline-none";

/** Formularz kontaktowy ze strony głównej (zastępuje Contact Form 7 z WordPressa). */
export default function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: f.get("name"),
        email: f.get("email"),
        message: f.get("message"),
        privacyAccepted: f.get("privacy") === "on",
        website: f.get("website") || undefined,
      }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : "error");
  }

  if (state === "sent") {
    return <p className="rounded bg-sand p-6 text-center">Dziękujemy! Odpowiemy najszybciej, jak się da.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-4">
        <input name="name" required minLength={2} placeholder="Imię i nazwisko" className={input} />
        <input name="email" type="email" required placeholder="E-mail" className={input} />
      </div>
      <textarea name="message" required minLength={5} rows={6} placeholder="Wiadomość" className={input} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="flex gap-2 text-sm">
        <input type="checkbox" name="privacy" required className="mt-1" />
        <span>
          Wyrażam zgodę na przetwarzanie moich danych w celu odpowiedzi na wiadomość (
          <Link href="/polityka-plikow-cookies-eu" className="text-sea underline">
            polityka prywatności
          </Link>
          ).
        </span>
      </label>
      {state === "error" && (
        <p className="text-danger">Nie udało się wysłać wiadomości. Spróbuj ponownie albo napisz na Facebooku.</p>
      )}
      <p>
        <button type="submit" disabled={state === "sending"} className="rounded bg-sea px-7 py-3 font-display font-bold uppercase tracking-[1px] text-white transition-colors hover:bg-brown disabled:opacity-50">
          {state === "sending" ? "Wysyłanie…" : "Wyślij"}
        </button>
      </p>
    </form>
  );
}
