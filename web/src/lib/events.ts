import type { KorpusEvent } from "./strapi";
import { priceToGr } from "./pricing";

export type RegistrationState = "open" | "notYet" | "closed" | "disabled" | "full" | "paused";

/**
 * Zapisy online w całym serwisie są wstrzymane, dopóki nie podłączono bramki płatności
 * (PAYMENT_PROVIDER=none albo brak zmiennej). Decyzja D-08.
 */
export function registrationsPaused(): boolean {
  const p = process.env.PAYMENT_PROVIDER;
  return !p || p === "none";
}

/** Stan zapisów wydarzenia (bez limitu miejsc — ten sprawdza API przy wysyłce). */
export function registrationState(event: KorpusEvent, now = new Date()): RegistrationState {
  if (!event.registrationEnabled || !event.options?.length) return "disabled";
  if (registrationsPaused()) return "paused";
  if (event.registrationOpen && now < new Date(event.registrationOpen)) return "notYet";
  const close = event.registrationClose
    ? new Date(event.registrationClose)
    : new Date(event.startDate);
  if (now > close) return "closed";
  return "open";
}

export const STATE_LABEL: Record<RegistrationState, string> = {
  open: "Zapisy otwarte",
  notYet: "Zapisy wkrótce",
  closed: "Zapisy zamknięte",
  disabled: "Bez zapisów online",
  full: "Brak miejsc",
  paused: "Zapisy online wkrótce",
};

export function minPriceGr(event: KorpusEvent): number | null {
  const prices = (event.options ?? []).map((o) => priceToGr(o.price));
  return prices.length ? Math.min(...prices) : null;
}

const DATE_FMT = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Warsaw",
});
const TIME_FMT = new Intl.DateTimeFormat("pl-PL", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Warsaw",
});

export function formatDate(iso: string) {
  return DATE_FMT.format(new Date(iso));
}

/** „14 grudnia 2026, 10:00” albo „14–15 grudnia 2026” dla wydarzeń wielodniowych. */
export function formatEventDate(event: Pick<KorpusEvent, "startDate" | "endDate">) {
  const start = new Date(event.startDate);
  if (event.endDate) {
    const end = new Date(event.endDate);
    if (DATE_FMT.format(start) !== DATE_FMT.format(end)) {
      return `${DATE_FMT.format(start)} – ${DATE_FMT.format(end)}`;
    }
  }
  return `${DATE_FMT.format(start)}, godz. ${TIME_FMT.format(start)}`;
}
