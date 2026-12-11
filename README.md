# Korpus — korpus.com.pl

Serwis **Stowarzyszenia Złotowski Korpus Ekspedycyjny**: strona (wygląd i treści przeniesione
z dotychczasowego WordPressa), zapisy na wydarzenia z płatnością online (Axepta: BLIK, przelew
online), potwierdzenia mailem i panel redakcyjny z eksportami. Zbudowany na ramach projektu
WrzosRun (`standiob/wrzos`).

## Struktura

| Katalog | Zawartość |
|---|---|
| `web/` | Next.js 16 — strona, formularz zapisu, API zgłoszeń i płatności |
| `cms/` | Strapi 5 — wydarzenia, zgłoszenia, wpisy, kategorie, strony, eksporty CSV |
| `scripts/wp-import/` | jednorazowy import treści i mediów z WordPressa |
| `docs/` | stan projektu, decyzje, architektura, design |

## Uruchomienie lokalne

Szczegóły i pułapki: [AGENTS.md](AGENTS.md).

```bash
cd cms && cp .env.example .env   # uzupełnij sekrety, dodaj DATABASE_CLIENT=sqlite
npm ci && npm run develop        # http://localhost:1337/admin
cd ../web && npm ci              # utwórz .env.local (patrz AGENTS.md)
npm run dev                      # http://localhost:3000
```

## Wydarzenia i zapisy

W panelu **Wydarzenie** ustawiasz termin, miejsce, opis, regulamin, okno zapisów, limit miejsc
i **opcje udziału** (nazwa + cena, np. „Osoba dorosła 60 zł”, „Dziecko do 12 lat 30 zł”).
Opcjonalnie: data urodzenia uczestników i nazwa drużyny / klasy. Jedno zgłoszenie (jedna płatność)
obejmuje dowolną liczbę osób do „maks. osób w zgłoszeniu”. Zgłoszenia nieopłacone wygasają po 24 h
i zwalniają miejsca. Wydarzenie z ceną 0 zł zapisuje bez płatności.

Panel → **Eksporty**: lista uczestników i zestawienie wpłat (CSV, Excel) dla wybranego wydarzenia.

## Płatności — Axepta (konto Korpusu)

```
PAYMENT_PROVIDER=axepta
AXEPTA_MERCHANT_ID=…  AXEPTA_API_TOKEN=…  AXEPTA_SERVICE_ID=…  AXEPTA_SERVICE_KEY=…
# AXEPTA_API_URL=…   # sandbox, jeśli Axepta podała inny adres
```

W panelu Axepta ustaw adres notyfikacji `https://korpus.com.pl/api/payments/webhook`. Przy teście
z lokalnego komputera ustaw `PAYMENT_RETURN_BASE_URL` na publiczny adres (banki odrzucają localhost).

## Maile

`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`; `INVOICE_EMAIL` —
adres osoby wystawiającej faktury. Test: `cd web && npm run test:smtp`.

## Import treści z WordPressa

Uruchamiany z maszyny, która widzi korpus.com.pl i nowy CMS (np. serwer produkcyjny):

```bash
cd scripts/wp-import && npm install
STRAPI_URL=https://cms.korpus.com.pl STRAPI_TOKEN=<token Full access> \
STRAPI_MEDIA_URL=https://cms.korpus.com.pl node import.mjs        # --limit 3 --only posts --dry-run
```

Przenosi kategorie, strony (te same ścieżki; strona główna → `strona-glowna`), wpisy blogowe
(`/blog/rrrr/mm/dd/slug`) oraz obrazy i pliki. Można uruchamiać wielokrotnie — aktualizuje.

## Produkcja

`docker compose up -d` z plikiem `.env` (wzór: `.env.production.example`). Domeny:
`korpus.com.pl` → web (port 3000), `cms.korpus.com.pl` → cms (port 1337).
