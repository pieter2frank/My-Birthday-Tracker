# Changelog

## 1.2.4 (build 124) – december 2026

- Versienummer opgehoogd voor nieuwe testbuild; inhoud gelijk aan 1.2.3.

## 1.2.3 (build 123) – december 2026

**iPhone**
- Datumkiezer: nieuwe bottom sheet met draaiwiel, *Annuleren*/*Gereed*, leesbaar in dark mode,
  in de taal van de app. Eén tik in plaats van twee; tijdkiezer sluit niet meer na één draai.
- Datum wordt getoond als "15 december 1980" in plaats van "1980-12-15".

**Pro**
- Pro-status wordt opgehaald ook als de producten niet laden; laatste status wordt lokaal bewaard.
- Nieuwe knop **Aankopen herstellen**, Pro-status en Klant-ID in het Info-scherm.
- Paywall vanuit het Info-scherm opent nu ook op iOS.

**Meldingen**
- Fix: meldingen werden gewist zodra RevenueCat een statusupdate stuurde.
- Fix: weekoverzicht rond de jaarwisseling miste januari-verjaardagen.
- Meldingstriggers in het nieuwe formaat (geen deprecated `Date`).

**Overig**
- `eas.json` opgeschoond (preview = AAB, preview-apk = APK), `appVersionSource: local`.
- Ontbrekende dependency `expo-application` toegevoegd; fout pad Android-splash gecorrigeerd.
- Documentatie in `docs/`.
