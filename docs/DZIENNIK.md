# DZIENNIK — Korpus

## Stan otwartych ryzyk

- Odtwarzanie układu WPBakery (kolumny, galerie, slider, zespół) napisane na podstawie znanych
  znaczników Bridge, sprawdzone na atrapie — wynik na prawdziwej stronie do porównania na zrzutach.

- Ramki (iframe) z importu są dopuszczane z dowolnego hosta https — przed wdrożeniem wrócić do listy
  dozwolonych domen (YouTube, Google Maps, Traseo, Facebook i inne faktycznie użyte).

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

## 2026-12-12 — import z korpus.com.pl i odtworzenie układu

Pełny import na komputerze Bartosza (Remote Control): 37 kategorii, 47 stron, 137 wpisów, 1709
plików, 7 błędów mediów. Porównanie ze zrzutami oryginału pokazało: galerie, kolumny, kafelki i
zespół w jednej kolumnie, brak nagłówków ze zdjęciem i przycisków, surowe shortcody w 24 treściach,
2 puste wpisy, podwójna numeracja list. Poprawki w imporcie (klasy `wp-row`/`wp-col-N`/`wp-gallery`/
`wp-hero`/`wp-button`, shortcody → przyciski, fallback do REST, warianty www/http hosta, wideo) i we
froncie (HTML bez markdown, CSS siatek, `PageTitle` ze zdjęciem, kategorie w nagłówku wpisu, treść
`strona-glowna` zamiast domyślnego baneru). Sprawdzone: typy, lint, build, atrapa WP + render.

## 2026-12-12 — druga runda dopasowania do oryginału

Po drugim imporcie: shortcodów 0, puste wpisy 0, galerie/kolumny/przyciski/filmy zgodne. Na podstawie
prawdziwych znaczników (fragmenty przekazane z komputera Bartosza, nie do repo — repo jest publiczne)
dodane: slider Revolution 7 (tło z `<noscript>`, tytuł, przycisk ZAPISY), siatki Livemesh
(`lvca-grid-desktop-N`) i `vc_grid`, galerie Gutenberga z podpisami, karuzela `qode_image_gallery_holder`,
zagnieżdżone `ol` („1. 1.”), `figure.alignleft` i `has-text-align-*`, adresy CDN Jetpacka (i2.wp.com),
kontener `.entry-content` (pusty szablon WPBakery), ramki z dowolnych hostów https (Traseo), kolor i
wyrównanie nagłówków z inline style, usunięcie formularzy CF7 i „Load more”. Strony bez paska tytułu ze
zdjęciem nie dostają obrazu wyróżniającego jako nagłówka; okładka wpisu nie dubluje plakatu z treści.

## 2026-12-12 — trzecia runda

Trzeci import: kafelki 4×2, karty, mapa Traseo, podpisy galerii, plakat obok listy, numeracja — zgodne.
Poprawione po raporcie: filtr pustych elementów kasował akapity z samym zdjęciem w linku (71 obrazów
na 6 adresach) — puste elementy usuwa teraz `tidy` z kontrolą zagnieżdżonych mediów; lista najnowszych
wpisów (`latest_post_holder`) jako siatka z tytułami i datami; ukryte bloki `vc_hidden-*` pominięte;
karuzela Bridge jako pasek przewijany (`wp-carousel`); slider na pełną szerokość z ramką tytułu;
wyśrodkowanie (`vc_align_center`, kafelki Livemesh), zespół na beżowym tle, przyciski outline, filmy
z widżetu WPBakery na szerokość kolumny, mapy Google na pełną szerokość; kolory nagłówków jak w
oryginale (h2 amber, h3 #c76d51 wersaliki, tytuły sekcji i kart #333). Nowe pole `post.showCover`
(Bridge pokazuje obraz wyróżniający tylko z `.post_image`). Strona główna z treścią WP bez dodatkowych
sekcji wydarzeń i aktualności. Otwarte: formularz kontaktowy i rezerwacja wiaty (Bookero).

## 2026-12-12 — czwarta runda

Czwarty import: wszystkie brakujące obrazy wróciły (66/66 w podsumowaniu 2017), brak poziomego
przewijania. Poprawki: tytuły sekcji Livemesh, `align`/`max-width` (logo GivingForce), karty listy
wpisów (`wp-posts`), przyciski outline jako pełne pomarańczowe, slider wyższy z tytułem w
półprzezroczystym polu i przyciskiem KONTAKT (→ `#kontakt`), zespół z kreską pod imieniem, karuzela
wyższa, nagłówek ze zdjęciem 290 px, nowe pole `page.showTitle` (strony bez paska tytułu w WP),
wpis w układzie Bridge (zdjęcie, data, tytuł; kolumna 1100 px), ikony społecznościowe w stopce.
Nowy formularz kontaktowy na stronie głównej (`/api/contact`, `CONTACT_EMAIL`).

## 2026-12-12 — Bookero zostaje (D-09)

Bartosz wybrał pozostawienie rezerwacji wiaty w Bookero. Import zachowuje widżet jako `div.wp-bookero`
(id, typ, adres skryptu z bookero.pl), `CmsContent` dokłada `BookeroWidget`, który ładuje skrypt.
Sprawdzone na atrapie WP (znacznik w treści); działanie widżetu do sprawdzenia na prawdziwej stronie.

## 2026-12-12 — piąta runda

Piąty import: formularz kontaktowy działa (bez SMTP wiadomość jest pomijana — przed wdrożeniem
ustawić SMTP i `CONTACT_EMAIL`), widżet Bookero się ładuje. Poprawki: Bookero z `custom_config`
(usługa/kategoria per strona; konfiguracja jako tablica, ponowne ładowanie skryptu po nawigacji,
ściślejsze sprawdzenie domeny), formularz kontaktowy w miejscu dawnego CF7 (`div.wp-contact`,
portal), przyciski slidera obok siebie (KONTAKT biały), slider na telefonie wyższy, treść w Open Sans,
galerie bez dziur, tytuły kart wpisów, przyciski outline przezroczyste, krótka kreska pod imieniem,
tytuł wpisu pomarańczowy wersalikami. Po każdym pullu na komputerze Bartosza czyścić `web/.next/dev`
(stary arkusz stylów).

## 2026-12-12 — szósta runda

Bookero pokazuje właściwe usługi (wiata, Bezdroża, Mikołaj, 4 inne wpisy), także po nawigacji w
aplikacji; po wejściu przez menu skrypt Bookero zgłasza w konsoli błąd `getAttribute` bez wpływu na
działanie. Formularz kontaktowy w prawej kolumnie, KONTAKT przewija do niego. Brak różnic wysokiego
priorytetu. Drobne: większe tytuły kart wpisów, białe pola w widżecie Bookero. Zostały kosmetyczne
(wyśrodkowanie na /darowizny, białe tło i węższa kolumna /o-nas, „Poznaj nasz zespół”).
Przy Operacji Lisia Kupa 2026 i Leśnej Szkole Przetrwania Bookero proponuje spływ — tak samo na starej
stronie (do sprawdzenia w panelu Bookero przez Korpus).
