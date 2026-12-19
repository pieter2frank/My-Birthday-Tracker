# Architectuur – My Birthday Tracker

Laatst bijgewerkt: december 2026 (versie 1.2.3)

## In één oogopslag

| Onderdeel | Keuze |
|---|---|
| Framework | Expo SDK 58 (managed workflow, geen `android/` of `ios/` map in git) |
| React Native | 0.88, React 19.3, New Architecture (verplicht sinds SDK 55), Hermes |
| Navigatie | expo-router (één scherm: `app/index.tsx`) |
| Opslag | AsyncStorage – alles lokaal op het toestel |
| Meldingen | expo-notifications, lokaal ingepland (geen server) |
| Betalingen | RevenueCat (`react-native-purchases` + `react-native-purchases-ui` paywall) |
| Builds | EAS Build / EAS Submit (Expo-account `fascination`, project `birthday-reminder`) |

Identifiers (nooit wijzigen, anders is het een andere app in de stores):

- iOS bundle identifier: `app.mybirthdaytracker`
- Android package: `com.pieter2frank.birthdayreminder`
- EAS projectId: `5671d07d-15c4-4db5-85ba-cc78a50ff60b`

## Bestanden

```
app/                 Alleen routes (expo-router)
  _layout.tsx        Router-root: GestureHandlerRootView + Stack zonder header
  index.tsx          Hoofdscherm: gegevens laden/opslaan, lijst, +-knop, Pro/paywall, CSV,
                     en het tonen van Instellingen / eerste start / bewerkscherm
src/                 Alle overige code (sinds 1.3.0, screening #8)
  ui.tsx             Lijstrij met vegen (PersonRow), Avatar, ProCard, Switch, Section/Row
  SettingsPage.tsx   Instellingen als één pagina (overlay, géén Modal)
  Onboarding.tsx     Eerste start: welkom → uitleg meldingen → toestemming (overlay)
  PersonSheet.tsx    Toevoegen/bewerken als bottom sheet (RN Modal), incl. herinnering vooraf + telefoon (1.4.0)
  GreetSheet.tsx     Felicitatiescherm (RN Modal): tekst kiezen, WhatsApp / sms / bellen / delen (1.4.0)
  ProInfo.tsx        Pro-scherm vóór de RevenueCat-paywall (overlay) (1.4.0)
  ContactsImport.tsx Verjaardagen kiezen uit Contacten (overlay) (1.4.0)
  Confetti.tsx       Confetti bij een verjaardag vandaag (reanimated, geen native module) (1.4.0)
  contacts.ts        Contacten lezen (expo-contacts, nieuwe API) en omzetten naar personen (1.4.0)
  backup.ts          Automatische back-up + wanneer de back-upherinnering komt (1.4.0)
  messages.ts        Felicitatieteksten, {name}/{age}, telefoonnummers voor WhatsApp/sms (1.4.0)
  i18n-v140.ts       Teksten van 1.4.0
  components.tsx     DatePickerField, TimePickerButton (+ iOS bottom sheet), Pill
  notifications.ts   Toestemming, Android-kanalen, inplannen dag-, jaar- en weekmeldingen
  storage.ts         AsyncStorage wrapper (getJSON/setJSON)
  constants.ts       Opslagsleutels, FREE_LIMIT (20), PRO_CARD_FROM (15), ENTITLEMENT_ID, RevenueCat-keys
  i18n.ts            Teksten in nl, en, de, es, pt, fr, it  (functie t(L, key, params))
  i18n-v130.ts       Teksten die in 1.3.0 zijn toegevoegd (worden in i18n.ts samengevoegd)
  theme.ts           Kleuren licht/donker + StyleSheet
  types.ts           Person, Settings, Locale, …
  utils.ts           Datumrekenen, CSV import/export, initialen, uuid
  __tests__/         Jest-tests (npm test): datums, CSV, inplannen van meldingen
docs/                Deze documentatie
cleaninstall.bat     Windows-script: alles wissen en schoon installeren
privacy-policy.html  Privacyverklaring (gelinkt vanuit de stores)
```

> Instellingen en de eerste start zijn bewust gewone `View`s over het scherm heen en geen
> `<Modal>`: zo kunnen de RevenueCat-paywall, het deelmenu (export) en de bestandskiezer
> (import) altijd openen. Alleen het bewerkscherm en de datum/tijdkiezer zijn Modals.

## Datamodel

```ts
Person = { id, name, type: 'birthday'|'anniversary'|'other', dateISO: 'YYYY-MM-DD', label?, sameDayReminder?, yearUnknown?,
           daysBefore?, phone?, contactId? }                         // laatste drie: 1.4.0
Settings = { …, onboardingDone?, lastBackupISO?,                       // 1.3.0
             defaultDaysBefore?, autoBackup?, backupDirUri?, lastAutoBackupISO?,
             backupNudgeSnoozeISO?, templates?, confetti? }           // 1.4.0
```

- Opslagsleutels: `people.v5`, `settings.v5`, `pro_cache.v1` (laatst bekende Pro-status).
- Datums worden als tekst `YYYY-MM-DD` bewaard en voor rekenwerk omgezet naar een lokale
  `Date` om 12:00 uur (voorkomt tijdzone/zomertijd "dag te vroeg"-fouten).
- `yearUnknown`: dag en maand bekend, jaar niet; `dateISO` bevat dan jaar 2000 (schrikkeljaar) en er
  wordt geen leeftijd getoond.
- Backups: CSV-export/import (`id,name,type,dateISO,label,sameDayReminder,yearUnknown`). Bestanden
  van vóór 1.3.0 (zonder de laatste kolom) worden ook ingelezen.

## Meldingen

- `rescheduleAllNotifications()` wist alles en plant opnieuw in, 1,5 s nadat personen of
  instellingen veranderen (via een "signature"-string). Het vraagt zelf geen toestemming meer;
  dat gebeurt bij de eerste start (na uitleg) of, voor bestaande gebruikers, bij het opstarten.
- Dagmelding (met leeftijd): één melding per dag waarop iets te vieren is, voor de komende
  30 dagen (iOS) / 60 dagen (Android).
- Daarna (sinds 1.3.0): een **jaarlijks herhalende** melding per dag (`YEARLY`-trigger, zonder
  leeftijd). Opent iemand de app maandenlang niet, dan komen de meldingen dus toch.
- Weekoverzicht: 4 (iOS) / 12 (Android) weken vooruit.
- Herinnering vooraf (1.4.0, alleen Pro): extra melding "⏰ Binnenkort" X dagen ervoor, binnen
  de horizon met datum, daarna jaarlijks (dag/maand uit een niet-schrikkeljaar; rond 29 feb kan
  het in een schrikkeljaar een dag schuiven). Deelt het budget hieronder.
- iOS bewaart maximaal 64 meldingen: weekoverzichten + dagmeldingen + zoveel mogelijk
  jaarlijkse (dichtstbijzijnde eerst). Getest in `src/__tests__/notifications.test.ts`.
- 29 februari valt in niet-schrikkeljaren op 1 maart (screening #15).

## Pro / betalingen

Zie [PRO-EN-AANKOPEN.md](./PRO-EN-AANKOPEN.md).

## Datum- en tijdkiezer

- Android: native dialoog (`display="default"`), sluit na kiezen.
- iOS: eigen bottom sheet met `display="spinner"`, tijdelijke waarde en knoppen
  *Annuleren* / *Gereed*. `textColor` + `themeVariant` houden het wiel leesbaar in dark mode.
  Minimumdatum 1 jan 1900, taal volgt de app-taal.
