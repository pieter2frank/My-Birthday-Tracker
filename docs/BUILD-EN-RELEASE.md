# Ontwikkelen, builden en releasen

Alle commando's zijn voor **Windows** (PowerShell, tenzij "cmd" staat) en draai je in de
projectmap. Benodigd: Node 22 (≥ 22.13) of 24 (≥ 24.3) LTS – Node 20 werkt niet meer met Expo SDK 58, `npm i -g eas-cli` (≥ 16.17.4) en `eas login`.

### Node-versie (sinds 1.2.18)

Expo SDK 58 / React Native 0.88 werken **niet** met Node 20 (`npm install` geeft dan
`EBADENGINE`-waarschuwingen en builds kunnen mislukken). Controleer en installeer zo nodig:

```powershell
node -v                                   # moet v22.13+ of v24.3+ zijn
winget install OpenJS.NodeJS.LTS          # installeert de huidige LTS (Node 24)
```

Sluit daarna PowerShell en open hem opnieuw, controleer `node -v`, en doe een schone
installatie (hieronder). De EAS-buildservers gebruiken Node 22.20.0 (`"node"` in `eas.json`);
`.nvmrc` en `engines` in `package.json` leggen hetzelfde vast.

### Tests en controles (sinds 1.3.0)

```powershell
npx tsc --noEmit   # typecontrole
npm run lint       # 0 errors (warnings mogen)
npm test           # Jest: datums, CSV, meldingen
```

## 1. Cache wissen / schone installatie

PowerShell:

```powershell
Remove-Item -Recurse -Force .expo, node_modules -ErrorAction SilentlyContinue
npm ci
```

`npm ci` installeert exact wat in `package-lock.json` staat (aanrader). Alleen als de lockfile
zelf kapot is, verwijder je hem en draai je `npm install` (dat maakt een nieuwe lockfile – commit
die dan):

```powershell
Remove-Item -Force package-lock.json
npm install
```

cmd-variant: `rmdir /s /q node_modules` en `del /f package-lock.json`.
Alles in één keer (incl. Metro-cache en npm-cache): dubbelklik `cleaninstall.bat`.

> `.expo-shared` bestaat sinds SDK 48 niet meer; die hoef je niet te wissen.

## 2. Lokaal starten

```powershell
npx expo start -c            # -c = Metro-cache leeg
npx expo start -c --tunnel   # als je telefoon niet in hetzelfde netwerk zit / QR niet werkt
```

De app gebruikt native modules (RevenueCat). In **Expo Go** werken die niet volledig;
gebruik een development build:

```powershell
eas build -p android --profile development   # eenmalig, installeer de APK
eas build -p ios --profile development       # eenmalig; iPhone moet geregistreerd zijn (eas device:create)
npx expo start --dev-client
```

Controle op verouderde/conflicterende packages: `npx expo install --check` en `npx expo-doctor`.

## 3. Build-profielen (`eas.json`)

| Profiel | Android | iOS | Gebruik |
|---|---|---|---|
| `development` | APK (dev client) | dev client, intern | Debuggen met native modules |
| `preview` | **AAB** | store-build | Android: interne testtrack in Play. iOS: TestFlight |
| `preview-apk` | **APK** | intern (ad hoc) | APK direct op een toestel zetten / delen |
| `production` | AAB | store-build | Release in Play Store en App Store |
| `internal` | = `preview-apk` | | oude naam, blijft werken |
| `play-internal` | = `preview` | | oude naam, blijft werken |

Submit-profielen: `preview` → Play-track **internal**; `production` → Play-track **production**.
Voor iOS gaat elke `eas submit` naar **TestFlight**; publiceren doe je in App Store Connect.

### "App niet geïnstalleerd" bij een APK (preview-apk)

Staat de app al op je telefoon via de **Play Store**, dan weigert Android een APK uit EAS:
de Play-versie is ondertekend met de sleutel van Google (Play App Signing), de APK met de
uploadsleutel van EAS. Android ziet dat als een andere maker. Het ligt dus niet aan de code
(minSdk 24 / targetSdk 36 is prima voor elke recente Pixel).

Twee manieren om toch te testen:

1. **Aanrader, gegevens blijven bewaard:** bouw met `--profile preview` (AAB) en zet hem met
   `eas submit -p android --profile preview` op de interne testtrack. Installeer de update via
   de Play Store (testers-link). Dan is de handtekening gelijk en wordt de app gewoon bijgewerkt.
2. **Snel, maar gegevens weg:** maak eerst een back-up (*Export*), verwijder de Play-versie,
   installeer de APK en importeer de back-up. Later weer naar de Play-versie = opnieuw
   verwijderen.

## 4. Versienummers ophogen (bij ELKE store-upload)

`eas.json` gebruikt `"appVersionSource": "local"`: de nummers in **`app.json`** zijn leidend.
Afspraak: buildnummer = major × 1000 + minor × 100 + patch. Tot en met 1.2.x komt dat neer op
"versie zonder punten" (1.2.18 → 1218); vanaf 1.3.0 **niet** meer, want `130` is lager dan de al
geüploade `1218` en dan weigeren de stores de build.

| Versie | `ios.buildNumber` | `android.versionCode` |
|---|---|---|
| 1.2.18 | `"1218"` | `1218` |
| 1.3.0 | `"1300"` | `1300` |
| 1.3.1 | `"1301"` | `1301` |
| 1.4.0 | `"1400"` | `1400` |

Velden in `app.json`: `expo.version` (zichtbare versie), `expo.ios.buildNumber` (tekst!) en
`expo.android.versionCode` (getal).

Zet ook `version` in `package.json` gelijk (alleen administratief).
Moet je dezelfde versie opnieuw uploaden (bv. na een afgekeurde build)? Verhoog dan alleen
`buildNumber`/`versionCode` (bv. 1231). De stores weigeren een build met een nummer dat al
eens geüpload is – controleer bij twijfel het laatste nummer in Play Console (*App bundle
explorer*) en App Store Connect (*TestFlight*).

## 5. Android release

Testen via de interne testtrack:

```powershell
eas build -p android --profile preview
eas submit -p android --profile preview --latest
```

Losse APK om te sideloaden (niet voor de Play Store):

```powershell
eas build -p android --profile preview-apk
```

Productie:

```powershell
eas build -p android --profile production
eas submit -p android --profile production --latest
```

Daarna in Play Console → *Productie* de release controleren, release-notes invullen en uitrollen
(eventueel gefaseerd). Een bestaande interne release kun je ook *promoveren* naar productie in
plaats van opnieuw te bouwen.

## 6. iOS release

Eenmalig: Apple Developer-account gekoppeld (`eas build` vraagt ernaar), app bestaat in
App Store Connect met bundle ID `app.mybirthdaytracker`.

```powershell
eas build -p ios --profile production
eas submit -p ios --latest
```

- `eas.json` bevat `ascAppId` 6755053601 en EAS heeft een App Store Connect API-key; insturen
  gaat daardoor zonder Apple-login. Certificaat en profiel zijn geldig tot 16-12-2027.
- Na ±10–30 min staat de build in App Store Connect → **TestFlight**. Exportcompliance wordt
  automatisch beantwoord (`ITSAppUsesNonExemptEncryption: false` in `app.json`).
- Test via TestFlight op je iPhone (interne testers: direct, zonder review).
- App Store Connect → *App Store* → **+ Version** (`1.2.3`) → "Wat is er nieuw" invullen →
  build kiezen → **Submit for Review**.
- Vereiste vanaf april 2027: builds met Xcode 27 / iOS 27 SDK. Sinds 1.2.18 (Expo SDK 58) staat
  in `eas.json` bij elk profiel `"ios": { "image": "sdk-58" }` = Xcode 27.1. Controleer in het
  buildlog (*Spin up build environment*) dat er Xcode 27 staat. Apps met Xcode 27 moeten de
  *scene life cycle* gebruiken; Expo SDK 58 regelt dat zelf (`SceneDelegate` bij prebuild).
- Minimale iOS-versie is sinds 1.2.18 **iOS 16.4** (was 15.1). Oudere iPhones (iOS 15) krijgen
  de update niet en houden 1.2.17.
- **"Compatible versions of some pods could not be resolved"** bij *Install pods*: meestal een
  native pakket dat een pod-versie vraagt die niet (meer) op CocoaPods staat. CocoaPods trunk is
  sinds december 2026 alleen-lezen; nieuwe SDK's verschijnen vaak alleen nog via Swift Package
  Manager. Daarom staat RevenueCat vast op **11.1.1** (pod `PurchasesHybridCommon` 20.16.0);
  versie 12 is SPM-only. Upgrade RevenueCat pas als Expo SPM standaard ondersteunt. Lukt een
  build daarna nog niet: opnieuw met `eas build -p ios --profile preview --clear-cache`.

## 7. Release-checklist

- [ ] Versie + buildNumber + versionCode opgehoogd in `app.json`
- [ ] `npx tsc --noEmit` zonder fouten
- [ ] Getest op een echt iOS- én Android-toestel (preview/TestFlight), in licht én donker thema
- [ ] Datumkiezer, tijdkiezers, meldingen, CSV-export/import, Pro kopen en herstellen getest
- [ ] Android: build → submit `preview` → testen → `production`
- [ ] iOS: build → submit → TestFlight testen → versie indienen voor review
- [ ] Release-notes (NL/EN) ingevuld in beide stores
- [ ] `docs/CHANGELOG.md` bijgewerkt en alles gecommit/gepusht

## 8. Updates zonder store (optioneel, nu niet ingericht)

Met EAS Update kun je JS-wijzigingen zonder nieuwe store-build uitrollen. Daarvoor zijn
`expo-updates` en een `runtimeVersion` nodig (`{"policy": "appVersion"}`). Nu niet ingericht;
elke wijziging gaat via een store-build.
