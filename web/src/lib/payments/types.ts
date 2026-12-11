export interface CreatePaymentInput {
  /** documentId zgłoszenia w Strapi */
  registrationId: string;
  amountGr: number;
  currency: "PLN";
  description: string;
  firstName: string;
  lastName: string;
  email: string;
  locale: "pl" | "en";
  /** Metoda płatności Axepta: "blik" | "pbl" */
  paymentMethod: string;
  /** Kanał: "blik" dla BLIK, albo identyfikator banku dla PBL */
  paymentMethodChannel: string;
  /** Adres strony potwierdzenia (powrót klienta z bramki) */
  returnUrl: string;
  /** Adres powrotu po nieudanej/anulowanej płatności */
  cancelUrl: string;
  /** Adres webhooka notyfikacji serwer-serwer */
  notifyUrl: string;
  /** Adres IP klienta (wymagany przez Axepta w body transakcji) */
  clientIp: string;
}

export interface CreatePaymentResult {
  redirectUrl: string;
  paymentId: string;
  /**
   * Axepta `action.method` — BLIK zwykle wymaga POST z `contentBody`,
   * przelew online (PBL) często GET.
   */
  redirectMethod?: "GET" | "POST";
  /** Axepta `action.contentType` (np. application/x-www-form-urlencoded) */
  redirectContentType?: string;
  /** Axepta `action.contentBodyRaw` — body formularza przy POST */
  redirectBody?: string;
}

export interface WebhookResult {
  paymentId: string;
  /** "pending" — status nierozstrzygnięty; nie zmieniaj stanu zgłoszenia. */
  status: "paid" | "failed" | "pending";
}

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  /** Parsuje i weryfikuje notyfikację bramki. Rzuca błąd przy nieprawidłowym podpisie. */
  handleWebhook(req: Request): Promise<WebhookResult>;
}
