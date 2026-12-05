# Google Play — stan Co Na Seans

## Pakiet Android 0.3.15

- Identyfikator `pl.pendulum.seansownik`, kod wersji 35 i docelowe API 36.
- Sprawdzony lokalnie AAB przeznaczony do testów zamkniętych. Bieżący kod jest dostępny w repozytorium, a status dystrybucji wersji można sprawdzić w Konsoli Play.
- Sprawdzona na emulatorze aktualizacja z 0.3.14 bez odinstalowania z zachowaniem testowego wpisu.

## Przeniesienie listy

Google Play aktualizuje istniejącą instalację w miejscu, jeśli zgadza się identyfikator aplikacji i podpis. W przypadku starszego APK o innym identyfikatorze lub podpisie użytkownik może wyeksportować listę do JSON ze starej aplikacji i wczytać plik w nowej.

## Test zamknięty i deklaracje

Dla nowych kont osobistych Google opisuje warunek co najmniej 12 testerów zapisanych nieprzerwanie przez 14 dni przed wnioskiem o dostęp produkcyjny. [Wymagania testowania Google Play](https://support.google.com/googleplay/android-developer/answer/14151465?hl=pl)

Formularz Bezpieczeństwo danych powinien odzwierciedlać rzeczywiste funkcje przesyłanej kompilacji. Przy ocenie pakietu Android uwzględnij katalog TMDB, zapytania o repertuar oraz diagnostykę biblioteki tłumaczeń Google ML Kit. [Informacje Google o danych ML Kit](https://developers.google.com/ml-kit/android-data-disclosure)
