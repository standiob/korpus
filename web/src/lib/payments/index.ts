import type { PaymentProvider } from "./types";
import { MockProvider } from "./mock";
import { AxeptaProvider } from "./axepta";

export function getPaymentProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER ?? "mock";
  switch (name) {
    case "axepta":
      return new AxeptaProvider();
    case "mock":
      return new MockProvider();
    default:
      throw new Error(`Nieznany PAYMENT_PROVIDER: ${name}`);
  }
}

export * from "./types";
