"use client";

import { useEffect } from "react";

const DEFAULT_SRC = "https://cdn.bookero.pl/plugin/v2/js/bookero-compiled.js";

declare global {
  interface Window {
    bookero_config?: unknown;
  }
}

const isBookeroHost = (h: string) => h === "bookero.pl" || h.endsWith(".bookero.pl");

/**
 * Widżet rezerwacji Bookero (D-09) w miejscu znacznika `div.wp-bookero` z treści przeniesionej
 * z WordPressa (np. rezerwacja wiaty). Konfiguracja jak na starej stronie: tablica z
 * `custom_config` (wybór usługi lub kategorii). Skrypt ładujemy tylko z domeny bookero.pl.
 */
export default function BookeroWidget() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".wp-bookero[data-bookero-id]");
    if (!el) return;
    el.id = "bookero";
    let custom: Record<string, unknown> = {};
    try {
      custom = el.dataset.bookeroCustom ? JSON.parse(el.dataset.bookeroCustom) : {};
    } catch {
      /* bez custom_config — domyślna usługa konta */
    }
    const config = {
      id: el.dataset.bookeroId,
      container: "bookero",
      type: el.dataset.bookeroType || "calendar",
      position: "",
      plugin_css: true,
      lang: "pl",
      custom_config: custom,
    };
    window.bookero_config = [config];

    // Skrypt Bookero inicjuje się raz na załadowanie strony; po nawigacji w aplikacji (bez
    // przeładowania) ładujemy go od nowa, żeby widżet nie znikał.
    document.getElementById("bookero-loader")?.remove();
    let src = el.dataset.bookeroSrc || DEFAULT_SRC;
    if (src.startsWith("//")) src = `https:${src}`;
    try {
      if (!isBookeroHost(new URL(src).hostname)) src = DEFAULT_SRC;
    } catch {
      src = DEFAULT_SRC;
    }
    const s = document.createElement("script");
    s.id = "bookero-loader";
    s.src = `${src}${src.includes("?") ? "&" : "?"}t=${Date.now()}`;
    s.async = true;
    document.body.appendChild(s);
  }, []);
  return null;
}
