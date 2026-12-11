import {
  getRegistrationByPaymentId,
  updateRegistration,
  type Registration,
} from "./strapi";
import { sendInvoiceRequest, sendRegistrationConfirmation } from "./mailer";

/**
 * Finalizacja płatności (wywoływana z webhooka bramki):
 * oznacza zgłoszenie jako opłacone i wysyła e-maile
 * (potwierdzenie + ewentualna prośba o fakturę). Idempotentna względem statusu paid.
 *
 * Gdy status jest już `paid`, ponawia tylko wysyłkę e-maili (np. retry webhooka
 * po wcześniejszej awarii SMTP). Przy błędzie SMTP rzuca wyjątek → webhook 400,
 * bramka może ponowić notyfikację.
 */
export async function completePayment(
  paymentId: string,
  status: "paid" | "failed"
): Promise<Registration | null> {
  const reg = await getRegistrationByPaymentId(paymentId);
  if (!reg) {
    console.warn(`[payments] Nie znaleziono zgłoszenia dla płatności ${paymentId}`);
    return null;
  }

  if (status === "failed") {
    if (reg.paymentStatus === "paid") return reg;
    const cancelled = await updateRegistration(reg.documentId, {
      paymentStatus: "cancelled",
    });
    if (!cancelled) {
      throw new Error(
        `[payments] Nie udało się anulować zgłoszenia ${reg.documentId}`
      );
    }
    return null;
  }

  let result = reg;
  if (reg.paymentStatus !== "paid") {
    const updated = await updateRegistration(reg.documentId, {
      paymentStatus: "paid",
      paidAt: new Date().toISOString(),
    });
    if (!updated) {
      // Rzuć błąd → webhook odpowie 400, Axepta ponowi notyfikację.
      throw new Error(
        `[payments] Nie udało się oznaczyć zgłoszenia ${reg.documentId} jako paid`
      );
    }
    result = updated;
  }

  // Maile poza try/catch „połkającym” błąd — awaria SMTP musi wrócić do webhooka.
  await sendRegistrationConfirmation(result);
  if (result.wantsInvoice) await sendInvoiceRequest(result);

  return result;
}

/** Ręczna ponowna wysyłka maili dla już opłaconego zgłoszenia (ops / skrypt). */
export async function resendRegistrationEmails(reg: Registration): Promise<void> {
  if (reg.paymentStatus !== "paid") {
    throw new Error(
      `[mailer] Zgłoszenie ${reg.documentId} nie jest opłacone (status=${reg.paymentStatus})`
    );
  }
  await sendRegistrationConfirmation(reg);
  if (reg.wantsInvoice) await sendInvoiceRequest(reg);
}
