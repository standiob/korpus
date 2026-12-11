import Link from "next/link";
import PageTitle from "@/components/PageTitle";
import { seo } from "@/lib/seo";

export const metadata = seo({ path: "/zapisy/potwierdzenie", title: "Potwierdzenie zapisu", index: false });

type Props = { searchParams: Promise<{ status?: string; event?: string }> };

export default async function ConfirmationPage({ searchParams }: Props) {
  const { status, event } = await searchParams;
  const ok = status !== "fail";
  return (
    <>
      <PageTitle title={ok ? "Dziękujemy za zgłoszenie!" : "Płatność nie powiodła się"} />
      <div className="mx-auto max-w-[760px] px-4 py-14 text-center">
        {ok ? (
          <>
            <p className="text-lg">
              Gdy bramka potwierdzi płatność, wyślemy e-mail z potwierdzeniem i listą uczestników.
            </p>
            <p className="mt-3 text-sm text-ink/70">
              Jeśli wiadomość nie dotrze w ciągu kilkunastu minut, sprawdź folder spam albo napisz do nas.
            </p>
            <Link href="/zapisy" className="btn-primary mt-8">Wróć do zapisów</Link>
          </>
        ) : (
          <>
            <p className="text-lg">
              Płatność została anulowana lub odrzucona. Zgłoszenie nie zostało opłacone — możesz spróbować
              ponownie.
            </p>
            <Link href={event ? `/zapisy/${event}#zapis` : "/zapisy"} className="btn-primary mt-8">
              Spróbuj ponownie
            </Link>
          </>
        )}
      </div>
    </>
  );
}
