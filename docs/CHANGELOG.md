# Changelog

## 1.4.0 (build 1400) – december 2026 – "Pro 2.0"

Bouwt voort op 1.3.1. Nieuwe native module (`expo-contacts`): een nieuwe store-build is nodig,
geen OTA-update. Pro blijft een **eenmalige aankoop (lifetime)**; gratis blijft 20 personen.

**Nieuw in Pro**
- **Herinnering vooraf**: per persoon 1, 3, 7 of 14 dagen van tevoren een extra melding
  ("⏰ Binnenkort"), op dezelfde tijd als de melding op de dag. Standaardwaarde voor nieuwe
  personen en geïmporteerde contacten in *Instellingen › Meldingen*. Binnen 30 (iOS) / 60
  (Android) dagen met datum en leeftijd, daarna jaarlijks herhalend. iOS-limiet van 64 bewaakt.
- **Importeren uit Contacten** (*Instellingen › Automatische back-up › Importeren uit Contacten*):
  lijst met alle verjaardagen en jubilea uit het adresboek, alles nieuw staat aangevinkt, wie
  er al in staat is grijs. Telefoonnummer (bij voorkeur mobiel) komt mee. Alleen lezen, de
  app vraagt geen schrijfrecht (`WRITE_CONTACTS` geblokkeerd).
- **Automatische back-up** wekelijks of maandelijks, gemaakt bij het openen van de app.
  iOS: bestand `MyBirthdayTracker-backup.csv` in *Bestanden › Op mijn iPhone › My Birthday
  Tracker*. Android: in een zelfgekozen map (bv. Downloads of Google Drive). Geen back-up van
  een lege lijst. Knop "Nu back-up maken".
- **Felicitatieteksten**: eigen teksten met `{name}` en `{age}`, plus ingebouwde teksten per taal.
- **Sms en bellen** vanuit het nieuwe felicitatiescherm (als er een telefoonnummer is).
- **Pro-scherm** vóór de RevenueCat-paywall met het hele pakket en "eenmalige aankoop, geen
  abonnement". Pro-kaart, limietmelding en Instellingen gaan nu eerst naar dit scherm.

**Voor iedereen**
- **Confetti** als er vandaag iemand jarig is en je de app opent (niet vaker dan eens per
  10 minuten, niet bij "beweging verminderen"). Uit te zetten in *Instellingen › Weergave*.
- **Felicitatiescherm**: de WhatsApp-knop bij een jarige opent een scherm met een bewerkbare
  tekst, nu mét voornaam. WhatsApp opent direct de chat als er een telefoonnummer is.
- **Telefoonnummer** (optioneel) bij een persoon.
- **Back-upherinnering** in de lijst als de laatste back-up ouder is dan 90 dagen (vanaf
  5 personen); "Later" verbergt hem 30 dagen.
- Nederlandse en Engelse tekst van "Export mislukt" / "Niets om te exporteren" stonden omgedraaid.

**Techniek**
- Nieuwe bestanden: `src/messages.ts`, `src/contacts.ts`, `src/backup.ts`, `src/Confetti.tsx`,
  `src/GreetSheet.tsx`, `src/ProInfo.tsx`, `src/ContactsImport.tsx`, `src/i18n-v140.ts`.
- `app.json`: plugin `expo-contacts` (toestemmingstekst), `READ_CONTACTS`, iOS
  `UIFileSharingEnabled` + `LSSupportsOpeningDocumentsInPlace` (back-up zichtbaar in Bestanden).
- `rescheduleAllNotifications(..., isPro)`: herinneringen vooraf alleen met Pro.
- Tests: herinneringen vooraf, telefoonnummers, teksten, contacten, back-uptiming (25 tests).

## 1.3.1 (build 1301) – december 2026

Eerste store-versie van de nieuwe opzet. Build 1300 (als 1.3.0) is alleen intern getest; het
buildnummer moest omhoog voor een nieuwe upload naar Play.

Nieuwe opzet volgens [ANALYSE-UI-2026-12.md](./ANALYSE-UI-2026-12.md) en de goedgekeurde schetsen.

**Hoofdscherm**
- Balk onderaan weg. Groene **+-knop** rechtsonder (boven de iPhone-streep), **tandwiel** rechtsboven.
- Lijst: gekleurde initialen, "Vandaag / Morgen / Over 3 dagen" plus datum, kopjes *Vandaag* en
  *Deze week* alleen als er iets is, teller "Iedereen (18)".
- **Vegen naar links** toont *Bewerk* / *Wis*; tikken op een rij opent bewerken. Schermlezers
  krijgen dezelfde acties.
- Op- en neer scrollen wordt niet meer opgevat als vegen: vegen start pas na een duidelijke
  horizontale beweging (28 px in plaats van 10).
- **Pro-kaart** in de lijst vanaf 15 personen, in plaats van de vaste limiettekst.

**Toevoegen / bewerken**
- Bottom sheet met *Annuleren – titel – Opslaan*; Opslaan pas actief als er een naam staat.
- Nieuw: **Jaar onbekend** (dan geen leeftijd). Verwijderen kan ook vanuit het bewerkscherm.

**Instellingen**
- Eén pagina met *Meldingen · Weergave · Back-up · Pro · Over*. Het Info-venster is daarin
  opgegaan. Export/import staan onder *Back-up* met "Laatste back-up: …". Sorteren is verhuisd
  van het hoofdscherm naar *Weergave*.

**Eerste start**
- Welkom (taal bevestigen) → uitleg over meldingen → pas dán de toestemmingsvraag.
  Bestaande gebruikers zien dit niet.

**Meldingen**
- Na de eerste 30 (iOS) / 60 (Android) dagen komen er jaarlijks herhalende meldingen, zodat
  meldingen niet meer stoppen als de app een maand niet geopend is. Max. 64 op iOS bewaakt.

**Overig**
- Code: hulpbestanden van `app/` naar `src/`, nieuwe schermen in eigen bestanden.
- Tests (Jest): datums, CSV (incl. oude bestanden), inplannen van meldingen.
- CSV heeft een extra kolom `yearUnknown`; oude bestanden blijven importeerbaar.
- "Huwelijk" heet in het Nederlands nu "Jubileum". Trilfeedback bij opslaan en verwijderen.

## 1.2.18 (build 1218) – december 2026

Technische release, geen zichtbare wijzigingen bedoeld. Voorbereiding op de Apple-eis van april
2027 (Xcode 27 / iOS 27 SDK) en basis voor 1.3.0.

- Expo SDK 54 → 58, React Native 0.81 → 0.88, React 19.1 → 19.3. Alle Expo-pakketten
  bijgewerkt met `npx expo install --fix`.
- RevenueCat `react-native-purchases(-ui)` 9 → 11.1.1 (vast gepind). Versie 12 werkt op iOS alleen nog via Swift Package Manager (geen CocoaPods), wat in Expo 58 nog een preview is; de bijbehorende pod `PurchasesHybridCommon` 21.x staat niet op CocoaPods trunk, waardoor de iOS-build faalde bij "Install pods". Pas naar 12 als Expo SPM standaard ondersteunt.
- Datumkiezer `@react-native-community/datetimepicker` 8 → 9.
- iOS-builds met Xcode 27 (`"image": "sdk-58"` in `eas.json`); scene life cycle via Expo.
- Minimale iOS-versie 15.1 → 16.4.
- `app.json`: `newArchEnabled` en `edgeToEdgeEnabled` weg (niet meer instelbaar, altijd aan);
  vaste Kotlin-/NDK-versies weg (SDK 58 kiest zelf).
- `SafeAreaView` uit `react-native-safe-area-context` (screening #18).
- Ongebruikte voorbeeldbestanden uit de Expo-template en `@react-navigation/*`, `expo-symbols`
  verwijderd (expo-router heeft React Navigation niet meer nodig).
- Lint werkt weer: ESLint 9 met één flat config (`eslint.config.js`), `.eslintrc.js` weg.
- Nieuwe regel voor buildnummers vanaf 1.3.0 (1300), zie BUILD-EN-RELEASE.md §4.

## 1.2.17 (build 1217) – december 2026

Zie [PRODUCTREVIEW-2026-12.md](./PRODUCTREVIEW-2026-12.md), punten 1–6.

- Fix: bij het opstarten kon de verjaardagslijst (en de instellingen) worden overschreven met een
  lege lijst. Gegevens worden nu eerst geladen; pas daarna wordt er opgeslagen en ingepland.
- Fix: de schakelaar *Wekelijkse samenvatting* werkt nu echt.
- Nieuw: bij een eerste installatie volgt de app de taal van de telefoon.
- CSV-import: duidelijke foutmelding bij een verkeerd bestand, ongeldige datums worden
  overgeslagen, Excel-bestanden met BOM werken. CSV-export: ontbrekende "melding op de dag" = aan.
- Opstarten 1,5 seconde sneller (geen kunstmatige wachttijd meer).
- Facebook SDK verwijderd en Android-permissie `AD_ID` geblokkeerd: de app stuurt geen gegevens
  meer naar Facebook. Na deze release de privacylabels (App Store Connect) en Data safety
  (Play Console) bijwerken: geen advertentie-ID, geen gegevens gedeeld met derden.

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
