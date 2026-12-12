import nodemailer from "nodemailer";
import type { Registration } from "./strapi";
import { formatPln } from "./pricing";
import { formatEventDate } from "./events";
import { ORG } from "./site";
import { SITE_URL } from "./seo";

/**
 * E-maile transakcyjne (SMTP). Bez konfiguracji SMTP wysyłka jest pomijana
 * z wpisem w logu — przepływ zapisów działa dalej.
 */

function getTransport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT ?? "587", 10),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

const FROM = process.env.MAIL_FROM ?? "Złotowski Korpus Ekspedycyjny <no-reply@korpus.com.pl>";

function formatSmtpError(err: unknown): string {
  if (!err || typeof err !== "object") return String(err);
  const e = err as {
    message?: string;
    code?: string;
    responseCode?: number;
    response?: string;
    command?: string;
  };
  return [
    e.message,
    e.code && `code=${e.code}`,
    e.responseCode != null && `responseCode=${e.responseCode}`,
    e.command && `command=${e.command}`,
    e.response && `response=${e.response}`,
  ]
    .filter(Boolean)
    .join(" | ");
}

async function send(to: string, subject: string, text: string, replyTo?: string) {
  const transport = getTransport();
  if (!transport) {
    console.info(`[mailer] SMTP nieskonfigurowany — pomijam e-mail "${subject}" do ${to}`);
    return;
  }
  try {
    const info = await transport.sendMail({ from: FROM, to, subject, text, replyTo });
    console.info(
      `[mailer] Wysłano "${subject}" → ${to}` + (info.messageId ? ` (id=${info.messageId})` : "")
    );
  } catch (err) {
    console.error(`[mailer] Błąd SMTP przy "${subject}" → ${to}:`, formatSmtpError(err));
    throw err;
  }
}

function participantLines(reg: Registration): string[] {
  return (reg.participants ?? []).map(
    (p, i) =>
      `${i + 1}. ${p.firstName} ${p.lastName} — ${p.option}` +
      (p.priceGr != null ? ` (${formatPln(p.priceGr)})` : "")
  );
}

export async function sendRegistrationConfirmation(reg: Registration) {
  const event = reg.event;
  const title = event?.title ?? "wydarzenie Korpusu";
  const amount = reg.amountGr != null ? formatPln(reg.amountGr) : "—";

  const text = [
    `Cześć ${reg.firstName}!`,
    "",
    `Zgłoszenie na „${title}” zostało opłacone i potwierdzone.`,
    "",
    ...(event ? [`Termin: ${formatEventDate(event)}`] : []),
    ...(event?.location ? [`Miejsce: ${event.location}`] : []),
    ...(reg.teamName ? [`Drużyna / klasa: ${reg.teamName}`] : []),
    "",
    "Uczestnicy:",
    ...participantLines(reg),
    "",
    `Opłacono: ${amount}`,
    ...(event?.confirmationNote ? ["", event.confirmationNote] : []),
    "",
    ...(event ? [`Szczegóły wydarzenia: ${SITE_URL}/zapisy/${event.slug}`] : []),
    "",
    "Do zobaczenia!",
    ORG.name,
    `${ORG.street}, ${ORG.postal}`,
  ].join("\n");

  await send(reg.email, `Potwierdzenie zapisu — ${title}`, text);
}

/** Powiadomienie osoby wystawiającej faktury w Korpusie — komplet danych do faktury. */
export async function sendInvoiceRequest(reg: Registration) {
  const invoiceContact = process.env.INVOICE_EMAIL;
  if (!invoiceContact) {
    console.warn("[mailer] Brak INVOICE_EMAIL — prośba o fakturę niewysłana");
    return;
  }
  const title = reg.event?.title ?? "—";
  const text = [
    `Prośba o wystawienie faktury — ${title}`,
    "",
    `Zgłaszający: ${reg.firstName} ${reg.lastName} (${reg.email}, ${reg.phone})`,
    ...(reg.teamName ? [`Drużyna / klasa: ${reg.teamName}`] : []),
    `Kwota: ${reg.amountGr != null ? formatPln(reg.amountGr) : "—"}`,
    `ID transakcji: ${reg.paymentId ?? "—"} (${reg.paymentProvider ?? "—"})`,
    `Data płatności: ${reg.paidAt ?? "—"}`,
    "",
    "Pozycje:",
    ...participantLines(reg),
    "",
    "Dane nabywcy:",
    `Nazwa: ${reg.invoiceName ?? "—"}`,
    `NIP: ${reg.invoiceNip ?? "—"}`,
    `Adres: ${reg.invoiceAddress ?? "—"}`,
    `E-mail do wysyłki faktury: ${reg.invoiceEmail ?? reg.email}`,
  ].join("\n");

  await send(invoiceContact, `Faktura — ${reg.lastName} ${reg.firstName} (${title})`, text);
}

/** Wiadomość z formularza kontaktowego (strona główna) do skrzynki Korpusu. */
export async function sendContactMessage(msg: { name: string; email: string; message: string }) {
  const to = process.env.CONTACT_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!to) {
    console.info("[mailer] Brak CONTACT_EMAIL — pomijam wiadomość z formularza kontaktowego");
    return;
  }
  await send(
    to,
    `Wiadomość ze strony od: ${msg.name}`,
    [`Od: ${msg.name} <${msg.email}>`, "", msg.message].join("\n"),
    msg.email
  );
}

