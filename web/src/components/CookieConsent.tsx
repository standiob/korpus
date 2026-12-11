"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import Link from "next/link";

const STORAGE_KEY = "zke-cookie-consent";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type Consent = "granted" | "denied";

/**
 * Banner zgód RODO + warunkowe ładowanie Google Analytics.
 * GA (i jego cookies) ładują się WYŁĄCZNIE po akceptacji użytkownika.
 * Aktywne tylko, gdy skonfigurowano NEXT_PUBLIC_GA_ID.
 */
export default function CookieConsent() {
  // undefined = przed odczytem (SSR/hydracja), null = brak decyzji (pokaż banner)
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined);

  useEffect(() => {
    if (!GA_ID) return;
    const stored = localStorage.getItem(STORAGE_KEY);
    // localStorage niedostępny podczas SSR — odczyt zgody musi nastąpić po montażu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(stored === "granted" || stored === "denied" ? stored : null);
  }, []);

  if (!GA_ID) return null;

  function decide(value: Consent) {
    localStorage.setItem(STORAGE_KEY, value);
    setConsent(value);
  }

  return (
    <>
      {consent === "granted" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}

      {consent === null && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Zgoda na pliki cookies"
          className="fixed inset-x-0 bottom-0 z-[60] border-t border-ink/10 bg-white/95 backdrop-blur"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink/80">
              Używamy plików cookies do statystyk odwiedzin (Google Analytics) wyłącznie za Twoją zgodą.{" "}
              <Link href="/polityka-plikow-cookies-eu" className="text-sea underline">
                Polityka plików cookies
              </Link>
            </p>
            <div className="flex shrink-0 gap-3">
              <button
                type="button"
                onClick={() => decide("denied")}
                className="rounded-lg border border-ink/20 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-sea hover:text-sea"
              >
                Odmów
              </button>
              <button
                type="button"
                onClick={() => decide("granted")}
                className="rounded-lg bg-brown px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sea"
              >
                Akceptuję
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
