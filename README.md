# Co Na Seans

Prywatna lista filmów i seriali Pawła Karolaka. Projekt zaczął się od papierowego notesu, w którym moja partnerka zapisywała tytuły. Dziś aplikacja pomaga też wybrać film na wieczór, sprawdzić jego dostępność lub znaleźć seans w kinie.

**[Otwórz aplikację w przeglądarce](https://seansownik-web-myszo.pabloxds.chatgpt.site/)** · [Co Na Seans w Google Play](https://play.google.com/store/apps/details?id=pl.pendulum.seansownik) · [Opis projektu w portfolio](https://pendulumpl.github.io/seansownik-portfolio/seansownik.html)

## Funkcje

- **Moja lista** z trzema statusami, własnymi ocenami, notatkami i filtrami platform.
- **Start** z wyszukiwaniem w TMDB, propozycjami na dziś i losowaniem z listy do obejrzenia.
- **Szczegóły tytułu** z opisem, odcinkami serialu, podobnymi tytułami i ofertami streamingu w Polsce z JustWatch przez TMDB.
- **Kino** z wyborem miasta, daty i kina, aktualnymi godzinami seansów oraz premierami w Polsce.
- **Personalizacja** z wyborem platform, motywu oraz kinowego kompana.
- **Kopia listy** w pliku JSON, którą można wczytać na innym urządzeniu.

Lista i notatki są zapisywane lokalnie. Na Androidzie używam AsyncStorage, a w przeglądarce IndexedDB. Przeniesienie listy między nimi odbywa się przez plik kopii. Zasięg repertuaru zależy od danych źródłowych.

## Ekrany aplikacji

| Start na Androidzie | Moja lista na Androidzie | Repertuar w przeglądarce |
|:---:|:---:|:---:|
| <img src="docs/screenshots/co-na-seans-start.webp" alt="Start z kinową kurtyną i propozycjami filmów" width="230"> | <img src="docs/screenshots/co-na-seans-lista.webp" alt="Biblioteka filmów i seriali z filtrami" width="230"> | <img src="docs/screenshots/co-na-seans-repertuar-web.webp" alt="Repertuar z filtrami miasta, daty i kina" width="230"> |

## Kod i uruchomienie

Repozytorium zawiera kod Androida **0.3.15 (35)** i portfolio publikowane przez GitHub Pages z katalogu `docs/`. Aplikacja przeglądarkowa działa pod adresem podanym powyżej.

Do pracy z aplikacją użyj Node.js 22, Expo SDK 53 i React Native 0.79.2. Do kompilacji Androida potrzebne są również JDK 17 i Android SDK z API 36. Gradle używa NDK 27 zgodnie z konfiguracją projektu.

```bash
npm ci
cp .env.example .env
npm test
npm run android
```

W PowerShell zamiast `cp` można użyć `Copy-Item .env.example .env`. W `.env` ustaw własny `EXPO_PUBLIC_TMDB_TOKEN`, aby uruchomić wyszukiwanie i szczegóły. Expo dołącza wartość `EXPO_PUBLIC_*` do kodu klienta. Pusta wartość wystarcza do uruchomienia testów i eksportu JS. Sekrety serwera oraz klucz przesyłania Google Play przechowuj osobno.

Tłumaczenie opisów przez ML Kit korzysta z modułu natywnego w katalogu `android/`. Tryb deweloperski Android używa standardowego lokalnego podpisu debug, który Gradle może wygenerować przy pierwszej kompilacji.

## Weryfikacja

GitHub Actions instaluje zależności, uruchamia testy Node.js i eksportuje aplikację przez Expo. Przeszło 57 testów. Na odizolowanym emulatorze sprawdziłem aktualizację z 0.3.14 z zachowaniem wpisu, zmianę miasta, daty i kina oraz dostępność filmu w streamingu. Osobną próbą pozostaje aktualizacja na fizycznym telefonie.

[Architektura aplikacji](docs/architecture.md) · [Stan testów Google Play](docs/google-play-audit.md) · [Polityka prywatności](https://pendulumpl.github.io/seansownik-portfolio/privacy.html)

## Autor

**Paweł Karolak** · [Portfolio](https://pendulumpl.github.io/seansownik-portfolio/) · [LinkedIn](https://www.linkedin.com/in/pawel-karolak-lodz/) · [GitHub](https://github.com/PendulumPL)

Ustalałem kierunek projektu, testowałem kolejne wersje i wprowadzałem poprawki po uwagach testerki. Narzędzia AI wspierały implementację i analizę błędów.

[Myszy](https://github.com/PendulumPL/myszy-android) to mój osobny projekt do wspólnego rozliczania wydatków. [Opis projektu Myszy](https://pendulumpl.github.io/seansownik-portfolio/myszy.html)
