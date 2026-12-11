/**
 * Kanały przelewów online (Pay-By-Link) Axepta.pl — wartości parametru
 * paymentMethodChannel dla paymentMethod = "pbl" (wg dokumentacji API Axepta).
 */
export const PBL_BANKS: { value: string; label: string }[] = [
  { value: "mtransfer", label: "mBank (mTransfer)" },
  { value: "ipko", label: "PKO Bank Polski (iPKO)" },
  { value: "ing", label: "ING Bank Śląski" },
  { value: "bzwbk", label: "Santander (Przelew24)" },
  { value: "pekao24", label: "Bank Pekao (Pekao24)" },
  { value: "inteligo", label: "Inteligo" },
  { value: "millennium", label: "Bank Millennium" },
  { value: "alior", label: "Alior Bank" },
  { value: "bnpparibas", label: "BNP Paribas" },
  { value: "creditagricole", label: "Credit Agricole" },
  { value: "citi", label: "Citi Handlowy" },
  { value: "bos", label: "BOŚ Bank" },
  { value: "pocztowy", label: "Bank Pocztowy (Pocztowy24)" },
  { value: "plusbank", label: "Plus Bank" },
  { value: "nest", label: "Nest Bank (nestPrzelew)" },
  { value: "bs", label: "Bank Spółdzielczy" },
  { value: "bspb", label: "Bank Spółdzielczy w Brodnicy" },
  { value: "envelo", label: "Envelo Bank" },
  { value: "getin", label: "Getin Bank" },
  { value: "noble", label: "Noble Bank" },
  { value: "ideabank", label: "Idea Bank" },
  { value: "pbs", label: "Bank Nowy BFG" },
];

export const PBL_BANK_VALUES: readonly string[] = PBL_BANKS.map((b) => b.value);
