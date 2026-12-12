"use client";

import { useEffect } from "react";

const DEFAULT_SRC = "https://cdn.bookero.pl/plugin/v2/js/bookero-compiled.js";

declare global {
  interface Window {
    bookero_config?: Record<string, unknown>;
  }
}

/**
 * Widżet rezerwacji Bookero (D-09) w miejscu znacznika `div.wp-bookero` z treści przeniesionej
 * z WordPressa (np. rezerwacja wiaty). Skrypt ładujemy tylko z domeny bookero.pl.
 */
export default function BookeroWidget() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".wp-bookero[data-bookero-id]");
    if (!el || document.getElementById("bookero-loader")) return;
    el.id = "bookero";
    window.bookero_config = {
      id: el.dataset.bookeroId,
      container: "bookero",
      type: el.dataset.bookeroType || "calendar",
      position: "",
      plugin_css: true,
      lang: "pl",
    };
    let src = el.dataset.bookeroSrc || DEFAULT_SRC;
    if (src.startsWith("//")) src = `https:${src}`;
    try {
      if (!new URL(src).hostname.endsWith("bookero.pl")) src = DEFAULT_SRC;
    } catch {
      src = DEFAULT_SRC;
    }
    const s = document.createElement("script");
    s.id = "bookero-loader";
    s.src = src;
    s.async = true;
    document.body.appendChild(s);
  }, []);
  return null;
}
