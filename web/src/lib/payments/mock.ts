import { randomUUID } from "node:crypto";
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentProvider,
  WebhookResult,
} from "./types";

/**
 * Provider deweloperski: symuluje bramkę płatności.
 * Przekierowuje na wewnętrzny endpoint, który oznacza zgłoszenie jako opłacone
 * i odsyła na stronę potwierdzenia — pozwala testować cały przepływ bez Axepty.
 */
export class MockProvider implements PaymentProvider {
  readonly name = "mock";

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const paymentId = `mock_${randomUUID()}`;
    const url = new URL(input.notifyUrl.replace("/webhook", "/mock"));
    url.searchParams.set("paymentId", paymentId);
    url.searchParams.set("returnUrl", input.returnUrl);
    return { redirectUrl: url.toString(), paymentId };
  }

  async handleWebhook(req: Request): Promise<WebhookResult> {
    const body = (await req.json()) as { paymentId?: string; status?: string };
    if (!body.paymentId) throw new Error("mock webhook: brak paymentId");
    return {
      paymentId: body.paymentId,
      status: body.status === "failed" ? "failed" : "paid",
    };
  }
}
