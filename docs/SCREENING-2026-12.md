# Code-screening – december 2026

Uitgangspunt: versie 1.2.2 (commit `0e85213`). ✅ = opgelost in 1.2.3 (deze PR).

## Prioriteit 1 – nu doen

| # | Bevinding | Status |
|---|---|---|
| 1 | **iOS datumkiezer**: `display="compact"` werd pas getoond na een tik (dus twee tikken nodig) en de picker sloot bij de eerste `onChange`. De tijdkiezer (`spinner`) sloot na één draai aan het wiel. | ✅ eigen iOS bottom sheet |
| 2 | **Pro kwijt**: Pro-status werd niet opgehaald als `getOfferings()` faalde; geen herstelknop; status niet bewaard. | ✅ zie PRO-EN-AANKOPEN.md |
| 3 | **Meldingen gewist**: RevenueCat-listener plande meldingen opnieuw in met een lege personenlijst. | ✅ |
| 4 | **Apple-eis restore-knop** (richtlijn 3.1.1) ontbrak. | ✅ |
| 5 | **RevenueCat/App Store-config controleren** (Paid Apps Agreement, productstatus, entitlement aan beide producten). | Zelf doen, checklist in PRO-EN-AANKOPEN.md |

## Prioriteit 2 – volgende update

| # | Bevinding | Advies |
|---|---|---|
| 6 | ✅ 1.2.18 · **Expo SDK 54 is verouderd** (nu SDK 58). Google Play eist sinds 31 aug 2026 target API 36; SDK 54 haalt dat (targetSdk 36), maar de volgende eis (2027) en nieuwe iOS-versies vragen om bijwerken. Ook `react-native-purchases` 9 → 11.1 en `datetimepicker` 8 → 9. | Per SDK-stap upgraden (`npx expo install expo@^55` → `npx expo install --fix`, enz.), steeds testen. Aparte branch. |
| 7 | ✅ 1.3.0 · **iOS-meldingen stoppen** na ±30 dagen als de app niet geopend wordt (alles wordt vooruit ingepland, iOS max. 64). | Jaarlijkse `CALENDAR`-triggers per persoon (`repeats: true`, max 64 → beperken tot eerstvolgende 60) of `expo-background-task` om periodiek opnieuw in te plannen. |
| 8 | ✅ 1.3.0 · **Hulpbestanden in `app/`**: expo-router ziet `utils.ts`, `i18n.ts` enz. als routes. | Verplaatsen naar `src/` en imports aanpassen. |
| 9 | ✅ 1.2.18 · **Lint werkt niet**: `.eslintrc.js` én `eslint.config.js` naast elkaar met ESLint 8; `npm run lint` crasht. | Eén flat config (`eslint-config-expo/flat`) en ESLint 9. |
| 10 | **Android `SCHEDULE_EXACT_ALARM`**: Play vraagt hiervoor een verklaring; voor verjaardagsmeldingen is exact niet nodig. | Permission verwijderen of declaratie in Play Console invullen. |
| 11 | **Splash-config**: top-level `splash` is verouderd. | Overstappen op de `expo-splash-screen` config-plugin. |
| 12 | ✅ (MMKV verwijderd in 1.2.14) · `react-native-mmkv` 2.x met New Architecture: werkt, maar v3/v4 is de New-Arch-versie. Fallback naar AsyncStorage laadt data via een omweg. | Meenemen in de SDK-upgrade; bestaande data migreren testen. |

## Prioriteit 3 – kwaliteit en UX

| # | Bevinding | Advies |
|---|---|---|
| 13 | ◐ 1.3.0 (Instellingen, eerste start, bewerkscherm en lijstrij apart) · `app/index.tsx` is ~850 regels (alles in één component). | Opsplitsen: `EditPersonModal`, `SettingsModal`, `InfoModal`, hook `usePro()`. |
| 14 | ✅ 1.3.0 (Jest, `npm test`) · Geen tests. | Jest + unit-tests voor `utils.ts` (leeftijd, eerstvolgende datum, CSV) en de weekplanning. |
| 15 | 29 februari: in niet-schrikkeljaren valt de melding op 1 maart. | Bewuste keuze maken (28 feb of 1 mrt) en vastleggen. |
| 16 | ✅ 1.3.0 · Geen bevestiging bij lege naam (opslaan doet dan stil niets). | Knop uitgrijzen of melding tonen. |
| 17 | ✅ 1.3.0 (NL) · Tekst "Huwelijk" als type; app is breder bruikbaar. | Overweeg "Jubileum". |
| 18 | ✅ 1.2.18 · `SafeAreaView` uit `react-native` is deprecated. | `react-native-safe-area-context` gebruiken (al geïnstalleerd). |
| 19 | Wekelijkse datum-labels gebruiken alleen nl/de/en-locales. | `LOCALE_TAG` uit `utils.ts` hergebruiken. |
| 20 | README was de standaard Expo-tekst. | ✅ vervangen |

## Kleine fixes die in 1.2.3 zijn meegenomen

- `expo-application` werd gebruikt maar stond niet in `package.json` (werkte toevallig via een andere package).
- Android-splash verwees naar een niet-bestaand pad.
- Eigen typedefinitie voor `react-native-purchases-ui` overschreef de echte types (TypeScript-fouten); verwijderd. `npx tsc --noEmit` is nu foutloos.
- Notificatietriggers in het nieuwe `{ type: 'date' }`-formaat.
- Weekoverzicht rond de jaarwisseling.
- Verwarrend reservebestand `eas reserve voor test apk bouwen.json` en `app/Revenue cat id.md` opgenomen in de docs en verwijderd.
