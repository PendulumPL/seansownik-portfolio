# Architektura Co Na Seans

## Android

- `App.js` obsługuje nawigację, bibliotekę, edycję i konfigurację.
- `src/storage.js` i `src/library-storage.js` obsługują AsyncStorage i kolejkę zapisów. Biblioteka zachowuje dotychczasowy klucz `seansownik-items-v1`. Błąd odczytu nie powoduje zapisania pustej listy.
- `src/backup.mjs`, `src/duplicates.mjs` i `src/watchedOrder.mjs` odpowiadają za import JSON, wykrywanie duplikatów i kolejność obejrzanych tytułów.
- `src/tmdb.js` pobiera metadane, premiery, propozycje, opisy odcinków oraz dostępność w Polsce. `src/tmdbMapper.mjs` mapuje odpowiedzi, a `src/TitleDiscovery.js` wyświetla szczegóły.
- `src/CinemaProgramme.js` pobiera repertuar przez `src/cinemaApi.js`, z tego samego publicznego API co wersja przeglądarkowa. Zapytanie zawiera miasto i datę. Wybór kina filtruje otrzymany repertuar lokalnie. Dzień przeliczany jest według czasu polskiego.
- `android/app/src/main/java/com/seansownik/app/DescriptionTranslationPackage.kt` udostępnia tłumaczenie opisów przez model ML Kit pobrany na urządzenie. Tłumaczenie przez osobną usługę online jest opcjonalną konfiguracją.

## Przeglądarka

Wersja przeglądarkowa korzysta z React Native Web i osobnego wdrożenia. Biblioteka jest zapisywana w IndexedDB na tym samym adresie strony. Serwer pośredniczy w zapytaniach do katalogu i pobiera repertuar. API repertuaru ma 15-minutową pamięć podręczną.

Użytkownik może przenieść listę, eksportując i importując plik JSON. Nie ma automatycznej synchronizacji między telefonem a przeglądarką.

## Wydania

Android ma identyfikator `pl.pendulum.seansownik` w Google Play. Kod wersji 0.3.15 to 35, a docelowe API to 36. Nazwa pakietu i klucze zapisu pozwalają zachować zgodność dotychczasowych aktualizacji. Dla starszych instalacji spoza sklepu o innym identyfikatorze lub podpisie służy kopia JSON.
