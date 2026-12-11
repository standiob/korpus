import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";
import { completePayment } from "@/lib/registrations";

/** Notyfikacja serwer-serwer z bramki płatności (Axepta URLNotify / mock). */
export async function POST(req: Request) {
  const provider = getPaymentProvider();
  try {
    const result = await provider.handleWebhook(req);
    if (result.status !== "pending") {
      await completePayment(result.paymentId, result.status);
    }
    // Axepta oczekuje potwierdzenia w postaci {"status":"ok"}
    return NextResponse.json({ status: "ok" });
  } catch (e) {
    console.error("[payments] Błąd webhooka:", e);
    return NextResponse.json({ error: "invalid_webhook" }, { status: 400 });
  }
}
