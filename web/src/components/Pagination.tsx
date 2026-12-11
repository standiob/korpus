import Link from "next/link";

export default function Pagination({
  page,
  pageCount,
  base,
}: {
  page: number;
  pageCount: number;
  /** np. "/blog" → /blog, /blog/page/2 */
  base: string;
}) {
  if (pageCount <= 1) return null;
  const href = (n: number) => (n === 1 ? base : `${base}/page/${n}`);
  return (
    <nav className="mt-10 flex items-center justify-center gap-4 font-display" aria-label="Strony">
      {page > 1 && (
        <Link href={href(page - 1)} className="btn-primary">
          ← Nowsze
        </Link>
      )}
      <span className="text-sm text-ink/70">
        Strona {page} z {pageCount}
      </span>
      {page < pageCount && (
        <Link href={href(page + 1)} className="btn-primary">
          Starsze →
        </Link>
      )}
    </nav>
  );
}
