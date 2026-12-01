# NNFC Waterwerk – Verwerking & Stappenplan Testdag 2027

**Bestandsnaam in GitHub:** `nnfc_2027_verwerking.md`  
**Principe:** Eén bestandsnaam per onderdeel zonder versiesuffixen; werkende standen worden vastgelegd met Git-tags.

---

## 1. Doel en Uitgangspunten

Dit document legt de geconsolideerde architectuur en werkvolgorde vast voor de **NNFC Waterwerk-applicatie (testdag 2027 en opvolgende jaren)**. Het doel is om versnippering tussen losse rekenmodules, testsets, Firebase-paden en jaarvergrendelingen weg te nemen en te werken vanuit één bron van waarheid.

* **Eén rekenmodule:** Alle reken-, parser- en bekerlogica is samengebracht in één centrale module (`nnfc-rekenen.js`), zonder losse versie-achtervoegsels in de hoofdstructuur.
* **Eén testset:** De volledige testdekking (23 unit- en randgevaltests) is samengevoegd in `test-rekenen.js` (voor Node.js) en `browser-test.html` (voor de browser).
* **Eén dataset voor 2027:** De 50 deelnemers (`2027_H_001` t/m `2027_H_050`) met uitsluitend de zes officiële districten vormen de schone nulmeting.
* **Eén jaar- en vergrendelingsmodel:** Voorkomen dat oude (`slot_<jaar>`) en nieuwe (`actief_jaar` + `vergrendelde_jaren/<jaar>`) Firebase-paden elkaar tegenspreken.

---

## 2. Geconsolideerde Reken- en Testlogica

De samengevoegde rekenmodule combineert de reglementaire beker- en puntentelling met strikte invoervalidatie en klasse-afhankelijke brevetstappen.

### 2.1 Belangrijkste regels en keuzes

| Onderdeel | Vastgelegde werking |
| :--- | :--- |
| **Brevetvolgorde** | `Geen` → `Jeugdbrevet` → `Brevet A` → `Brevet B` → `Brevet C` → `Brevet D` → `Brevet E` → `Seaman Brevet` |
| **Klasse-afhankelijk vervolg** | `volgendBrevetNa("Geen", "Jeugd")` geeft `"Jeugdbrevet"`. Voor alle overige klassen (waaronder `Open`, `Veteranen`, `Stamboomloos`, `Specials`) geeft `"Geen"` direct `"Brevet A"`. |
| **Verouderde / onbekende brevetten** | `isVerouderdBrevet` herkent `Trialsbrevet`, `Brevet F` en `F`. `normaliseerBrevet` geeft hierbij `null` terug (geen stille omzetting), zodat het scherm een waarschuwing kan tonen. |
| **Tijdparser (`parseTijdNaarCs`)** | Alleen cijfers onder `1000` zijn seconden (`83` = `8300` cs = `1:23,00`). Alleen cijfers van `1000` t/m `60000` zijn honderdsten (`8345` = `8345` cs = `1:23,45`). Boven `60000` (10:00,00) is ongeldig (`null`). `W`, `WEIGERING`, `WEIG` en `DNF` geven `60000` cs. |
| **Punten & rangschikking** | Alleen complete deelnemers (tijd A, B én C bekend) buiten `buitenMededinging` krijgen een rang en punten (`250`, `245`, `240`, ..., ondergrens `0` vanaf plek 52). `Open` wordt apart per geslacht gerangschikt. Gelijke totaaltijd wordt beslist op laagste startnummer. |
| **Klokkerregistraties & wachtrij** | Laatste registratie per oefening wint; `localStorage`-outbox (`nnfc_klokker_outbox_<jaar>_<baan>`) wordt meegelezen. Registraties met `oefening: "BREVET"` werken `brevetUitslag` bij (`Geslaagd` / `Niet geslaagd`) zonder de tijden te raken. |

### 2.2 Bekerlogica

* **Spetter & Junior Spetter:** Gebruiken de som van berekende klasse-punten plus KCM-bonus (`BOB` +75, `CAC` +70, `Res. CAC` +65, `U1` +55, `U2` +50, `U3` +45, `U4` +40, `U` +35, `ZG` +25, `G` +15, `M` +10, `S` +5). Bij gelijke punten wint de snelste totaaltijd (nog te bevestigen door de commissie).
* **Neptunus:** Levert twee finalisten op als `{ reu, teef }` (snelste geklasseerde Open reu en Open teef); de winnaar wordt in de finale bepaald.
* **Ceasar Beker:** Snelste geklasseerde Veteraan **zonder weigering** (`60000` cs op A, B of C sluit deelname uit).
* **Overige bekers:** `jongste_honden` (snelste Jeugd), `special_wissel` (snelste Specials), `oldest_colony` (brevet-houder op KCM-bonus en snelste tijd).

### 2.3 Aandachtspunten bij aansluiten van schermen

* **`null` bij `normaliseerBrevet`:** Schermen (zoals `wedstrijdtafel.html`) moeten bij een `null`-uitkomst de oorspronkelijke tekst met een waarschuwing behouden in plaats van `null` op te slaan.
* **Weergave `brevetUitslag`:** De module vult `tafel[id].brevetUitslag`, maar dit moet ook zichtbaar in de UI van de wedstrijdtafel getoond worden. Tevens staat het reglementspunt open of een weigering in A, B of C automatisch betekent dat een brevet niet behaald is.
* **Code-opruiming:** Dubbele `var`-declaraties (`normSec`, `secNum`) in `parseTijdNaarCs` opschonen en een expliciete test toevoegen voor `oldest_colony`.

---

## 3. Testdata 2027 en Database-inrichting

### 3.1 Schone nulmeting (50 deelnemers)

* **Bron:** Gebruik uitsluitend de dataset met de **50 deelnemers (`2027_H_001` t/m `2027_H_050`)** en de zes officiële districten: `Betuwe`, `Bollenstreek`, `Den Haag`, `Limburg`, `Noord` en `Rotterdam`.
* **Stamboomloze honden (startnr. `70` t/m `75`):** Controleer/zet `opvolgendBrevet` op `"Brevet A"` (in de oude testdata stond hier nog `"Jeugdbrevet"` door de oude bug in `volgendBrevetNa`).
* **Startnummers:** De testdata gebruikt voor `Open` `21`–`35`, `Veteranen` `60`–`67` en `Specials` `80`–`86`; `normaliseerDeelnemer` neemt bestaande positieve startnummers over.
* **Scenario late aanmelding (51e deelnemer):** Pas uitvoeren **nadat** de schone basis van 50 deelnemers is geladen en gecontroleerd, via *Beheer / Admin → Deel 2 (Nieuwe inschrijving)*.

### 3.2 Firebase Realtime Database Rules

Onder `wedstrijd` is lezen open (`.read: true`) en wordt schrijven per jaar beschermd via `vergrendelde_jaren/<jaar>`:

* `wedstrijd/actief_jaar` en `wedstrijd/logboek`: schrijfbaar.
* `wedstrijd/vergrendelde_jaren/$jaar`: schrijfbaar voor het vergrendelen/ontgrendelen van jaren.
* Jaar-knooppunten onder `wedstrijd` (`slot_2027`, `beheer_deelnemers_2027`, `baan_lijsten_2027`, `baanindeling_2027`, en evenzo voor `2028`) én `wedstrijd/jaren/$jaar`: alleen schrijfbaar zolang `root.child('wedstrijd/vergrendelde_jaren/' + $jaar).val() !== true`.

### 3.3 Jaar- en vergrendelingsmodel (2027, 2028 en verder)

* **Huidige situatie:** Schermen lezen/schrijven nog naar losse jaar-sleutels (`slot_<jaar>`, `beheer_deelnemers_<jaar>`, `baan_lijsten_<jaar>`, `baanindeling_<jaar>`), terwijl `nnfc-jaar-nav.js` en `nnfc-firebase-data.js` zijn ingericht op `actief_jaar` en `vergrendelde_jaren/<jaar>` en nog niet overal zijn aangesloten.
* **Doel:** Eén centraal jaar- en slotmechanisme aansluiten op alle schermen (`index.html`, `beheer.html`, `wedstrijdtafel.html`, `banen.html`, `klokker.html`) en bij navigatielinks altijd `?jaar=<jaar>` meegeven zodat geen enkel scherm onbedoeld terugvalt op een vergrendeld jaar (zoals `2026`).

---

## 4. Stappenplan Uitvoering

1. **Bestanden gelijk trekken zonder versiesuffixen:** Plaats de geconsolideerde rekenmodule (`nnfc-rekenen.js`), testset (`test-rekenen.js`) en browsertest (`browser-test.html`) in de root van de repository.
2. **Tests draaien:** Draai `node test-rekenen.js` (verwacht: `23 geslaagd, 0 mislukt`) en controleer `browser-test.html`.
3. **Schermen één voor één overzetten:** Koppel achtereenvolgens `beheer.html`, `wedstrijdtafel.html` en `klokker.html` aan de geconsolideerde rekenmodule en test elk scherm in de browser (inclusief afhandeling van `normaliseerBrevet === null` en weergave van `brevetUitslag`).
4. **Testdata 2027 inladen & verifiëren:** Laad de schone dataset van 50 deelnemers (met `"Brevet A"` bij `70`–`75`), controleer Beheer en Wedstrijdtafel, en test daarna handmatig een late inschrijving (deelnemer 51) via Beheer Deel 2.
5. **Jaar- en vergrendelingsmodel afronden & taggen:** Sluit `actief_jaar` en `vergrendelde_jaren/<jaar>` overal gelijk aan (met migratie van `slot_<jaar>`) en leg de werkende stand vast met een Git-tag.
