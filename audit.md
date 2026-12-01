# NNFC Waterwerk – Technische Audit & Actieplan

**Datum:** 1 december 2026  
**Repository:** NNFC Waterwerk (Beheer, Wedstrijdtafel, Banen, Klokker, Startscherm)  
**Status:** In voorbereiding op consolidatie en release

---

## 1. Doel en scope van deze audit
Dit document geeft een feitelijk overzicht van de huidige technische stand van de applicatie na de recente aanpassingen, legt de resterende afwijkingen en risico's vast, en definieert concrete werkpakketten voor verdere uitwerking, testen en releasebeheer.

---

## 2. Huidige technische stand

### 2.1 Uitgevoerde wijzigingen
- **Rekenmodule-koppeling in schermen:** `wedstrijdtafel.html`, `banen.html` en `klokker.html` zijn omgezet van `nnfc-rekenen-v2.js` naar `nnfc-rekenen.js`.
- **Brevetweergave & uitslagen in Wedstrijdtafel:** Onbekende of verouderde brevetnamen worden gemeld met behoud van de originele waarde; `brevetUitslag` uit `tafel[id]` wordt meegenomen.
- **Tijdinvoer en lokale registraties:** `banen.html` en `klokker.html` gebruiken `parseTijdNaarCs`, `formatCs` en registratiehelpers van `NNFCRekenen` (waar aanwezig) en geven `?jaar=` door in navigatielinks.
- **Beheer (`beheer.html`):** De navigatie naar delen 3, 4 en 5 in `render()` is hersteld (`actiefDeel === 3/4/5`), zodat baanindeling & bijlagen, deelnemerslijst en back-up/vergrendeling weer bereikbaar zijn.

### 2.2 Nog niet geverifieerd of niet aangesloten
- **Inhoudelijke werking van `nnfc-rekenen.js`:** Nog niet volledig geverifieerd op de eerder gesignaleerde reken- en parserpunten (zie sectie 3.1).
- **Jaar-navigatie en Firebase-paden:** `nnfc-jaar-nav.js`, eventuele gedeelde Firebase-datalagen en de gehanteerde paden voor actief jaar en jaarvergrendeling zijn nog niet eenduidig op één model vastgelegd.
- **Testdata & versiebeheer:** Consolidatie naar één canonieke rekenmodule, één testset en opschoning van dubbele/verouderde bestanden en testdata is nog open.

---

## 3. Bevindingen & aandachtspunten

### 3.1 Rekenmodule & testsuites
1. **Spetter en Junior Spetter (KCM-weging):** Moet KCM-punten meewegen in plaats van uitsluitend te selecteren op de snelste tijd.
2. **De Neptunus (reu en teef):** Moet voorstellen/kandidaten voor zowel reu als teef opleveren in plaats van één kandidaat.
3. **Tijdparser (`parseTijdNaarCs`):** Moet invoer zoals `83` (onderscheid seconden vs. honderdsten) en waarden boven 10 minuten eenduidig en realistisch afhandelen.
4. **Behoud van bestaande functionaliteit:** Klasse-afhankelijke brevetopvolging (`volgendBrevetNa(huidig, klasse)`), detectie/normalisatie van verouderde brevetnamen (`isVerouderdBrevet`) en uitzonderingen zoals Ceasar zonder weigering moeten behouden blijven.
5. **Eén module & één testset:** Meerdere rekenmodules en testbestanden naast elkaar vergroten het risico op scheefgroei. Consolideer naar één module en één testset, inclusief randgevallen (gelijke tijd op startnummer, buiten mededinging, veteraan met weigering).

### 3.2 Actief jaar & jaarvergrendeling (Firebase)
- **Mogelijke pad- en contractconflicten:** Er worden verschillende paden/structuren genoemd (`wedstrijd/slot_<jaar>`, `wedstrijd/vergrendelde_jaren/<jaar>` en `wedstrijd/actief_jaar`) en helperfuncties in `nnfc-jaar-nav.js`.
- **Risico op foutief jaar:** Zonder consistente `?jaar=`-doorgifte of eenduidige fallback kan een scherm (zoals de klokker) terugvallen op een verkeerd of vergrendeld jaar (zoals `2026`).
- **Beheer als bron voor actief jaar:** Het wijzigen van het actieve jaar hoort gecontroleerd vanuit Beheer te verlopen en eenduidig door de overige schermen te worden gevolgd.

### 3.3 Testdata & repository-hygiëne
- **Testdataset:** Gebruik `testdata_2027_nnfc.json` met de zes officiële districten (`Betuwe`, `Bollenstreek`, `Den Haag`, `Limburg`, `Noord`, `Rotterdam`), in plaats van datasets met verouderde districtnamen.
- **Stamboomloze honden:** De zes stamboomloze honden (nrs. 70 t/m 75) horen op `"Brevet A"` te staan als opvolgend brevet, tenzij bewust anders gedefinieerd.
- **Slotstatus bij testen:** Zorg dat het testjaar open staat (`vergrendeld: false`).
- **Bestandsbeheer:** Houd één bestand per module aan en werk met Git-tags per stabiele, geteste stand.

---

## 4. Concrete werkpakketten voor uitvoering

- [ ] **WP1 – Rekenmodule & tests consolideren:** Breng alle gewenste rekenregels (Spetter/Junior Spetter met KCM, Neptunus reu & teef, tijdparser, `isVerouderdBrevet`, `volgendBrevetNa`) samen in één rekenmodule en draai één volledige testset inclusief randgevallen groen.
- [ ] **WP2 – Jaar- en slotmodel harmoniseren:** Leg één eenduidig model vast voor `actief_jaar` en jaarvergrendeling in Firebase en `nnfc-jaar-nav.js`, en controleer `?jaar=`-doorgifte over alle schermen (inclusief `klokker.html`).
- [ ] **WP3 – Testdata & schermen verifiëren:** Valideer `testdata_2027_nnfc.json` (districten, stamboomlozen 70–75, open slot) en test de volledige flow in de browser (Beheer, Banen/Klokker, Wedstrijdtafel, Startscherm).
- [ ] **WP4 – Opschonen & release taggen:** Verwijder verouderde/dubbele bestanden en testdata die niet meer worden gebruikt, en zet een Git-tag op de geverifieerde werkende stand.
