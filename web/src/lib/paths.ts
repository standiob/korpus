/** Adres wpisu jak w WordPressie: /blog/rrrr/mm/dd/slug (data w strefie Europe/Warsaw). */
export function postPath(post: { slug: string; date: string }): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(post.date)); // RRRR-MM-DD
  const [y, m, d] = parts.split("-");
  return `/blog/${y}/${m}/${d}/${post.slug}`;
}

/** Zakres dat [od, do) w UTC dla dnia lokalnego z adresu — do wyszukania wpisu. */
export function dayRangeUtc(y: string, m: string, d: string): [string, string] {
  // Polska: UTC+1/+2 — szeroki zakres z zapasem, potem dokładna weryfikacja ścieżki.
  const start = new Date(Date.UTC(+y, +m - 1, +d) - 3 * 3600 * 1000);
  const end = new Date(Date.UTC(+y, +m - 1, +d + 1));
  return [start.toISOString(), end.toISOString()];
}
