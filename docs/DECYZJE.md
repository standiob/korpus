# DECYZJE — Korpus

- **D-01 (2026-12-11)** Projekt powstaje na ramach WrzosRun w nowym repo `standiob/korpus`; repo
  `wrzos` pozostaje bez zmian. Powód: polecenie Bartosza.
- **D-02 (2026-12-11)** Bramka płatności: Axepta (BLIK + przelew online), jak we WrzosRun, na koncie
  Korpusu. Powód: polecenie Bartosza.
- **D-03 (2026-12-11)** Styl graficzny i treści 1:1 z korpus.com.pl. Powód: polecenie Bartosza.
- **D-04 (2026-12-11)** Jedna płatność może obejmować rodzinę, drużynę lub klasę — zgłoszenie
  = osoba kontaktowa + lista uczestników. Powód: odpowiedź Bartosza.
- **D-05 (2026-12-11)** Serwis tylko po polsku (strona źródłowa nie ma wersji EN).
- **D-06 (2026-12-11)** Adresy URL jak w WordPressie (strony, `/blog/rrrr/mm/dd/slug`,
  `/blog/category/...`), bez końcowego ukośnika (Next przekierowuje 308). Powód: zachowanie SEO.
- **D-07 (2026-12-11)** Nowy serwis zastępuje całą stronę korpus.com.pl (cała treść WordPressa
  przenoszona do Strapi, WordPress do wyłączenia po migracji). Powód: wybór Bartosza.
- **D-08 (2026-12-11)** Do czasu podłączenia Axepty zapisy online są wyłączone w całym serwisie
  (`PAYMENT_PROVIDER=none`); strona pokazuje wydarzenia bez formularza. Powód: wybór Bartosza.
- **D-09 (2026-12-12)** Rezerwacja wiaty (i inne widżety Bookero ze starej strony) zostaje w Bookero:
  import zamienia skrypt `bookero_config` na znacznik `div.wp-bookero` (id, typ, adres skryptu),
  a komponent `BookeroWidget` ładuje widżet tylko z domeny bookero.pl. Powód: wybór Bartosza —
  Bookero ma kalendarz zajętości i działa bez zmian dla Korpusu.
