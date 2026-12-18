# Notities voor Claude / ontwikkelaars

- Eigenaar schrijft Nederlands en werkt op Windows: geef commando's voor PowerShell (en cmd).
- Lees eerst `docs/ARCHITECTUUR.md`, `docs/PRO-EN-AANKOPEN.md` en `docs/BUILD-EN-RELEASE.md`.
- Openstaande verbeterpunten: `docs/SCREENING-2026-12.md`. Werk `docs/CHANGELOG.md` bij per release.
- Controle vóór commit: `npx tsc --noEmit` en `npm run lint` (0 errors; warnings mogen).
- Versies staan lokaal in `app.json` (`appVersionSource: local`): bij elke store-upload
  `version`, `ios.buildNumber` en `android.versionCode` ophogen (buildnummer = major×1000 + minor×100 + patch:
  1.2.18 → 1218, 1.3.0 → 1300; zie BUILD-EN-RELEASE.md §4).
- Wijzig nooit bundle ID / package name / ENTITLEMENT_ID `pro`.
- Pro-logica: RevenueCat is de bron van waarheid; `pro_cache.v1` is alleen een offline-cache.
- iOS: native RevenueCat-paywall nooit openen terwijl een RN `<Modal>` open is.
- iOS: open nooit een tweede RN `<Modal>` naast een al geopende (bv. Info vanuit Instellingen): eerst sluiten, dan openen (onDismiss). Anders blijft een onzichtbare modal alle tikken blokkeren. Een `<Modal>` *genest* in de content van een andere (zoals de datumkiezer) werkt wel.
