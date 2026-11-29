# NNFC Trails — Technisch Auditrapport

* **Repository:** `trails-NNFC` (`main`)
* **Laatste mijlpaal:** `test-rekenen.js` toegevoegd aan de hoofdmap naast `nnfc-rekenen.js`
* **Doel van dit auditdocument:** Vastleggen van de huidige technische status, gemaakte afspraken en resterende aandachtspunten voor de schermen en dataflow.

---

## 1. Overzicht van de repository-onderdelen

* **Kernlogica & configuratie:**
  * `config.js` — Firebase-configuratie en gecontroleerde eenmalige scriptlading.
  * `nnfc-rekenen.js` — Centrale rekenmodule voor tijden (`cs`), brevetten, punten, klassementsrang en bekervoorstellen.
  * `nnfc-jaar-nav.js` — Jaar- en navigatielogica over de schermen.
  * `referentie2026.js` — Referentiegegevens.
* **Test- & voorbeelddata:**
  * `test-rekenen.js` — Unit- en randgevaltests voor de rekenmodule.
  * `testdata_2027_nnfc.json` en `testdata_2027_nnfc-v2` — Testdatasets (let op de zes officiële districten: `Betuwe`, `Bollenstreek`, `Den Haag`, `Limburg`, `Noord`, `Rotterdam`).
* **Gebruikersschermen:**
  * `index.html` — Start- / overzichtspagina.
  * `wedstrijdtafel.html` — Wedstrijdtafel, tijden, punten, rangschikking en bekers.
  * `klokker.html` — Tijdwaarneming en registraties per baan/oefening.
  * `beheer.html` — Deelnemersbeheer, brevetten, klassen en data-invoer.
  * `banen.html` — Baanoverzicht en indeling.
* **Documentatie:**
  * `README.md` en `audit.md`.

---

## 2. Vastgestelde reken- en dataregels

1. **Tijdinvoer in totale honderdsten (`cs`):**
   * Cijferinvoer zonder scheidingsteken wordt altijd als **totale honderdsten (`cs`)** geïnterpreteerd (bijv. `8345` → `8345` cs / `1:23,45`; `12345` → `12345` cs / `2:03,45`).
   * Invoer met scheidingstekens (`MM:SS,cc` of `SS,cc`) blijft ondersteund, evenals weigering / DNF (`W`, `Weigering`, `DNF` → `60000` cs).
2. **Brevetvolgorde en verouderde namen:**
   * Vaste volgorde: `Geen` → `Jeugdbrevet` → `Brevet A` → `Brevet B` → `Brevet C` → `Brevet D` → `Brevet E` → `Seaman Brevet`.
   * Bij `Geen` wordt het volgende brevet bepaald op basis van de klasse (`Jeugd` → `Jeugdbrevet`; overige klassen → `Brevet A`).
   * Verouderde benamingen zoals `Trialsbrevet` en `Brevet F` worden **niet** stilletjes omgezet naar `Seaman Brevet`, maar expliciet herkend als ongeldig/verouderd (`null` bij normalisatie).
3. **Punten, rang en bekers:**
   * Punten en klassering worden berekend op basis van volledige series (`A + B + C`) binnen de geldende groep (`Open · Reu`, `Open · Teef`, `Jeugd`, `Veteranen`, `Stamboomloos`, `Specials`).
   * Deelnemers `buitenMededinging` krijgen wel een totaaltijd, maar tellen niet mee voor de klassementsrang of bekervoorstellen.
   * Bij gelijke totaaltijd beslist het laagste startnummer.

---

## 3. Auditbevindingen & prioriteiten

### Prioriteit 1 — Invoervalidatie in de HTML-schermen (`beheer.html`, `wedstrijdtafel.html`, `klokker.html`)
* **Bevinding:** Nu `normaliseerBrevet()` verouderde brevetnamen niet meer stilletjes omzet, moeten de schermen een duidelijke visuele waarschuwing of validatiemelding tonen wanneer een oude naam of onbekend brevet wordt ingelezen of ingevuld.
* **Actie:** Controleer en leg vast hoe `beheer.html` en `wedstrijdtafel.html` omgaan met `null` uit `normaliseerBrevet()` en `isVerouderdBrevet()`.

### Prioriteit 2 — Consistentie van tijdinvoer en weergave tussen schermen
* **Bevinding:** Omdat `klokker.html`, `banen.html` en `wedstrijdtafel.html` allemaal met tijden en honderdsten werken, moet overal dezelfde parser (`parseTijdNaarCs`) en formatter (`formatCs`) worden gebruikt om afrondings- of notatieverschillen te voorkomen.
* **Actie:** Loop de invoer- en weergavevelden in `klokker.html` en `wedstrijdtafel.html` na op directe aansluiting op `nnfc-rekenen.js`.

### Prioriteit 3 — Uitbreiden van testdekking en testdata-hygiëne
* **Bevinding:** Met `test-rekenen.js` is de basis voor geautomatiseerde controle aanwezig. Testdata voor latere jaren of proefrondes moet zorgvuldig gescheiden blijven van live of definitieve wedstrijddata.
* **Actie:** Breid `test-rekenen.js` verder uit met extra randgevallen (zoals ontbrekende oefeningen, `buitenMededinging` en gelijke standen) en controleer de testdatasets op geldige districten en brevetwaarden.

---

## 4. Checklijst vóór upload naar `main`

* [ ] `test-rekenen.js` draait lokaal zonder fouten (`node test-rekenen.js`).
* [ ] Geen dubbele Firebase-initialisatie of ontbrekende scriptreferenties in de HTML-bestanden.
* [ ] Oude brevetnamen (`Trialsbrevet`, `Brevet F`) worden niet stilletjes naar `Seaman Brevet` gemapt.
* [ ] Testdata staat in de juiste testkey/testbestanden met geldige districten.
