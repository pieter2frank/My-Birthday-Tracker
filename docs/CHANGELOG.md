# Changelog

## 1.2.16 (build 1216) – december 2026

- Facebook SDK: `advertiserIDCollectionEnabled` uit. De app verzamelt geen advertentie-ID meer,
  dus geen App Tracking Transparency-melding nodig (voorkomt afwijzing op Apple-richtlijn 5.1.2).

- Fix: knop *Aankopen herstellen* onderaan 'Over deze app' toonde geen tekst (de knop klapte in
  tot nul hoogte door `flex: 1` in een verticale lay-out). Nu met tekst en icoon.

## 1.2.15 (build 1215) – december 2026

- Fix (iOS): "Over deze app" vanuit Instellingen deed niets en daarna reageerde geen enkele knop
  meer. Oorzaak: iOS kan geen tweede (naast-gelegen) RN-`<Modal>` tonen terwijl er al één open is;
  er bleef een onzichtbare modal achter die alle tikken opving. Instellingen sluit nu eerst, daarna
  opent Info.

## 1.2.14 (build 1214) – december 2026

Bevat alle wijzigingen van 1.2.3 hieronder, plus het lokale werk van 1.2.13:
- Facebook SDK (react-native-fbsdk-next) toegevoegd.
- Expo SDK 54 bijgewerkt naar 54.0.29 met bijbehorende pakketten; React Native 0.81.5.
- Opslag zonder MMKV (alleen AsyncStorage), voor de 16 KB-paginagrootte-eis van Google Play.
- Nieuwe splash-afbeeldingen; iOS exportcompliance (ITSAppUsesNonExemptEncryption) ingesteld.
- Pro-cache wordt nu asynchroon geladen, omdat opslag async is.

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
