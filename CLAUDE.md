# Notities voor Claude / ontwikkelaars

- Eigenaar schrijft Nederlands en werkt op Windows: geef commando's voor PowerShell (en cmd).
- Lees eerst `docs/ARCHITECTUUR.md`, `docs/PRO-EN-AANKOPEN.md` en `docs/BUILD-EN-RELEASE.md`.
- Openstaande verbeterpunten: `docs/SCREENING-2026-12.md`. Werk `docs/CHANGELOG.md` bij per release.
- Controle vóór commit: `npx tsc --noEmit` (lint is nog stuk, zie screening #9).
- Versies staan lokaal in `app.json` (`appVersionSource: local`): bij elke store-upload
  `version`, `ios.buildNumber` en `android.versionCode` ophogen (buildnummer = versie zonder punten).
- Wijzig nooit bundle ID / package name / ENTITLEMENT_ID `pro`.
- Pro-logica: RevenueCat is de bron van waarheid; `pro_cache.v1` is alleen een offline-cache.
- iOS: native RevenueCat-paywall nooit openen terwijl een RN `<Modal>` open is.
- iOS: open nooit een tweede RN `<Modal>` naast een al geopende (bv. Info vanuit Instellingen): eerst sluiten, dan openen (onDismiss). Anders blijft een onzichtbare modal alle tikken blokkeren. Een `<Modal>` *genest* in de content van een andere (zoals de datumkiezer) werkt wel.
