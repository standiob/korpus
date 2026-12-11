# DZIENNIK — Korpus

## Stan otwartych ryzyk

- Import z WordPressa przetestowany tylko na atrapie — prawdziwe strony WPBakery mogą wymagać
  dopracowania czyszczenia HTML (galerie Qode, kolumny).
- Strona główna WP to układ WPBakery (karuzela, kafelki, zespół) — po imporcie trzeba ją przejrzeć.

## Czeka na człowieka


- 2026-12-11 — dane konta Axepta Korpusu (podłączenie później — D-08), skrzynka SMTP, adres do faktur.
- 2026-12-11 — zgoda na wdrożenie na VPS Wrzosa (Bartosz: „jeszcze nie”), dostęp do DNS korpus.com.pl.

## 2026-12-11 — start projektu na ramach WrzosRun

Skopiowano ramy WrzosRun (bez historii). Usunięto bieg (dystanse, koszulki, wyniki, galerie,
sponsorzy, EN). Nowe modele CMS: Wydarzenie (opcje z cenami, limit, okno zapisów), Zgłoszenie
(osoba kontaktowa + uczestnicy, jedna płatność), Wpis, Kategoria, Strona. Nowy wygląd 1:1 z
korpus.com.pl (Bridge: brąz #663300, krem, Raleway/Montserrat, logo ZKE). Moduł Axepta bez zmian.
Eksporty CSV: uczestnicy i wpłaty per wydarzenie. Skrypt importu treści z WordPressa.
Sprawdzone lokalnie: lint, typy, pełny zapis 2 osób z płatnością mock, import na atrapie WP
(idempotentny).

## 2026-12-11 — zakres, wdrożenie, płatności

D-07: nowy serwis zastępuje cały korpus.com.pl. D-08: zapisy online wyłączone do podłączenia Axepty
(`PAYMENT_PROVIDER=none`, sprawdzone lokalnie). Compose przygotowany na VPS Wrzosa (projekt
`korpus`, porty 3010/1347); reverse proxy na VPS to Caddy (nagłówek `via: 1.1 Caddy`) — wpis w
`docs/srodowiska/produkcja.md`. Wdrożenie wstrzymane decyzją Bartosza; dostęp do VPS przez SSH z
jego komputera (Remote Control).
