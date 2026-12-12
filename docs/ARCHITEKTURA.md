# ARCHITEKTURA — Korpus

## Moduły

| Moduł | Gdzie | Rola |
|---|---|---|
| Strona | `web/src/app` | Next.js (App Router, tylko PL). Strony: `/`, `/zapisy`, `/zapisy/[slug]` (+`/regulamin`), `/zapisy/potwierdzenie`, `/blog` (+`/page/N`), `/blog/rrrr/mm/dd/slug`, `/blog/category/...`, `/[...path]` (strony CMS). |
| Zapisy | `web/src/app/api/registrations/route.ts`, `web/src/components/RegistrationForm.tsx` | Walidacja (zod), okno zapisów, limit miejsc, ceny z CMS, utworzenie zgłoszenia, inicjacja płatności. |
| Płatności | `web/src/lib/payments/` | Abstrakcja `PaymentProvider`: `axepta` (BLIK, przelew online, webhook z podpisem sha256) i `mock` (dev). Bez zmian względem WrzosRun. |
| Finalizacja | `web/src/lib/registrations.ts`, `web/src/app/api/payments/webhook` | Webhook → `paid` + maile (idempotentnie). |
| Maile | `web/src/lib/mailer.ts` | SMTP (nodemailer): potwierdzenie z listą uczestników, prośba o fakturę. |
| Klient CMS | `web/src/lib/strapi.ts` | REST Strapi; treści publiczne bez tokenu, zgłoszenia tylko z tokenem. |
| CMS | `cms/` | Strapi 5: `event` (+komponent `event.option`), `registration` (+komponent `registration.participant`), `post` (z `showCover` — czy pokazywać obraz wyróżniający nad treścią), `category`, `page` (z `showTitle` — pasek tytułu jak w WP). Cron wygasza nieopłacone zgłoszenia po 24 h. |
| Eksporty | `cms/src/plugins/registration-exports` | Panel „Eksporty”: CSV uczestników i wpłat dla wybranego wydarzenia (tylko opłacone). |
| Import WP | `scripts/wp-import/import.mjs` | WP REST (lista) + wyrenderowany HTML (treść) → przebudowa WPBakery na klasy `wp-row`/`wp-col-N`/`wp-gallery`/`wp-hero`/`wp-button` → sanitizacja → Strapi (HTML); media do biblioteki Strapi. `CmsContent` renderuje treść zaczynającą się od `<` jako HTML, resztę jako markdown. |

## Przepływ zapisu

Formularz → `POST /api/registrations` → zgłoszenie `pending` w Strapi → Axepta (redirect BLIK/PBL)
→ powrót na `/zapisy/potwierdzenie` → webhook `POST /api/payments/webhook` → `paid`, maile.

Formularz kontaktowy: `web/src/components/ContactForm.tsx` (wstawiany przez `ContactSlot` w `div.wp-contact` z treści strony głównej) → `POST /api/contact` (zod, pole-pułapka) → `sendContactMessage` w `lib/mailer.ts` na `CONTACT_EMAIL` (domyślnie `NEXT_PUBLIC_CONTACT_EMAIL`); nic nie jest zapisywane.

Widżet Bookero (D-09): `div.wp-bookero[data-bookero-id]` w treści → `components/BookeroWidget.tsx` ustawia `window.bookero_config` (tablica, z `custom_config` z importu) i ładuje skrypt z bookero.pl, także po nawigacji w aplikacji.
