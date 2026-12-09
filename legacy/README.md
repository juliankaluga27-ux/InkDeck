# InkDeck Legacy 1.0 beta 1

Osobna aplikacja na iPada mini 1 (A1432, ARMv7, iOS 9.3.5). Cel systemowy:
iOS 9.0, iPad. Identyfikator `pl.inkdeck.legacy` pozwala zainstalować ją
niezależnie od nowszego wydania InkDeck.

Kompilacja pakuje gry i narzędzia offline z wersji Kindle, m.in. szachy, warcaby,
Wordle, Snake, Sudoku, Sapera i InkWriter. Szachy i warcaby mają tryby lokalne.
Ta edycja nie zawiera pokojów online, Ink AI, aktualizatora Kindle ani Apple Watch.

IPA jest niepodpisane. Do instalacji wybierz narzędzie i profil podpisu, które
obsługują iOS 9 oraz aplikacje 32-bitowe. Samo otwarcie IPA w aplikacji Pliki nie
instaluje programu. Podpisanie i uruchomienie na fizycznym iPadzie mini 1 to
osobny test od sprawdzania paczki i gier w przeglądarce.

## Budowanie

Uruchom `bash legacy/build.sh /pełna/ścieżka/InkDeck-Legacy.ipa`.
Wymagane: Node.js, ImageMagick, Python 3, zip oraz stary SDK iOS i kompilator
z obsługą ARMv7. Na macOS użyj Xcode z linkerem obsługującym ARMv7
i ustaw `LEGACY_SDK` na katalog iPhoneOS9.3.sdk, jeśli nie jest domyślny.

Ścieżka użyta do kompilacji na Linuksie: Clang 19, SDK iPhoneOS9.3 z
theos/sdks (rewizja 0222fd5413cf4b9af096f37b4621afa2688572f7) i cctools/ld64
(rewizja 4da2f3b, z usuniętą nieużywaną metodą `Blob::clone()`, której nie
przyjmuje nowy Clang). Ustaw `LEGACY_CLANG`, `LEGACY_SDK`, `LEGACY_LD`
i `LEGACY_NM` na odpowiedni kompilator, SDK, linker i nm. Ten wariant
wymaga PyYAML. Tymczasowe pliki używane do linkowania powstają z listy
eksportów ARMv7 w SDK. Nie trafiają do IPA: na iPadzie aplikacja ładuje
frameworki systemowe.

`legacy/verify.py` sprawdza metadane, zasoby, architekturę i powiązania
systemowe gotowego IPA. `node legacy/prepare.js /tmp/inkdeck-web` przygotowuje
samą warstwę gier; test przeglądarkowy (Playwright z Chromium) to
`node legacy/smoke.js /tmp/inkdeck-web`.
