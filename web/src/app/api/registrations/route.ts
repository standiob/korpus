import { NextResponse } from "next/server";
import { z } from "zod";
import {
  cancelOtherPendingRegistrations,
  countTakenPlaces,
  createRegistration,
  getEventBySlug,
  updateRegistration,
} from "@/lib/strapi";
import { priceToGr } from "@/lib/pricing";
import { registrationState } from "@/lib/events";
import { getPaymentProvider } from "@/lib/payments";
import { PBL_BANK_VALUES } from "@/lib/payments/banks";

/** Pierwszy publiczny IP z X-Forwarded-For / X-Real-IP (za Caddy/proxy). */
function clientIpFromRequest(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  // lokalny dev bez proxy — Axepta sandbox i tak wymaga niepustego pola
  return "127.0.0.1";
}

/**
 * Bazowy URL powrotu z bramki. mBank i inne PBL często odrzucają http://localhost
 * — przy Axepta + lokalnym SITE_URL używamy https://korpus.com.pl (albo PAYMENT_RETURN_BASE_URL).
 */
function paymentReturnBaseUrl(req: Request): string {
  const explicit = process.env.PAYMENT_RETURN_BASE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;

  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const isLocal = !site || /localhost|127\.0\.0\.1/i.test(site);
  if (!isLocal) return site;

  if ((process.env.PAYMENT_PROVIDER ?? "mock") === "axepta") {
    console.warn(
      "[payments] Lokalny SITE_URL przy Axepta — return URL = https://korpus.com.pl " +
        "(nadpisz PAYMENT_RETURN_BASE_URL). mBank odrzuca localhost."
    );
    return "https://korpus.com.pl";
  }

  return site || new URL(req.url).origin;
}

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const participantSchema = z.object({
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(80),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((d) => {
      const date = new Date(d);
      return date < new Date() && date > new Date("1900-01-01");
    })
    .optional()
    .or(z.literal("")),
  option: z.string().trim().min(1).max(120),
});

const registrationSchema = z.object({
  eventSlug: z.string().trim().min(1).max(200),
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().min(7).max(20),
  city: optionalText(80),
  teamName: optionalText(120),
  notes: optionalText(1000),
  participants: z.array(participantSchema).min(1).max(60),
  wantsInvoice: z.boolean().default(false),
  invoiceName: optionalText(200),
  invoiceNip: z.string().trim().regex(/^\d{10}$/).optional().or(z.literal("")),
  invoiceAddress: optionalText(300),
  invoiceEmail: z.string().trim().email().max(120).optional().or(z.literal("")),
  rulesAccepted: z.literal(true),
  privacyAccepted: z.literal(true),
  guardianConsentAccepted: z.boolean().optional().default(false),
  imageConsentAccepted: z.boolean().optional().default(false),
  paymentMethod: z.enum(["blik", "pbl"]).default("blik"),
  bank: optionalText(40),
});

function isMinorOn(birthDate: string, onDate: string): boolean {
  const b = new Date(birthDate);
  const d = new Date(onDate);
  const adult = new Date(b.getFullYear() + 18, b.getMonth(), b.getDate());
  return d < adult;
}

const fail = (error: string, status: number, message?: string) =>
  NextResponse.json({ error, message }, { status });

export async function POST(req: Request) {
  let payload: z.infer<typeof registrationSchema>;
  try {
    payload = registrationSchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json(
      { error: "validation", details: e instanceof z.ZodError ? e.issues : undefined },
      { status: 422 }
    );
  }

  if (payload.wantsInvoice && (!payload.invoiceName || !payload.invoiceNip)) {
    return fail("validation", 422, "invoice fields required");
  }

  let paymentMethodChannel = "blik";
  if (payload.paymentMethod === "pbl") {
    if (!payload.bank || !PBL_BANK_VALUES.includes(payload.bank)) {
      return fail("validation", 422, "bank required");
    }
    paymentMethodChannel = payload.bank;
  }

  // Świeży odczyt (bez cache) — ceny, limity i okno zapisów muszą być aktualne.
  const event = await getEventBySlug(payload.eventSlug, true);
  if (!event) return fail("event_not_found", 404);
  if (registrationState(event) !== "open") return fail("registration_closed", 409);

  const maxPerOrder = event.maxParticipantsPerOrder ?? 10;
  if (payload.participants.length > maxPerOrder) {
    return fail("validation", 422, "too many participants");
  }
  if (event.askTeamName && !payload.teamName) {
    return fail("validation", 422, "team name required");
  }

  // Cena każdej osoby wyłącznie z CMS — klient przesyła tylko nazwę opcji.
  const priceByOption = new Map(event.options.map((o) => [o.name, priceToGr(o.price)]));
  const participants = [];
  for (const p of payload.participants) {
    const priceGr = priceByOption.get(p.option);
    if (priceGr === undefined) return fail("validation", 422, "unknown option");
    if (event.askBirthDate && !p.birthDate) return fail("validation", 422, "birth date required");
    participants.push({
      firstName: p.firstName,
      lastName: p.lastName,
      birthDate: p.birthDate || null,
      option: p.option,
      priceGr,
    });
  }

  const hasMinor = participants.some(
    (p) => p.birthDate && isMinorOn(p.birthDate, event.startDate)
  );
  if (hasMinor && !payload.guardianConsentAccepted) {
    return fail("validation", 422, "guardian consent required");
  }

  if (event.participantLimit != null) {
    const taken = await countTakenPlaces(event.documentId);
    if (taken === null) return fail("cms_unavailable", 503);
    if (taken + participants.length > event.participantLimit) {
      return NextResponse.json(
        { error: "limit_reached", free: Math.max(0, event.participantLimit - taken) },
        { status: 409 }
      );
    }
  }

  const amountGr = participants.reduce((sum, p) => sum + p.priceGr, 0);
  const provider = getPaymentProvider();

  const registration = await createRegistration({
    event: event.documentId,
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    phone: payload.phone,
    city: payload.city || undefined,
    teamName: payload.teamName || undefined,
    notes: payload.notes || undefined,
    participants,
    participantsCount: participants.length,
    wantsInvoice: payload.wantsInvoice,
    invoiceName: payload.invoiceName || undefined,
    invoiceNip: payload.invoiceNip || undefined,
    invoiceAddress: payload.invoiceAddress || undefined,
    invoiceEmail: payload.invoiceEmail || undefined,
    rulesAccepted: payload.rulesAccepted,
    privacyAccepted: payload.privacyAccepted,
    guardianConsentAccepted: payload.guardianConsentAccepted ?? false,
    imageConsentAccepted: payload.imageConsentAccepted ?? false,
    paymentStatus: "pending",
    amountGr,
    paymentProvider: provider.name,
  });

  if (!registration) return fail("cms_unavailable", 503);

  // Wydarzenie bezpłatne (wszystkie opcje 0 zł) — od razu potwierdzone, bez bramki.
  if (amountGr === 0) {
    const { completePayment } = await import("@/lib/registrations");
    const freeId = `free_${registration.documentId}`;
    await updateRegistration(registration.documentId, { paymentId: freeId, paymentProvider: "free" });
    await completePayment(freeId, "paid");
    return NextResponse.json({ redirectUrl: `/zapisy/potwierdzenie?status=success`, amountGr });
  }

  const baseUrl = paymentReturnBaseUrl(req);
  try {
    const payment = await provider.createPayment({
      registrationId: registration.documentId,
      amountGr,
      currency: "PLN",
      // Bez myślnika em/nawiasów — część banków (mBank) bywa wrażliwa na tytuł.
      description: `ZKE - ${event.title} - ${payload.lastName} ${payload.firstName}`.slice(0, 120),
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      locale: "pl",
      paymentMethod: payload.paymentMethod,
      paymentMethodChannel,
      returnUrl: `${baseUrl}/zapisy/potwierdzenie?status=success`,
      cancelUrl: `${baseUrl}/zapisy/potwierdzenie?status=fail&event=${encodeURIComponent(event.slug)}`,
      notifyUrl: `${baseUrl}/api/payments/webhook`,
      clientIp: clientIpFromRequest(req),
    });

    const withPayment = await updateRegistration(registration.documentId, {
      paymentId: payment.paymentId,
      paymentStatus: "pending",
      paymentProvider: provider.name,
    });
    if (!withPayment) throw new Error("cms: nie udało się zapisać paymentId");

    await cancelOtherPendingRegistrations({
      eventDocumentId: event.documentId,
      email: payload.email,
      exceptDocumentId: registration.documentId,
    });

    return NextResponse.json({
      redirectUrl: payment.redirectUrl,
      redirectMethod: payment.redirectMethod ?? "GET",
      redirectContentType: payment.redirectContentType,
      redirectBody: payment.redirectBody,
      amountGr,
    });
  } catch (e) {
    console.error("[payments] Błąd inicjacji płatności:", e);
    await updateRegistration(registration.documentId, { paymentStatus: "cancelled" });
    return fail("payment_init_failed", 502);
  }
}
