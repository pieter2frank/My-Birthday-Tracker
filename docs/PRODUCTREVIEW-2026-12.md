# Productreview – december 2026 (na 1.2.16)

Aanvulling op [SCREENING-2026-12.md](./SCREENING-2026-12.md) (techniek) en
[ANALYSE-UI-2026-12.md](./ANALYSE-UI-2026-12.md) (schermen en bediening). Wat daar al staat
(+-knop, tandwiel, Back-up-blok, vegen, "over X dagen", Contacten, SDK-upgrade) wordt hier niet
herhaald. Gerangschikt op impact ten opzichte van moeite.

## A. Bugs – opgelost in 1.2.17

| # | Bevinding | Oplossing |
|---|---|---|
| 1 | **Kans op gegevensverlies bij opstarten.** De opgeslagen lijst werd pas gelezen ná de meldingentoestemming, terwijl een opslag van de *lege* beginlijst al na 200 ms liep. Stond de toestemmingsvraag (Android 13+) in beeld of was de telefoon traag, dan werd de lijst – en de instellingen – overschreven. | Eerst laden, dan pas opslaan en meldingen inplannen (`loaded`-vlag in `app/index.tsx`). |
| 2 | Schakelaar **Weekoverzicht** werd genegeerd: het weekoverzicht kwam altijd. | `rescheduleAllNotifications` kijkt naar `weeklySummaryEnabled`. |
| 3 | App startte altijd in het **Engels**; `expo-localization` werd niet gebruikt. | Standaardtaal = taal van de telefoon (als die ondersteund is). Bestaande gebruikers houden hun opgeslagen taal. |
| 4 | **CSV-import**: fout bestand gaf geen melding; geen datumcontrole; export zette "melding op de dag" op *uit* als het veld ontbrak. Excel-BOM gaf "header ongeldig". | Fouten altijd gemeld, ongeldige rijen overgeslagen, lege waarde = aan, BOM genegeerd. |
| 5 | Elke start wachtte **1,5 s** extra op het opstartscherm. | Wachttijd weg; splash verdwijnt zodra de gegevens geladen zijn. |
| 6 | **Privacy**: de app belooft "je gegevens verlaten je telefoon nooit", maar de Facebook SDK verstuurde automatisch app-events, en de Android-app vroeg `AD_ID` aan. Eigenaar gebruikt de SDK niet voor advertenties. | Facebook SDK verwijderd; `AD_ID` geblokkeerd (`blockedPermissions`). Privacylabels in App Store Connect / Data safety in Play Console nalopen. |

## B. Groei en waarde – volgende stappen

| # | Voorstel | Impact | Moeite |
|---|---|---|---|
| 7 | **Pro meer waard maken.** Nu alleen "meer dan 20 personen". Pakket: importeren uit Contacten, widget, automatische back-up, eigen felicitatieteksten. Laat dit pakket in de paywall zien; toon de Pro-kaart vanaf ~15 personen. Vooruitkijken bestaat al: de **wekelijkse samenvatting** (instelbare dag en tijd) meldt alle verjaardagen van de komende 7 dagen. Eventuele aanvulling: per persoon een vaste herinnering X dagen vooraf (bv. 3 dagen, om een cadeau te kopen), los van de weekdag van de samenvatting – kleinere winst dan de andere punten. | hoog | middel |
| 8 | **Automatische back-up.** Gegevens staan alleen op de telefoon. Periodiek een back-upbestand wegschrijven (iOS: zichtbaar in Bestanden via `UIFileSharingEnabled`; Android: Drive/Downloads) + seintje "laatste back-up 3 maanden geleden". | hoog | middel |
| 9 | **Eerste start / onboarding.** Nu: leeg scherm + direct de systeemvraag over meldingen. Beter: korte welkomst (taal bevestigen → eerste verjaardag toevoegen of importeren → daarna pas toestemming vragen). | hoog | klein–middel |
| 10 | **Betrouwbare meldingen.** Per persoon een jaarlijks herhalende melding (`CALENDAR`-trigger, max. 64 op iOS) i.p.v. 45/60 dagen vooruit plannen (zie screening #7). | hoog | middel |
| 11 | **Persoonlijkere felicitatie.** Naam in het bericht, keuze uit een paar teksten, naast WhatsApp ook "Bellen" (met nummer uit Contacten). | middel | klein |
| 12 | **Klein:** potlood-/prullenbakknoppen zonder schermlezerlabel; `nowDate` wordt elke render opnieuw gemaakt waardoor `useMemo` in de lijst niets doet; tests voor datum- en CSV-logica (zou bugs 2 en 4 hebben gevangen). | laag–middel | klein |

## Voorgestelde volgorde

| Versie | Inhoud |
|---|---|
| 1.2.17 | Bugs 1–6 (deze release) |
| 1.3.0 | Nieuwe opzet uit ANALYSE-UI + onboarding (9) |
| 1.4.0 "Pro 2.0" | 7, 8 en 10, plus nieuwe schermafbeeldingen in de stores (wekelijkse samenvatting in de paywall/storetekst als sterk punt noemen) |
