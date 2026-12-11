# STATE — Korpus

Stan na: 2026-12-11

## Gdzie jesteśmy

Nowy serwis Stowarzyszenia Złotowski Korpus Ekspedycyjny, zbudowany na ramach projektu WrzosRun.
Wygląd i stałe treści (menu, stopka, dane stowarzyszenia) przeniesione ze strony korpus.com.pl
(WordPress + motyw Bridge, zapisy przez Bookero). Serwis działa lokalnie: lista wydarzeń, strona
wydarzenia z formularzem zapisu, jedna płatność za rodzinę / drużynę / klasę, potwierdzenie
mailem, blog i strony pod adresami z WordPressa, eksporty CSV w panelu.

## Co działa (lokalnie, płatności w trybie testowym)

- Redakcja dodaje w panelu wydarzenia: termin, miejsce, opis, regulamin, okno zapisów, limit
  miejsc, opcje udziału z cenami (np. dorosły / dziecko), opcjonalnie data urodzenia uczestników
  i nazwa drużyny / klasy.
- Zgłaszający podaje swoje dane i dowolną liczbę uczestników (do limitu na zgłoszenie), wybiera
  BLIK albo przelew online (Axepta) i płaci raz za wszystkich. Ceny liczy wyłącznie serwer.
- Limit miejsc liczy uczestników w zgłoszeniach oczekujących i opłaconych; nieopłacone wygasają po
  24 h (cron w CMS). Wydarzenie z ceną 0 zł zapisuje bez bramki.
- Mail z potwierdzeniem i listą uczestników; prośba o fakturę do `INVOICE_EMAIL`.
- Panel: eksport listy uczestników i zestawienia wpłat (CSV) dla wybranego wydarzenia.
- Blog (`/blog/rrrr/mm/dd/slug`), kategorie (`/blog/category/...`) i strony (`/o-nas`,
  `/imprezy/kociol`…) pod tymi samymi adresami co w WordPressie; sitemap, robots, JSON-LD.
- Skrypt `scripts/wp-import` przenosi kategorie, strony, wpisy i media z WordPressa (sprawdzony na
  atrapie WordPressa; na prawdziwej stronie jeszcze nieuruchomiony).

## Co dalej

- Przeniesienie całej strony (D-07): import, przegląd stron WPBakery, przekierowania, wyłączenie WP.
- Import treści z korpus.com.pl (skrypt uruchamiany z maszyny, która widzi stronę — np. VPS).
- Strona główna: zdjęcie z karuzeli, kafelki i zespół jako strona `strona-glowna` (z importu).
- Dane konta Axepta Korpusu (sandbox, potem produkcja), SMTP, `INVOICE_EMAIL`.
- Wdrożenie na VPS Wrzosa (Docker + Caddy, `docs/srodowiska/produkcja.md`) — czeka na zgodę Bartosza; potem DNS i przekierowania.

## Co blokuje

- Wdrożenie wstrzymane do zgody Bartosza; zapisy online wyłączone do podłączenia Axepty (D-08).

---

## Szczegóły techniczne

| Środowisko | URL | Stan |
|---|---|---|
| lokalne | http://localhost:3000 (web), http://localhost:1337 (cms) | działa wg `AGENTS.md` |
| produkcja | — | nierozpoczęte |

Next.js 16.2.9 • React 19.2.4 • Strapi 5.48.0 • PostgreSQL (produkcja) / SQLite (dev) • TypeScript 5
Repo: https://github.com/standiob/korpus • Płatności: Axepta.pl (konto Korpusu) • Testy automatyczne: brak
