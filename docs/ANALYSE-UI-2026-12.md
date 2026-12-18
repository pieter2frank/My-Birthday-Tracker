# Analyse verbeterpunten app – december 2026 (na 1.2.15)

> **Status:** hoofdstuk 1, 2, 3 (behalve Contacten), 4 (behalve "X dagen vooraf") en 5 (behalve
> Dynamic Type-test) zijn gebouwd in **1.3.0**. Contacten, widget en beoordeling vragen staan voor 1.4.0.

Aanvulling op [SCREENING-2026-12.md](./SCREENING-2026-12.md) (techniek). Dit document gaat over
wat de gebruiker ziet en voelt. Per punt: wat er nu is, waarom het beter kan, en het voorstel.

## 1. De balk onderaan (hoogste prioriteit)

**Nu:** vier even grote, omrande knoppen met alleen een icoon: *persoon toevoegen* (groen),
*download*, *upload*, *instellingen*. Daaronder, voor gratis gebruikers, een tekstlink over de limiet.

**Wat er niet goed aan is**

- **Geen labels.** Een pijltje omlaag/omhoog zegt de gebruiker niets; "download" betekent hier
  bovendien *exporteren* (je haalt niets binnen) – dat is precies omgekeerd aan wat mensen verwachten.
- **Alles even zwaar.** Toevoegen (dagelijks gebruik) staat even groot naast export/import
  (een paar keer per jaar). Professionele apps tonen één duidelijke hoofdactie.
- **Knoppen-in-kaders** ogen als een formulier, niet als navigatie. iOS en Android hebben elk
  een herkenbaar patroon (tabbalk / floating action button) dat gebruikers blind bedienen.
- **Veilige zone:** de balk heeft een vaste `paddingBottom: 14`. Op iPhones met een
  home-indicator (alle iPhones sinds X) zit de balk daardoor tegen of onder de streep.
- **Toegankelijkheid:** de icoonknoppen hebben geen `accessibilityLabel`; VoiceOver/TalkBack
  leest alleen "knop".
- De limiet-tekst ("Deze versie heeft een limiet…") staat permanent in beeld, ook als iemand
  pas 2 personen heeft. Dat voelt opdringerig.

**Voorstel (aanbevolen): "schone" opzet zonder balk**

```
┌──────────────────────────────────┐
│ 🎂 My Birthday Tracker        ⚙︎ │  ← instellingen als icoon rechtsboven
│ [ Zoeken…                     ]  │
│ (Alle)(Verjaardag)(Jubileum)…    │
│                                  │
│ Vandaag                          │
│ ┃ Anna · wordt 40 · 16 dec   💬  │
│ Deze week …                      │
│                                  │
│                          ╭─────╮ │
│                          │  +  │ │  ← zwevende knop (FAB), altijd bereikbaar met duim
└──────────────────────────╰─────╯─┘
```

- **Toevoegen** wordt een ronde zwevende knop rechtsonder (groen, met schaduw), met de
  veilige-zone-marge eronder.
- **Instellingen** gaat naar een tandwiel rechtsboven in de kop.
- **Export / Import** verhuizen naar Instellingen in een blok **Back-up**:
  "Exporteren naar bestand (CSV)" en "Importeren uit bestand", met een uitleg in één zin.
- **Pro-promotie** wordt een subtiele kaart *in de lijst* die pas verschijnt vanaf ~15 personen
  ("Nog 5 plaatsen in de gratis versie – Ontgrendel Pro"), en in Instellingen een vaste regel
  "My Birthday Tracker Pro".
- Alles met `useSafeAreaInsets()` (react-native-safe-area-context, al geïnstalleerd).

**Alternatief: echte tabbalk met labels**

`Overzicht · Toevoegen (+, groter in het midden) · Back-up · Instellingen`, platte stijl
(geen kaders), icoon + kort label, actieve tab in groen. Herkenbaar, maar voor een app met in
feite één scherm voegt een tabbalk weinig toe; daarom de voorkeur voor de schone opzet.

## 2. Lijst en personen

- **Vegen om te verwijderen/bewerken** (`react-native-gesture-handler` `Swipeable`, al
  geïnstalleerd) in plaats van drie icoontjes per rij; de rij wordt rustiger.
- **Avatar met initialen** in een gekleurd rondje vóór de naam; maakt de lijst scanbaar.
- **"Over X dagen"** naast de datum ("morgen", "over 3 dagen") – dat is de informatie die
  mensen eigenlijk zoeken.
- **Kopjes "Vandaag / Deze week"** alleen tonen als er iets is; lege meldingen wegen nu zwaar.
- De teller "Iedereen (van de 34 gebeurtenissen in de app)" vereenvoudigen tot "Iedereen (34)".

## 3. Toevoegen / bewerken

- Opslaan-knop uitgrijzen zolang de naam leeg is (nu gebeurt er stil niets).
- **"Jaar onbekend"**-optie: veel mensen weten wel de dag, niet het geboortejaar. Dan geen
  leeftijd tonen.
- **Importeren uit Contacten** (expo-contacts): verjaardagen die al in de telefoon staan in
  één keer overnemen. Grote tijdwinst voor nieuwe gebruikers – en een goed Pro-argument.

## 4. Meldingen

- Bij de eerste start uitleggen *waarom* meldingen nodig zijn vóór het systeemvenster
  verschijnt (hogere acceptatie).
- Melding X dagen van tevoren (bv. 1 of 7 dagen) als instelling – nu alleen op de dag zelf
  en het weekoverzicht.
- iOS-meldingen lopen nu maar 30 dagen vooruit (zie screening #7).

## 5. Uitstraling en consistentie

- Eén knopstijl voor primaire acties (gevuld groen) en één voor secundaire (tekstknop), in
  plaats van overal omrande knoppen met `flex: 1` (oorzaak van de onzichtbare herstelknop).
- Info-scherm en Instellingen samenvoegen tot één Instellingen-scherm met secties
  (*Meldingen · Weergave · Back-up · Pro · Over*), als echte pagina in plaats van een pop-up.
- Haptische feedback (expo-haptics staat al in de dependencies) bij opslaan en verwijderen.
- Grotere tekst (Dynamic Type) testen; vaste hoogtes vermijden.

## 6. Stores en groei

- Vraag om een beoordeling (expo-store-review) na bv. de 5e keer dat iemand een felicitatie deelt.
- Widget "Volgende verjaardag" voor het beginscherm (iOS/Android) – opvallend en gewaardeerd.
- Schermafbeeldingen in de stores vernieuwen na de nieuwe opzet.

## Voorgestelde volgorde

| Stap | Inhoud | Omvang |
|---|---|---|
| 1.3.0 | Nieuwe opzet zonder balk (FAB + tandwiel + Back-up in Instellingen), veilige zone, toegankelijkheidslabels, Pro-kaart | middel |
| 1.3.x | Vegen in lijst, avatars, "over X dagen", opslaan uitgrijzen | klein |
| 1.4.0 | Instellingen als pagina met secties, melding X dagen vooraf | middel |
| 1.5.0 | Importeren uit Contacten, "jaar onbekend" | middel |
| apart | Expo SDK-upgrade (screening #6) | groot |
