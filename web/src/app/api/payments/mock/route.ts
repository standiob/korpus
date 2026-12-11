import { NextResponse } from "next/server";
import { completePayment } from "@/lib/registrations";

/**
 * Endpoint symulujący powrót z bramki w trybie deweloperskim
 * (PAYMENT_PROVIDER=mock): oznacza zgłoszenie jako opłacone
 * i przekierowuje na stronę potwierdzenia.
 */
export async function GET(req: Request) {
  // Na produkcji symulator płatności jest wyłączony — inaczej każdy mógłby „opłacić” zgłoszenie.
  const mockAllowed =
    process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENTS === "true";
  if ((process.env.PAYMENT_PROVIDER ?? "mock") !== "mock" || !mockAllowed) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const url = new URL(req.url);
  const paymentId = url.searchParams.get("paymentId");
  const returnUrl = url.searchParams.get("returnUrl");
  if (!paymentId || !returnUrl) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  await completePayment(paymentId, "paid");

  const redirect = new URL(returnUrl);
  redirect.searchParams.set("status", "success");
  return NextResponse.redirect(redirect);
}
