# Środowisko: produkcja

| Co | Wartość |
|---|---|
| Serwer | ten sam VPS co WrzosRun (Docker), osobny projekt compose `korpus` |
| Strona | https://korpus.com.pl → `127.0.0.1:${WEB_PORT:-3010}` |
| Panel CMS | https://cms.korpus.com.pl → `127.0.0.1:${CMS_PORT:-1347}` |
| Sekrety | plik `.env` w katalogu projektu na VPS (wzór: `.env.production.example`) — wartości tylko tam |
| Wolumeny | `korpus_db-data` (PostgreSQL), `korpus_cms-uploads` (media) |

Stan: nierozpoczęte (2026-12-11). Reverse proxy z TLS — ten sam, który obsługuje wrzos.run
(do potwierdzenia, jaki: Caddy / nginx / panel).

## Wdrożenie

```bash
git clone https://github.com/standiob/korpus && cd korpus
cp .env.production.example .env        # uzupełnij sekrety (openssl rand -base64 32)
docker compose up -d --build
```

Potem: administrator w `https://cms.korpus.com.pl/admin`, token API Full access → `.env`
(`STRAPI_API_TOKEN`), `docker compose up -d web`, import treści (`scripts/wp-import`).

Płatności: do czasu podłączenia Axepty `PAYMENT_PROVIDER=none` — zapisy online wyłączone (D-08).
Włączenie: dane Axepty w `.env`, `PAYMENT_PROVIDER=axepta`, `docker compose up -d web`.
Symulator `mock` jest na produkcji zablokowany.

## Cofnięcie

`git checkout <poprzedni-commit> && docker compose up -d --build`. Danych nie cofa — przed
zmianami schematu kopia: `docker compose exec db pg_dump -U strapi korpus > backup.sql`.
Do czasu przepięcia DNS stary WordPress działa bez zmian.
