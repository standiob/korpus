"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { PBL_BANKS } from "@/lib/payments/banks";
import { formatPln, priceToGr } from "@/lib/pricing";

export interface FormOption {
  name: string;
  price: number | string;
  description?: string | null;
}

interface ParticipantRow {
  firstName: string;
  lastName: string;
  birthDate: string;
  option: string;
}

function isMinorOn(birthDate: string, onDate: string): boolean {
  const b = new Date(birthDate);
  const adult = new Date(b.getFullYear() + 18, b.getMonth(), b.getDate());
  return new Date(onDate) < adult;
}

const ERRORS: Record<string, string> = {
  limit_reached: "Brak wystarczającej liczby wolnych miejsc na to wydarzenie.",
  registration_closed: "Zapisy na to wydarzenie są zamknięte.",
  event_not_found: "Nie znaleziono wydarzenia.",
  validation: "Sprawdź poprawność danych w formularzu.",
  payment_init_failed: "Nie udało się połączyć z bramką płatności. Spróbuj ponownie za chwilę.",
};

export default function RegistrationForm({
  eventSlug,
  eventDate,
  options,
  maxParticipants,
  askBirthDate,
  askTeamName,
  teamNameLabel,
  hasRegulations,
}: {
  eventSlug: string;
  eventDate: string;
  options: FormOption[];
  maxParticipants: number;
  askBirthDate: boolean;
  askTeamName: boolean;
  teamNameLabel: string;
  hasRegulations: boolean;
}) {
  const defaultOption = options.length === 1 ? options[0].name : "";
  const emptyRow = (): ParticipantRow => ({
    firstName: "",
    lastName: "",
    birthDate: "",
    option: defaultOption,
  });

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    city: "",
    teamName: "",
    notes: "",
    wantsInvoice: false,
    invoiceName: "",
    invoiceNip: "",
    invoiceAddress: "",
    invoiceEmail: "",
    rulesAccepted: false,
    privacyAccepted: false,
    guardianConsentAccepted: false,
    imageConsentAccepted: false,
    paymentMethod: "blik",
    bank: "",
  });
  const [rows, setRows] = useState<ParticipantRow[]>([emptyRow()]);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function setRow(i: number, patch: Partial<ParticipantRow>) {
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  }
  function copyContactTo(i: number) {
    setRow(i, { firstName: form.firstName, lastName: form.lastName });
  }

  const priceOf = useMemo(
    () => new Map(options.map((o) => [o.name, priceToGr(o.price)])),
    [options]
  );
  const totalGr = rows.reduce((sum, r) => sum + (priceOf.get(r.option) ?? 0), 0);
  const allPriced = rows.every((r) => priceOf.has(r.option));
  const hasMinor = askBirthDate && rows.some((r) => r.birthDate && isMinorOn(r.birthDate, eventDate));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitLock.current || submitting) return;
    setError(null);
    if (form.paymentMethod === "pbl" && !form.bank && totalGr > 0) {
      setError("Wybierz bank.");
      return;
    }
    submitLock.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, eventSlug, participants: rows }),
      });
      const data = (await res.json()) as {
        redirectUrl?: string;
        redirectMethod?: "GET" | "POST";
        redirectContentType?: string;
        redirectBody?: string;
        error?: string;
        free?: number;
      };

      if (res.ok && data.redirectUrl) {
        // Nie zdejmuj blokady — trwa przekierowanie do bramki.
        // BLIK (Axepta) wymaga POST z contentBodyRaw; przelew online zwykle GET.
        if (data.redirectMethod === "POST") {
          const formEl = document.createElement("form");
          formEl.method = "POST";
          formEl.action = data.redirectUrl;
          formEl.style.display = "none";
          if (data.redirectContentType) {
            formEl.enctype = data.redirectContentType.includes("urlencoded")
              ? "application/x-www-form-urlencoded"
              : data.redirectContentType;
          }
          for (const [name, value] of new URLSearchParams(data.redirectBody ?? "").entries()) {
            const inputEl = document.createElement("input");
            inputEl.type = "hidden";
            inputEl.name = name;
            inputEl.value = value;
            formEl.appendChild(inputEl);
          }
          document.body.appendChild(formEl);
          formEl.submit();
        } else {
          window.location.href = data.redirectUrl;
        }
        return;
      }
      let msg = ERRORS[data.error ?? ""] ?? "Coś poszło nie tak. Spróbuj ponownie.";
      if (data.error === "limit_reached" && typeof data.free === "number") {
        msg += ` Wolnych miejsc: ${data.free}.`;
      }
      setError(msg);
    } catch {
      setError("Coś poszło nie tak. Spróbuj ponownie.");
    }
    submitLock.current = false;
    setSubmitting(false);
  }

  const input =
    "w-full rounded border border-ink/25 bg-white px-3 py-2 text-[15px] focus:border-sea focus:outline-none focus:ring-1 focus:ring-sea";
  const label = "mb-1 block text-sm font-semibold";
  const section = "mt-8 border-t border-ink/10 pt-6";
  const sectionTitle = "mb-4 font-display text-lg font-bold uppercase tracking-[1px] text-sea";

  return (
    <form onSubmit={onSubmit} className="rounded bg-white p-6 shadow-sm md:p-8">
      <h2 className={sectionTitle}>Osoba zgłaszająca</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="firstName">Imię *</label>
          <input id="firstName" required minLength={2} className={input} autoComplete="given-name"
            value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="lastName">Nazwisko *</label>
          <input id="lastName" required minLength={2} className={input} autoComplete="family-name"
            value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="email">E-mail *</label>
          <input id="email" type="email" required className={input} autoComplete="email"
            value={form.email} onChange={(e) => set("email", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="phone">Telefon *</label>
          <input id="phone" type="tel" required minLength={7} className={input} autoComplete="tel"
            value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="city">Miejscowość</label>
          <input id="city" className={input} autoComplete="address-level2"
            value={form.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        {askTeamName && (
          <div>
            <label className={label} htmlFor="teamName">{teamNameLabel} *</label>
            <input id="teamName" required className={input}
              value={form.teamName} onChange={(e) => set("teamName", e.target.value)} />
          </div>
        )}
      </div>

      <div className={section}>
        <h2 className={sectionTitle}>Uczestnicy</h2>
        <p className="-mt-2 mb-4 text-sm text-ink/70">
          Jedno zgłoszenie i jedna płatność mogą obejmować całą rodzinę, drużynę lub klasę
          (maks. {maxParticipants} os.).
        </p>
        <ol className="space-y-4">
          {rows.map((row, i) => (
            <li key={i} className="rounded border border-ink/10 bg-cream p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="font-display font-bold">Osoba {i + 1}</span>
                <div className="flex gap-4 text-sm">
                  {i === 0 && (
                    <button type="button" onClick={() => copyContactTo(0)} className="text-sea underline hover:text-brown">
                      To ja — skopiuj dane
                    </button>
                  )}
                  {rows.length > 1 && (
                    <button type="button" onClick={() => setRows((r) => r.filter((_, j) => j !== i))}
                      className="text-danger underline">
                      Usuń
                    </button>
                  )}
                </div>
              </div>
              <div className={`grid gap-3 ${askBirthDate ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
                <div>
                  <label className={label} htmlFor={`p${i}-fn`}>Imię *</label>
                  <input id={`p${i}-fn`} required minLength={2} className={input}
                    value={row.firstName} onChange={(e) => setRow(i, { firstName: e.target.value })} />
                </div>
                <div>
                  <label className={label} htmlFor={`p${i}-ln`}>Nazwisko *</label>
                  <input id={`p${i}-ln`} required minLength={2} className={input}
                    value={row.lastName} onChange={(e) => setRow(i, { lastName: e.target.value })} />
                </div>
                {askBirthDate && (
                  <div>
                    <label className={label} htmlFor={`p${i}-bd`}>Data urodzenia *</label>
                    <input id={`p${i}-bd`} type="date" required className={input}
                      value={row.birthDate} onChange={(e) => setRow(i, { birthDate: e.target.value })} />
                  </div>
                )}
                <div>
                  <label className={label} htmlFor={`p${i}-opt`}>Opcja *</label>
                  <select id={`p${i}-opt`} required className={input}
                    value={row.option} onChange={(e) => setRow(i, { option: e.target.value })}>
                    <option value="">— wybierz —</option>
                    {options.map((o) => (
                      <option key={o.name} value={o.name}>
                        {o.name} — {formatPln(priceToGr(o.price))}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </li>
          ))}
        </ol>
        {rows.length < maxParticipants && (
          <button type="button" onClick={() => setRows((r) => [...r, emptyRow()])}
            className="mt-4 rounded border-2 border-brown px-5 py-2 font-display text-sm font-bold text-brown transition-colors hover:bg-brown hover:text-white">
            + Dodaj osobę
          </button>
        )}
        {options.some((o) => o.description) && (
          <ul className="mt-4 space-y-1 text-sm text-ink/70">
            {options.filter((o) => o.description).map((o) => (
              <li key={o.name}><strong>{o.name}:</strong> {o.description}</li>
            ))}
          </ul>
        )}
      </div>

      <div className={section}>
        <label className={label} htmlFor="notes">Uwagi dla organizatora</label>
        <textarea id="notes" rows={3} className={input} maxLength={1000}
          placeholder="np. dieta, transport, pytania"
          value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </div>

      <div className={section}>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={form.wantsInvoice} className="accent-brown"
            onChange={(e) => set("wantsInvoice", e.target.checked)} />
          Chcę otrzymać fakturę (np. szkoła, firma)
        </label>
        {form.wantsInvoice && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="invoiceName">Nazwa nabywcy *</label>
              <input id="invoiceName" required className={input}
                value={form.invoiceName} onChange={(e) => set("invoiceName", e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="invoiceNip">NIP *</label>
              <input id="invoiceNip" required pattern="\d{10}" title="10 cyfr bez kresek" className={input}
                value={form.invoiceNip} onChange={(e) => set("invoiceNip", e.target.value.replace(/\D/g, ""))} />
            </div>
            <div>
              <label className={label} htmlFor="invoiceAddress">Adres</label>
              <input id="invoiceAddress" className={input}
                value={form.invoiceAddress} onChange={(e) => set("invoiceAddress", e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="invoiceEmail">E-mail do faktury</label>
              <input id="invoiceEmail" type="email" className={input}
                value={form.invoiceEmail} onChange={(e) => set("invoiceEmail", e.target.value)} />
            </div>
          </div>
        )}
      </div>

      <div className={`${section} space-y-3`}>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" required checked={form.rulesAccepted} className="mt-1 accent-brown"
            onChange={(e) => set("rulesAccepted", e.target.checked)} />
          <span>
            Akceptuję{" "}
            {hasRegulations ? (
              <Link href={`/zapisy/${eventSlug}/regulamin`} target="_blank" className="text-sea underline">
                regulamin wydarzenia
              </Link>
            ) : (
              "warunki udziału opisane na stronie wydarzenia"
            )}{" "}
            i oświadczam, że uczestnicy nie mają przeciwwskazań zdrowotnych do udziału. *
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" required checked={form.privacyAccepted} className="mt-1 accent-brown"
            onChange={(e) => set("privacyAccepted", e.target.checked)} />
          <span>
            Zapoznałem/am się z{" "}
            <Link href="/polityka-prywatnosci" target="_blank" className="text-sea underline">
              polityką prywatności
            </Link>{" "}
            i podaję dane uczestników za ich zgodą. *
          </span>
        </label>
        {(hasMinor || !askBirthDate) && (
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" required={hasMinor} checked={form.guardianConsentAccepted} className="mt-1 accent-brown"
              onChange={(e) => set("guardianConsentAccepted", e.target.checked)} />
            <span>
              {hasMinor
                ? "Jestem opiekunem prawnym zgłaszanych osób niepełnoletnich lub mam zgodę ich opiekunów, a w czasie wydarzenia będą pod opieką osoby pełnoletniej. *"
                : "Jeśli zgłaszam osoby niepełnoletnie — jestem ich opiekunem prawnym lub mam zgodę ich opiekunów, a w czasie wydarzenia będą pod opieką osoby pełnoletniej."}
            </span>
          </label>
        )}
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" checked={form.imageConsentAccepted} className="mt-1 accent-brown"
            onChange={(e) => set("imageConsentAccepted", e.target.checked)} />
          <span>
            Wyrażam zgodę na nieodpłatne wykorzystanie wizerunku uczestników w relacjach z wydarzenia
            publikowanych przez Stowarzyszenie (strona, Facebook, YouTube).
          </span>
        </label>
      </div>

      {totalGr > 0 && (
        <div className={section}>
          <p className={label}>Metoda płatności *</p>
          <div className="flex flex-wrap gap-3">
            {[
              { v: "blik", l: "BLIK" },
              { v: "pbl", l: "Przelew online" },
            ].map((m) => (
              <label key={m.v} className="flex cursor-pointer items-center gap-2 rounded border border-ink/25 px-4 py-2 text-sm">
                <input type="radio" name="paymentMethod" value={m.v} className="accent-brown"
                  checked={form.paymentMethod === m.v} onChange={() => set("paymentMethod", m.v)} />
                {m.l}
              </label>
            ))}
          </div>
          {form.paymentMethod === "pbl" && (
            <div className="mt-4 max-w-sm">
              <label className={label} htmlFor="bank">Wybierz bank *</label>
              <select id="bank" required className={input} value={form.bank}
                onChange={(e) => set("bank", e.target.value)}>
                <option value="">— wybierz —</option>
                {PBL_BANKS.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-6 rounded bg-danger/10 p-3 text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col items-stretch gap-4 rounded bg-sand p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink/70">
            Do zapłaty ({rows.length} {rows.length === 1 ? "osoba" : rows.length < 5 ? "osoby" : "osób"})
          </p>
          <p className="font-display text-3xl font-bold text-brown">
            {allPriced ? formatPln(totalGr) : "—"}
          </p>
        </div>
        <button type="submit" disabled={submitting} className="btn-primary text-base">
          {submitting ? "Przekierowuję…" : totalGr > 0 ? "Zapisz i zapłać →" : "Zapisz się →"}
        </button>
      </div>
      {totalGr > 0 && (
        <p className="mt-3 text-center text-xs text-ink/60">
          Płatność obsługuje Axepta (BNP Paribas). Miejsca są rezerwowane na 24 godziny do czasu
          opłacenia zgłoszenia.
        </p>
      )}
    </form>
  );
}
