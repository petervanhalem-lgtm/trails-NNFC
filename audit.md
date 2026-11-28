# NNFC Trials / Waterwerk – Audit Update

## 1. Repository & Bestandenstructuur (`trails-NNFC`)
Overzicht van de hoofdonderdelen en bestandsrollen in het project[cite: 1]:
* **`index.html`** — Startscherm met beschikbare jaren & datastatus, klokkerslinks per baan (B1–B5) en hoofdnavigatie naar *Banen / Klokkers*, *Wedstrijdtafel* en *Beheer / Admin*[cite: 1, 4].
* **`beheer.html`** — Inschrijven van combinaties, startnummer- en brevetlogica, baanindeling (banen 1–5), 3 reglementsbijlagen, deelnemerslijst en jaarvergrendeling[cite: 1].
* **`wedstrijdtafel.html`** — Wedstrijdtafel met 6-stappenworkflow, aanwezigheid, punten/brevetten, 7-bekersysteem en live synchronisatie[cite: 1].
* **`banen.html`** — Baanoverzicht voor alle 5 banen, subweergaven per baan, klokkaart/oefeningen, 3 bijlagen en klokkerslink/pincode-generator[cite: 1, 5].
* **`klokker.html`** — Klokkersscherm per baan en wedstrijdjaar[cite: 1].
* **`config.js` & `nnfc-jaar-nav.js`** — Firebase-configuratie en gedeelde jaar-/navigatiehulpfuncties[cite: 1].
* **`audit.md` & `README.md`** — Documentatie en auditvastlegging[cite: 1].

---

## 2. Recente Wijzigingen & Huidige Status

### A. Uniforme Bovenste Balk (Alle Hoofdpagina's)
* Alle hoofdpagina's gebruiken een uniforme topbalk met links het NNFC-logo, titel met actueel jaar (`<span id="lblJaar">`) en subtekst, en rechts een vaste knop- en selectievolgorde zonder navigatiepijltjes[cite: 3, 4]:
  1. Jaar-dropdown (`2026`–`2040`)[cite: 3, 4]
  2. `Beheer / Admin`[cite: 3, 4]
  3. `Startscherm`[cite: 3, 4]
  4. `Wedstrijdtafel`[cite: 3, 4]
  5. `Banen / Klokkers`[cite: 3, 4]
  6. Korte scheidingsruimte (`.top-sep`)[cite: 3, 4]
  7. `Ververs`[cite: 3, 4]
* De actieve pagina is gemarkeerd met `.active` en `aria-current="page"`[cite: 3, 4].
* Op `index.html` is de volledige inhoud onder de bovenbalk hersteld (beschikbare jaren & datastatus, B1–B5 klokkersknoppen en de 3 hoofdkaarten)[cite: 4].
* Op `banen.html` is uitsluitend de bovenbalk aangepast met behoud van de volledige bestaande functionaliteit en navigatie.

### B. Inschrijven, Districten & Brevetlogica (`beheer.html`)
* **Districten-pulldown** bevat exact de 6 vastgestelde districten:
  * `Betuwe`
  * `Bollenstreek`
  * `Den Haag`
  * `Limburg`
  * `Noord`
  * `Rotterdam`
* **Klasse- en brevetlogica**: bij het kiezen van een klasse (en huidig brevet) wordt automatisch het minimale volgende brevet bepaald (`bepaalMinimaalVolgendBrevet`), met ondersteuning voor de klassen `Jeugd`, `Open`, `Veteranen`, `Stamboomloos` en `Specials` en brevetten `Geen`, `Jeugdbrevet`, `Brevet A`, `Brevet B`, `Brevet C` en `Trialsbrevet`.
* **Startnummerlogica**: stelt binnen de ingestelde klasse- en bufferranges (`KLASSE_RANGES`) het eerstvolgende beschikbare startnummer voor.

### C. Jaarvergrendeling met Dubbele Bevestiging & Ontkoppeling (`beheer.html`)
* De jaarvergrendeling is verplaatst van de bovenste statusstrip naar een aparte **Admin jaarvergrendeling**-sectie onderaan `beheer.html` met waarschuwingskader (`--warn`).
* Knoptekst voor vergrendelen is **`Vergrendel <jaar>`** (bijv. `Vergrendel 2027`).
* **Dubbele veiligheidscheck bij vergrendelen**:
  1. Eerste bevestiging: `"Weet je het zeker want als je hiermee doorgaat kan je geen data meer aanpassen/veranderen"`
  2. Tweede bevestiging: `"Je weet het zeker"`
  * Pas na akkoord op beide stappen wordt het jaar vergrendeld (`vergrendeld: true`) opgeslagen in `localStorage` (`nnfc_slot_<jaar>`) en Firebase (`wedstrijd/slot_<jaar>`).
* **Escape / ontkoppeling**: in de admin-sectie is een aparte knop **`Ontkoppel <jaar>`** aanwezig (met bevestigingsvraag) om de vergrendeling weer op te heffen indien admin-correcties nodig zijn.

---

## 3. Aandachtspunten & Openstaande Punten voor Later
* **Jaarwijziging beperken tot Admin/Beheer (nog te bespreken/uit te werken):** tzt evalueren of het aanpassen van het wedstrijdjaar in alle tabbladen moet blijven staan of alleen in Beheer / Admin mag plaatsvinden om onbedoeld verstellen van het jaar te voorkomen.
* **End-to-end praktijktest per tabblad:** verdere controle van live synchronisatie en weergave tussen `index.html`, `beheer.html`, `wedstrijdtafel.html`, `banen.html` en `klokker.html` over meerdere jaren (`2026`–`2040`).
