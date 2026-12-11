# DZIENNIK — Korpus

## Stan otwartych ryzyk

- Import z WordPressa przetestowany tylko na atrapie — prawdziwe strony WPBakery mogą wymagać
  dopracowania czyszczenia HTML (galerie Qode, kolumny).
- Strona główna WP to układ WPBakery (karuzela, kafelki, zespół) — po imporcie trzeba ją przejrzeć.

## Czeka na człowieka

- 2026-12-11 — zakres: cały korpus.com.pl czy subdomena zapisów.
- 2026-12-11 — dane konta Axepta Korpusu (sandbox i produkcja), skrzynka SMTP, adres do faktur.
- 2026-12-11 — hosting (VPS) i dostęp do DNS korpus.com.pl.

## 2026-12-11 — start projektu na ramach WrzosRun

Skopiowano ramy WrzosRun (bez historii). Usunięto bieg (dystanse, koszulki, wyniki, galerie,
sponsorzy, EN). Nowe modele CMS: Wydarzenie (opcje z cenami, limit, okno zapisów), Zgłoszenie
(osoba kontaktowa + uczestnicy, jedna płatność), Wpis, Kategoria, Strona. Nowy wygląd 1:1 z
korpus.com.pl (Bridge: brąz #663300, krem, Raleway/Montserrat, logo ZKE). Moduł Axepta bez zmian.
Eksporty CSV: uczestnicy i wpłaty per wydarzenie. Skrypt importu treści z WordPressa.
Sprawdzone lokalnie: lint, typy, pełny zapis 2 osób z płatnością mock, import na atrapie WP
(idempotentny).
