# Korpus — serwis Złotowskiego Korpusu Ekspedycyjnego korpus.com.pl (strona, zapisy z płatnościami, panel redakcyjny)

Zbudowany na ramach projektu WrzosRun (repo `standiob/wrzos`) — tamtego repo nie modyfikujemy.

## Rytuał startu sesji

Czytaj w tej kolejności, nie skanuj repo pełnotekstowo:
1. Ten plik.
2. [docs/STATE.md](docs/STATE.md) — stan na dziś.
3. [docs/DZIENNIK.md](docs/DZIENNIK.md) — „Stan otwartych ryzyk", „Czeka na człowieka" + ostatni wpis.
4. [docs/LEKCJE.md](docs/LEKCJE.md) — wyłącznie sekcja „Zasady aktywne".
5. [docs/USTAWIENIA.md](docs/USTAWIENIA.md) — preferencje projektu.
6. Aktywny plan (`STATUS.md`) — tylko jeśli wskazany niżej.

`docs/DECYZJE.md` czytasz, gdy temat tego wymaga. Kontekst uruchomieniowy dev (env, seeding CMS,
pułapki Strapi/Next) jest w [AGENTS.md](AGENTS.md) — zajrzyj tam przed uruchamianiem serwisów.

**Frazy sesji:** „kontynuujemy pracę" → rytuał startu, akapit „gdzie jesteśmy" **i jedno zdanie
z propozycją najbliższego kroku**; „sprawdź status" → stan, plany, ryzyka, zaległości
dokumentacyjne; „kończymy na dziś" → sync dokumentów, wpis do dziennika, przegląd ryzyk,
sprzątanie artefaktów roboczych, propozycja commita.

**Sprawa przeterminowana:** pozycja sekcji „Czeka na człowieka" starsza niż `N` dni (wiersz
`Przegląd spraw człowieka` w [docs/USTAWIENIA.md](docs/USTAWIENIA.md), domyślnie 30) wymusza
decyzję **przed** akapitem „gdzie jesteśmy": pytasz partiami po cztery — zamknąć / odroczyć
o kolejne `N` dni / rozstrzygnąć teraz. Sesja nieinteraktywna: sam raport, bez pytań.

## Stan prac

| Co | Status | Gdzie |
|---|---|---|
| Strona w stylu korpus.com.pl (PL) | DZIAŁA lokalnie | docs/STATE.md |
| Wydarzenia, zapisy grupowe, płatności Axepta, maile | DZIAŁA lokalnie (mock) | docs/STATE.md |
| Panel CMS i eksporty CSV | DZIAŁA lokalnie | docs/STATE.md |
| Import treści z WordPressa | GOTOWY SKRYPT, nieuruchomiony na produkcji | scripts/wp-import |
| Wdrożenie | NIEROZPOCZĘTE | docs/STATE.md |

Aktywny plan: brak

## Reguły procesu

- Dokumentacja po polsku, kod i identyfikatory po angielsku, commity conventional
  (`feat(…)`/`fix(…)`), opis zmiany może być po polsku — jak w dotychczasowej historii.
- Sekrety wyłącznie w `.env` / `cms/.env` / `web/.env.local` (gitignored) — nigdy w plikach
  śledzonych; w przykładach (`*.example`) tylko placeholdery.
- Zadanie jest ukończone dopiero z aktualnym STATE i wpisem w DZIENNIKU (ta sama tura).
- Decyzji z `docs/DECYZJE.md` nie proponuje się ponownie; nowe rozstrzygnięcia zapisuj tam jako
  `D-NN` z datą i powodem.
- Dane osobowe zgłoszeń nigdy przez publiczne API — tylko server-side z tokenem; lista startowa
  pokazuje wyłącznie pola publiczne.
- Wątek spoza zakresu etapu → zatrzymaj się i zapytaj: odnoga (`/relai-branch`), aneks do planu czy
  „świadomie odłożone" do dziennika. Nigdy „przy okazji".

## Reguły profilu (app)

- Pierwszy plik źródłowy w projekcie → w tej samej turze powstaje `docs/ARCHITEKTURA.md` i pada
  jedno pytanie o podejście do testów; odpowiedź do `docs/USTAWIENIA.md`.
- Kierunek wizualny jest ustalony: 1:1 ze stroną korpus.com.pl — patrz `docs/DESIGN.md`.
- Pierwsze wdrożenie środowiska → `docs/srodowiska/<nazwa>.md` z URL-em, wskazaniem dostępów,
  procedurą wdrożenia i procedurą cofnięcia.
- W `docs/srodowiska/` są nazwy zmiennych i miejsce przechowywania sekretu — nigdy wartości.
- Zmiana modułu opisanego w `ARCHITEKTURA.md` aktualizuje ten opis w tej samej turze.

## Definicja ukończenia

Zadanie jest ukończone, gdy kod działa **i** `docs/STATE.md` oraz wpis w `docs/DZIENNIK.md` są
zaktualizowane w tej samej turze. Bez tego zadanie jest w toku, niezależnie od stanu kodu.

## Dobór modeli (rekomendacja, nie reguła)

Analiza, architektura i plany → model najsilniejszy. Wykonanie etapów → model wyważony. Zadania
mechaniczne → model najtańszy. Przy każdym planie potwierdzasz wybór; trafia on do STATUS planu.
Nazwy modeli tego narzędzia są w `.claude/relai/MODELE-<narzędzie>.md` (data listy w polu
`list-date`, odświeżenie: `/relai-models`) — tutaj stoją klasy, bo nazwy się starzeją.

## Implementation guidelines (sekcja niemutowalna)

- **Think before coding**: nie zakładaj — sprawdź; niejasność → pytanie, nie domysł.
- **Simplicity first**: najprostsze działające rozwiązanie; zero spekulacyjnej generyczności.
- **Surgical changes**: zmieniaj minimum konieczne; nie refaktoryzuj przy okazji.
- **Goal-driven**: każda zmiana mapuje się na cel zadania; poza zakresem → do DZIENNIKA.
