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
app/
  _layout.tsx        Router-root (Stack zonder header)
  index.tsx          Het hele hoofdscherm: lijst, filters, modals (bewerken, instellingen, info), Pro/paywall, CSV
  components.tsx     DatePickerField, TimePickerButton (+ iOS bottom sheet), Pill, PersonRow
  notifications.ts   Toestemming, Android-kanalen, inplannen dagmelding + weekoverzicht
  storage.ts         MMKV/AsyncStorage wrapper (getJSON/setJSON)
  constants.ts       Opslagsleutels, FREE_LIMIT (20), ENTITLEMENT_ID ('pro'), RevenueCat API-keys
  i18n.ts            Teksten in nl, en, de, es, pt, fr, it  (functie t(L, key, params))
  theme.ts           Kleuren licht/donker + StyleSheet
  types.ts           Person, Settings, Locale, …
  utils.ts           Datumrekenen, CSV import/export, uuid
docs/                Deze documentatie
cleaninstall.bat     Windows-script: alles wissen en schoon installeren
privacy-policy.html  Privacyverklaring (gelinkt vanuit de stores)
```

> Let op: expo-router behandelt elk bestand in `app/` als mogelijke route. De hulpbestanden
> (`utils.ts`, `i18n.ts`, …) zouden netter in `src/` staan. Zie de screening.

## Datamodel

```ts
Person = { id, name, type: 'birthday'|'anniversary'|'other', dateISO: 'YYYY-MM-DD', label?, sameDayReminder? }
```

- Opslagsleutels: `people.v5`, `settings.v5`, `pro_cache.v1` (laatst bekende Pro-status).
- Datums worden als tekst `YYYY-MM-DD` bewaard en voor rekenwerk omgezet naar een lokale
  `Date` om 12:00 uur (voorkomt tijdzone/zomertijd "dag te vroeg"-fouten).
- Backups: CSV-export/import (`id,name,type,dateISO,label,sameDayReminder`).

## Meldingen

- `rescheduleAllNotifications()` wist alles en plant opnieuw in, 1,5 s nadat personen of
  instellingen veranderen (via een "signature"-string).
- Dagmelding: één melding per dag waarop iets te vieren is, voor de komende 30 dagen (iOS) /
  60 dagen (Android). iOS staat maximaal 64 ingeplande meldingen toe.
- Weekoverzicht: 8 (iOS) / 12 (Android) weken vooruit.
- Gevolg: wie de app langer dan ~30 dagen niet opent, krijgt op iOS geen meldingen meer. Zie screening.

## Pro / betalingen

Zie [PRO-EN-AANKOPEN.md](./PRO-EN-AANKOPEN.md).

## Datum- en tijdkiezer

- Android: native dialoog (`display="default"`), sluit na kiezen.
- iOS: eigen bottom sheet met `display="spinner"`, tijdelijke waarde en knoppen
  *Annuleren* / *Gereed*. `textColor` + `themeVariant` houden het wiel leesbaar in dark mode.
  Minimumdatum 1 jan 1900, taal volgt de app-taal.
