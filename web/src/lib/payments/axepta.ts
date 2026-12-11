import { createHash, timingSafeEqual } from "node:crypto";
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentProvider,
  WebhookResult,
} from "./types";

/**
 * Axepta.pl — bramka płatności dla usługi realizowanej na terytorium Polski
 * (RESTful API, https://api.axepta.pl).
 *
 * Przepływ:
 *  1. POST /v1/merchant/{merchantId}/transaction (Authorization: Bearer {token})
 *     z wybraną metodą (paymentMethod + paymentMethodChannel) → odpowiedź zawiera
 *     obiekt `action` z adresem przekierowania. BLIK zwykle: method=POST +
 *     contentBodyRaw (formularz); PBL często: method=GET.
 *     Obsługiwane metody: BLIK oraz przelew online (PBL, konkretny bank).
 *  2. Notyfikacja serwer-serwer (URL konfigurowany w panelu Axepta) informuje o
 *     zmianie statusu; podpisana `sha256(body + serviceKey)` w nagłówku
 *     `X-Axepta-Signature`. Status `settled` = opłacone.
 *
 * Konfiguracja (env):
 *  - AXEPTA_MERCHANT_ID  — identyfikator klienta (w ścieżce URL)
 *  - AXEPTA_API_TOKEN    — token autoryzacyjny (Bearer) z panelu Axepta
 *  - AXEPTA_SERVICE_ID   — identyfikator sklepu (UUID v4)
 *  - AXEPTA_SERVICE_KEY  — klucz do weryfikacji podpisu notyfikacji
 *  - AXEPTA_API_URL      — baza API (domyślnie https://api.axepta.pl/v1)
 */

const API_URL = (process.env.AXEPTA_API_URL || "https://api.axepta.pl/v1").replace(
  /\/+$/,
  ""
);

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(
      `Brak zmiennej ${name} — skonfiguruj dane Axepta albo ustaw PAYMENT_PROVIDER=mock`
    );
  }
  return v;
}

/** Tytuł transakcji — bezpieczny zestaw znaków dla PBL/BLIK. */
function sanitizePaymentTitle(title: string): string {
  return title
    .replace(/[—–]/g, "-")
    .replace(/[()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 255);
}

function parseSignatureHeader(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
  }
  return out;
}

export class AxeptaProvider implements PaymentProvider {
  readonly name = "axepta";

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const merchantId = requireEnv("AXEPTA_MERCHANT_ID");
    const token = requireEnv("AXEPTA_API_TOKEN");
    const serviceId = requireEnv("AXEPTA_SERVICE_ID");

    const res = await fetch(`${API_URL}/merchant/${merchantId}/transaction`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        type: "sale",
        serviceId,
        amount: input.amountGr,
        currency: input.currency,
        // Unikalny orderId na próbę (uniknięcie odrzuceń przy duplikacie); mapowanie
        // zgłoszenia odbywa się przez zapisany paymentId zwrócony przez Axepta.
        orderId: `${input.registrationId}-${Date.now()}`,
        title: sanitizePaymentTitle(input.description),
        paymentMethod: input.paymentMethod,
        paymentMethodChannel: input.paymentMethodChannel,
        returnUrl: input.returnUrl,
        successReturnUrl: input.returnUrl,
        failureReturnUrl: input.cancelUrl,
        clientIp: input.clientIp,
        customer: {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          cid: input.registrationId,
          locale: input.locale,
        },
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `axepta: utworzenie transakcji nie powiodło się (HTTP ${res.status}) ${detail.slice(0, 300)}`
      );
    }

    const json = (await res.json()) as {
      status?: string;
      data?: {
        transaction?: { payment?: { id?: string } };
        action?: {
          type?: string;
          url?: string;
          method?: string;
          contentType?: string;
          contentBodyRaw?: string;
        };
      };
    };
    const action = json.data?.action;
    const redirectUrl = action?.url;
    const paymentId = json.data?.transaction?.payment?.id;
    if (json.status !== "SUCCESS" || !redirectUrl || !paymentId) {
      throw new Error("axepta: nieprawidłowa odpowiedź transakcji (brak action.url / payment.id)");
    }

    const method = (action?.method ?? "GET").toUpperCase();
    return {
      redirectUrl,
      paymentId,
      redirectMethod: method === "POST" ? "POST" : "GET",
      redirectContentType: action?.contentType || undefined,
      redirectBody: action?.contentBodyRaw || undefined,
    };
  }

  async handleWebhook(req: Request): Promise<WebhookResult> {
    const serviceKey = requireEnv("AXEPTA_SERVICE_KEY");
    const raw = await req.text();
    const header = req.headers.get("X-Axepta-Signature") ?? "";
    const incoming = (parseSignatureHeader(header).signature ?? "").toLowerCase();

    // Podpis: sha256(body + serviceKey)
    const expected = createHash("sha256").update(raw + serviceKey).digest("hex");
    if (
      !incoming ||
      incoming.length !== expected.length ||
      !timingSafeEqual(Buffer.from(incoming), Buffer.from(expected))
    ) {
      throw new Error("axepta webhook: nieprawidłowy podpis");
    }

    const data = JSON.parse(raw) as {
      payment?: { id?: string; status?: string };
    };
    const payment = data.payment;
    if (!payment?.id) throw new Error("axepta webhook: brak payment.id");

    let status: WebhookResult["status"];
    if (payment.status === "settled") {
      status = "paid";
    } else if (
      payment.status === "rejected" ||
      payment.status === "error" ||
      payment.status === "cancelled"
    ) {
      status = "failed";
    } else {
      // new / authorized / pending / submitted — status nierozstrzygnięty
      status = "pending";
    }

    return { paymentId: payment.id, status };
  }
}
