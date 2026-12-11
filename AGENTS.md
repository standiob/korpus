# AGENTS.md

Monorepo serwisu **Złotowskiego Korpusu Ekspedycyjnego** (korpus.com.pl). Dwa serwisy dev
(pełny opis: `README.md`, produkcja: `docker-compose.yml`):

| Katalog | Serwis | Port | Komenda dev |
|---|---|---|---|
| `cms/` | Strapi 5 (treści, wydarzenia, zgłoszenia) | `1337` | `npm run develop` |
| `web/` | Next.js 16 (strona PL, zapisy, płatności) | `3000` | `npm run dev` |
| `scripts/wp-import/` | jednorazowy import treści z WordPressa | — | `node import.mjs` |

### Lokalne pliki env (gitignored)
- `cms/.env`: skopiuj `cms/.env.example`, wpisz losowe sekrety, dodaj `DATABASE_CLIENT=sqlite`
  i `DATABASE_FILENAME=.tmp/data.db`.
- `web/.env.local`: `STRAPI_URL=http://localhost:1337`, `STRAPI_API_TOKEN=<token Full access>`,
  `PAYMENT_PROVIDER=mock`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.

### Pierwsze uruchomienie CMS
1. Administrator: `POST /admin/register-admin` albo formularz pod `/admin`.
2. Uprawnienia publiczne (wydarzenia, wpisy, kategorie, strony) nadaje `cms/src/index.ts` przy starcie.
3. Token API **Full access** (Ustawienia → API Tokens) → `web/.env.local`.
4. Wydarzenie: dodaj co najmniej jedną **opcję udziału** (nazwa + cena) i **opublikuj**.

### Pułapki
- Zgłoszenia (`/api/registrations`) nie są publiczne — tylko z tokenem, po stronie serwera.
- Pole statusu płatności to `paymentStatus` (`status` jest zarezerwowane w Strapi 5).
- `PAYMENT_PROVIDER=mock`: zapis → `/api/payments/mock` oznacza zgłoszenie jako opłacone →
  `/zapisy/potwierdzenie?status=success`.
- W sandboksie z proxy Turbopack nie pobiera fontów Google (`next/font/google queries have exactly
  one entry`) — wtedy `npx next dev --webpack` / `npx next build --webpack`.
- `web` ma `npm run lint` i `npm run build`; `cms` nie ma testów.
