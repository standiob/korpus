import Link from "next/link";
import PageTitle from "@/components/PageTitle";

export default function NotFound() {
  return (
    <>
      <PageTitle title="Nie znaleziono strony" />
      <div className="mx-auto max-w-[760px] px-4 py-14 text-center">
        <p>Strona, której szukasz, nie istnieje albo została przeniesiona.</p>
        <p className="mt-8 flex flex-wrap justify-center gap-4">
          <Link href="/" className="btn-primary">Strona główna</Link>
          <Link href="/zapisy" className="btn-primary">Zapisy</Link>
        </p>
      </div>
    </>
  );
}
