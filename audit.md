# Audit & Statusoverzicht – NNFC Waterwerk App (trails-NNFC)

**Status:** Bijgewerkt tot en met release/tag `v2027-stap4`  
**Actieve branch:** `main`  

---

## 1. Wat er is gebouwd en opgeleverd (Gereed)

### A. Jaarvergrendeling & Toegangsbeheer (Optie 2)
* **Exclusief schrijfrecht voor Beheer / Admin (`beheer.html`):** Alleen vanuit `beheer.html` kan een wedstrijdjaar worden vergrendeld of ontkoppeld (met dubbele bevestiging en optionele toelichting).
* **Primaire opslaglocatie:** Vergrendelstatussen worden geschreven naar `wedstrijd/vergrendelde_jaren/<jaar>` en elke actie wordt vastgelegd in `wedstrijd/logboek`.
* **Terugval-ondersteuning in alle schermen:** `beheer.html`, `index.html`, `wedstrijdtafel.html`, `banen.html` en `klokker.html` lezen eerst `wedstrijd/vergrendelde_jaren/<jaar>` uit en vallen alleen terug op het verouderde `wedstrijd/slot_<jaar>` als er voor dat jaar nog geen boolean aanwezig is.
* **Alleen-lezen beveiliging:** Zodra een jaar vergrendeld is, worden invoervelden en actieknoppen op de wedstrijdschermen geblokkeerd.

### B. Rekenmodule & Brevetafhandeling (`nnfc-rekenen.js` & `wedstrijdtafel.html`)
* **Centrale rekenlogica:** Eenduidige berekening voor tijdnotatie (`parseTijdNaarCs`, `formatCs`), weigeringen/DNF (`60000` cs), puntenstaffel (`250, 245, 240, ...`), gelijke eindtijden (laagste startnummer wint), en bekervoorstellen (`Neptunus`, `Ceasar`, `Junior Spetter`, `Spetter`, `Oldest Colony`, `Special`, `Jongste honden`).
* **Veilige brevetvalidatie:** Verouderde of onbekende brevetnamen (zoals *Trialsbrevet* of *Brevet F*) geven `null` terug bij `normaliseerBrevet`. In `wedstrijdtafel.html` blijft de oorspronkelijke waarde behouden en wordt een zichtbare waarschuwing getoond in plaats van een stille omzetting.
* **Klokker-synchronisatie:** Klokkerregistraties (inclusief `BREVET`-uitslagen) worden gecombineerd met de wedstrijdtafel zonder bestaande tijden te overschrijven.
* **Stamboomloos-correctie:** Voorbereidende hersteldata voor 2027 bijgewerkt zodat Stamboomloos-deelnemers zonder voorgaand brevet op `Brevet A` staan.

### C. Banen, Klokkers & Sorteerlogica (`banen.html` & `klokker.html`)
* **Consistente sortering op aanwezigheid:** In zowel het totaaloverzicht van alle 5 banen als de losse baanlijsten (Banen 1 t/m 5) staan deelnemers met status **Aanwezig** altijd bovenaan (oplopend op startnummer) en deelnemers met status **Niet gemeld** altijd onderaan (eveneens oplopend op startnummer).
* **Klokker-koppeling per baan:** Jaar- en baanspecifieke 4-cijferige pincode, kopieerknoppen en directe WhatsApp-deellink voor de klokkers langs de waterkant.

### D. Testsuite & Versiebeheer
* **Geautomatiseerde en browser-tests (`test-rekenen.js` & `browser-test.html`):** 23 unit- en randgevaltests die zowel via Node.js als direct in de browser gedraaid kunnen worden om de rekenregels en bekerlogica te verifiëren.
* **GitHub Release & Tag:** Vastgelegd als release/tag `v2027-stap4` op `main`.

---

## 2. Openstaande punten & To-Do (Roadmap)

### Prioriteit 1: Gebruiksvriendelijkheid & Import voor vrijwilligers (`beheer.html`)
* [ ] **Laagdrempelige taal in Deel 1 (Importeren):** Technische termen zoals *CSV-tekst* en *CSV-regels* herschrijven naar gewone taal (bijv. *"Deelnemersbestand inlezen (Excel / CSV)"* en *"Snel plakken vanuit Excel (1 of enkele regels)"*).
* [ ] **Kant-en-klaar Excel/CSV-sjabloon:** Een downloadknop toevoegen voor een leeg voorbeeldbestand met de juiste kolomkoppen zodat vrijwilligers zonder technische kennis een deelnemerslijst kunnen aanleveren.
* [ ] **Import-voorvertoning & foutcontrole:** Vóór het definitief opslaan een overzicht tonen van het aantal herkende honden en eventuele waarschuwingen (bijv. ontbrekend startnummer of afwijkende brevetnaam).

### Prioriteit 2: Inschrijfformulier-verwerking (Lessen uit 2026-analyse)
* [ ] **Meerdere honden per eigenaar/geleider:** Bij het importeren en bij de baanindeling rekening houden met geleiders die met meerdere honden inschrijven (waarschuwing als dezelfde eigenaar/lidnummer tegelijk op twee verschillende banen ingedeeld dreigt te worden).
* [ ] **Regio- en districtnormalisatie uitbreiden:** Zorgen dat varianten uit het inschrijfformulier zoals `"Baywatch -Limburg"`, `"Baywatch"` en `"Lim"` allemaal automatisch worden herkend als district **Limburg** (en vergelijkbare schrijfwijzen voor *Betuwe*, *Bollenstreek*, *Den Haag*, *Noord* en *Rotterdam*).
* [ ] **Formulierkolommen mappen:** Ondersteuning inbouwen voor de exacte veldnamen uit het inschrijfmailtje (*Volledige naam van de hond*, *Roepnaam hond*, *Heeft nu Brevet*, *Stamboomnummer (NHSB, overig of geen)*, *Traint in Regio / Disctrict*) en overbodige velden (zoals *Kleur* of e-mailadres) netjes negeren.

### Prioriteit 3: Testen & Livegang
* [ ] **Browser-test draaien:** `browser-test.html` openen vanaf GitHub Pages (of lokaal) en verifiëren dat alle 23 tests groen zijn (`23 geslaagd, 0 mislukt`).
* [ ] **2027-proefdraai met schone testdata:** Een volledige wedstrijddag (aanmelden, klokken op baan 1–5, brevetten, finale, bekers en jaarvergrendeling) doorlopen met een schone 2027-lijst en daarna de testdata weer opschonen.
* [ ] **Eigen domein koppelen (optioneel in de toekomst):** Zodra een eigen domeinnaam (bijv. `www.nnfc-trails.nl`) wordt geregistreerd, de DNS-records koppelen aan GitHub Pages (geen codewijzigingen nodig omdat alle interne links relatief zijn).
