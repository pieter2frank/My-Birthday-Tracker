# Pro-versie en in-app aankopen (RevenueCat)

## Pro 2.0 (sinds 1.4.0)

Pro is een **eenmalige aankoop (lifetime)**, bevestigd door de eigenaar in december 2026.
Product in App Store Connect / Play Console moet dus *Non-Consumable* / eenmalig product zijn.

| Gratis | Pro |
|---|---|
| Tot `FREE_LIMIT` (20) personen | Onbeperkt |
| Melding op de dag, weekoverzicht | + herinnering 1/3/7/14 dagen vooraf |
| CSV-export/-import, back-upherinnering | + automatische back-up, importeren uit Contacten |
| Felicitatiescherm met standaardtekst, WhatsApp, delen | + teksten kiezen, eigen teksten, sms, bellen |
| Confetti | |

- Alle Pro-knoppen openen eerst het eigen **Pro-scherm** (`src/ProInfo.tsx`, overlay-View) en
  pas daar de RevenueCat-paywall (`openPaywall`).
- **Te doen in het RevenueCat-dashboard**: de paywall-tekst noemt nog alleen "onbeperkt
  personen". Pas de paywall (Paywalls-editor) aan met het pakket hierboven en "eenmalige
  aankoop". Dat kan niet vanuit de code.
- Pro-status in code: `isPro` (RevenueCat, `pro_cache.v1` alleen als offline-cache).
  Herinneringen vooraf worden zonder Pro genegeerd bij het inplannen (`daysBeforeOf`), de
  instelling blijft bewaard: wie Pro herstelt krijgt ze direct terug.

## Hoe het werkt

- Gratis: maximaal `FREE_LIMIT` = 20 personen/gebeurtenissen (`app/constants.ts`).
- Pro: onbeperkt. Pro is actief als RevenueCat de **entitlement `pro`** actief meldt.
- De app gebruikt **anonieme RevenueCat-gebruikers** (geen login). Elke installatie krijgt een
  ID zoals `$RCAnonymousID:abc123…`. Dat ID staat nu in het Info-scherm als **Klant-ID**
  (selecteerbaar, voor support).
- De aankoop zelf hangt aan het **Apple ID / Google-account** van de gebruiker. Na een nieuwe
  telefoon of herinstallatie moet de gebruiker op **Aankopen herstellen** tikken; RevenueCat
  koppelt de aankoop dan aan het nieuwe anonieme ID.
- Publieke SDK-keys (mogen in de code staan):
  - iOS: `appl_uWziFqKOiDZkDhYjoleAvinYjkl`
  - Android: `goog_QxJqDyJvGIlTJAfIfrCxYMwAyjd`

### Flow in de code (`app/index.tsx`)

1. Bij start: `isPro` begint met de lokaal bewaarde laatste status (`pro_cache.v1`), zodat een
   betalende gebruiker offline Pro houdt.
2. `Purchases.configure()` → listener op klantinfo → `getCustomerInfo()` → `getAppUserID()` →
   `getOfferings()`; elke stap apart afgevangen. Elke klantinfo van RevenueCat overschrijft de cache.
3. "Koop Pro" → `RevenueCatUI.presentPaywallIfNeeded({ requiredEntitlementIdentifier: 'pro' })`.
   Op iOS worden eerst de eigen modals gesloten (native paywall kan niet boven een RN-modal).
4. Info-scherm: status (Pro actief / Gratis versie), Klant-ID, knop **Aankopen herstellen**
   (`Purchases.restorePurchases()`), verplicht volgens Apple richtlijn 3.1.1.

## Wat er mis was (opgelost in 1.2.3)

| Probleem | Gevolg |
|---|---|
| `getOfferings()` stond vóór `getCustomerInfo()` in één try/catch | Als de producten niet geladen konden worden (netwerk, App Store-config, StoreKit-hapering) werd de Pro-status nooit opgehaald → betaler zag de gratis versie |
| Geen "Aankopen herstellen"-knop buiten de paywall; Pro-gebruikers zien de paywall niet eens | Na nieuwe iPhone / herinstallatie geen manier om Pro terug te krijgen. Apple kan de app hierop ook afkeuren |
| Pro-status alleen in geheugen | Offline of bij een trage start: tijdelijk geen Pro |
| Listener riep `rescheduleAllNotifications` aan met de lege begin-lijst | **Alle ingeplande meldingen werden gewist** zodra RevenueCat een update stuurde |
| Paywall vanuit het Info-venster (RN Modal) | Op iOS verscheen de paywall soms niet |
| `requiredEntitlementIdentifier` bij `presentPaywall` | Werd genegeerd (bestaat alleen bij `presentPaywallIfNeeded`) |
| Testfunctie `switchToFreeForTesting` (logIn met test-ID) | Ongebruikt, maar gevaarlijk; verwijderd |

## Herstelpad voor de betalende gebruiker die geen Pro meer heeft

**Direct (zonder app-update):**

1. Vraag de gebruiker om de aankoopbon van Apple (e-mail "Je kwitantie van Apple", met
   **Order-ID** zoals `MXXXXXXXX`) of een schermafbeelding uit *Instellingen → [naam] →
   Media en aankopen → Aankoopgeschiedenis*.
2. RevenueCat-dashboard → **Customers** → zoek op de transactie-/order-ID.
   - Gevonden en de entitlement `pro` is actief → het ligt aan de app (zie bovenstaande bugs);
     de update lost het op. Laat de gebruiker na de update op *Aankopen herstellen* tikken.
   - Gevonden maar verlopen/terugbetaald → geen bug; leg uit (abonnement?) of geef coulance.
   - Niet gevonden → controleer of de aankoop echt van deze app is (bundle `app.mybirthdaytracker`).
3. Snelle coulance-oplossing: bij de klant in RevenueCat **Grant promotional entitlement** →
   `pro` → *Lifetime*. Werkt direct op het RevenueCat-ID van die klant.

**Na de update (1.2.3):**

1. Gebruiker installeert de update, opent **Info** en tikt **Aankopen herstellen** (ingelogd met
   hetzelfde Apple ID als bij de aankoop).
2. Werkt het niet: laat de gebruiker de **Klant-ID** uit het Info-scherm sturen. Zoek die op in
   RevenueCat → Customers en geef zo nodig een promotional entitlement `pro` (Lifetime).

## Controlelijst RevenueCat / App Store Connect / Play Console

- [ ] App Store Connect → *Agreements, Tax, and Banking*: **Paid Apps Agreement actief**.
- [ ] App Store Connect → product (in-app aankoop) staat op *Approved* / *Ready to Submit*.
      Productsoort noteren: **Non-Consumable** (eenmalig, levenslang) of **Auto-Renewable
      Subscription**. Voor een eenmalige Pro is Non-Consumable de juiste keuze.
- [ ] RevenueCat → Project → iOS-app: bundle ID `app.mybirthdaytracker`,
      **In-App Purchase Key (.p8)** geüpload, App Store Server Notifications-URL van RevenueCat
      ingevuld in App Store Connect.
- [ ] RevenueCat → Entitlements: `pro` gekoppeld aan **zowel** het iOS-product als het
      Android-product.
- [ ] RevenueCat → Offerings: een *current* offering met een package voor beide stores; paywall
      gekoppeld aan die offering en met de "Restore"-link zichtbaar.
- [ ] RevenueCat → Project settings → *Restore behavior*: **Transfer to new App User ID**
      (standaard; nodig voor anonieme gebruikers).
- [ ] Play Console → product actief, service-account gekoppeld in RevenueCat.

## Testen van aankopen

- iOS: TestFlight-builds gebruiken automatisch de **sandbox**; maak een sandbox-tester in
  App Store Connect → Users and Access → Sandbox.
- Android: voeg testers toe als *License testers* in Play Console; installeer via de interne track.
- Test altijd: kopen → app verwijderen → opnieuw installeren → *Aankopen herstellen* → Pro terug.
