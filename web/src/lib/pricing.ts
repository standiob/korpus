/** Cena opcji z CMS (decimal, zł) → grosze. */
export function priceToGr(price: number | string | null | undefined): number {
  const n = typeof price === "string" ? parseFloat(price.replace(",", ".")) : Number(price ?? 0);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function formatPln(amountGr: number) {
  return new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(
    amountGr / 100
  );
}

/** Krótki zapis ceny jak na korpus.com.pl: „60zł”, „12,50zł”. */
export function shortPln(amountGr: number) {
  const zl = amountGr / 100;
  return `${Number.isInteger(zl) ? zl : zl.toFixed(2).replace(".", ",")}zł`;
}
