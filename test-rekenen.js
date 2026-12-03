"use strict";
const assert = require("assert");
const path = require("path");
const R = require(path.join(__dirname, "nnfc-rekenen.js"));

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error("FAIL:", name, "-", err && err.message ? err.message : err);
  }
}

// 1-4: Brevetvolgorde & vervolgbrevet per klasse
runTest("1. volgendBrevetNa Geen in Jeugd -> Jeugdbrevet", () => {
  assert.strictEqual(R.volgendBrevetNa("Geen", "Jeugd"), "Jeugdbrevet");
});

runTest("2. volgendBrevetNa Geen in Open -> Brevet A", () => {
  assert.strictEqual(R.volgendBrevetNa("Geen", "Open"), "Brevet A");
});

runTest("3. volgendBrevetNa Geen in Stamboomloos -> Brevet A", () => {
  assert.strictEqual(R.volgendBrevetNa("Geen", "Stamboomloos"), "Brevet A");
});

runTest("4. volgendBrevetNa Brevet B -> Brevet C", () => {
  assert.strictEqual(R.volgendBrevetNa("Brevet B", "Open"), "Brevet C");
});

// 5-7: Verouderde / onbekende brevetten
runTest("5. isVerouderdBrevet herkent Trialsbrevet", () => {
  assert.strictEqual(R.isVerouderdBrevet("Trialsbrevet"), true);
});

runTest("6. isVerouderdBrevet herkent Brevet F", () => {
  assert.strictEqual(R.isVerouderdBrevet("Brevet F"), true);
});

runTest("7. normaliseerBrevet geeft null bij verouderde naam (geen stille omzetting)", () => {
  assert.strictEqual(R.normaliseerBrevet("Trialsbrevet"), null);
  assert.strictEqual(R.normaliseerBrevet("Brevet F"), null);
});

// 8-13: Tijdparser parseTijdNaarCs & formatCs
runTest("8. parseTijdNaarCs getal onder 1000 als seconden (83 -> 8300 cs)", () => {
  assert.strictEqual(R.parseTijdNaarCs("83"), 8300);
});

runTest("9. parseTijdNaarCs getal 1000..60000 als honderdsten (8345 -> 8345 cs)", () => {
  assert.strictEqual(R.parseTijdNaarCs("8345"), 8345);
});

runTest("10. parseTijdNaarCs komma en dubbele punt (1:23,45 -> 8345 cs)", () => {
  assert.strictEqual(R.parseTijdNaarCs("1:23,45"), 8345);
  assert.strictEqual(R.parseTijdNaarCs("83,45"), 8345);
});

runTest("11. parseTijdNaarCs boven 60000 ongeldig (null)", () => {
  assert.strictEqual(R.parseTijdNaarCs("60001"), null);
  assert.strictEqual(R.parseTijdNaarCs("10:00,01"), null);
});

runTest("12. parseTijdNaarCs weigering/DNF -> 60000 cs", () => {
  assert.strictEqual(R.parseTijdNaarCs("W"), 60000);
  assert.strictEqual(R.parseTijdNaarCs("WEIGERING"), 60000);
  assert.strictEqual(R.parseTijdNaarCs("DNF"), 60000);
});

runTest("13. formatCs maakt leesbare notatie en WEIGERING", () => {
  assert.strictEqual(R.formatCs(8345), "1:23,45");
  assert.strictEqual(R.formatCs(4512), "45,12");
  assert.strictEqual(R.formatCs(60000), "WEIGERING");
});

// 14-17: Punten, rangschikking & tie-breakers
runTest("14. Puntenstaffel 250, 245, 240", () => {
  const deelnemers = [
    { id: "d1", startnummer: 10, klasse: "Jeugd", geslacht: "Reu", buitenMededinging: false },
    { id: "d2", startnummer: 11, klasse: "Jeugd", geslacht: "Teef", buitenMededinging: false },
    { id: "d3", startnummer: 12, klasse: "Jeugd", geslacht: "Reu", buitenMededinging: false }
  ];
  const tafel = {
    d1: { tijdA: 1000, tijdB: 1000, tijdC: 1000 }, // 3000 cs
    d2: { tijdA: 1100, tijdB: 1000, tijdC: 1000 }, // 3100 cs
    d3: { tijdA: 1200, tijdB: 1000, tijdC: 1000 }  // 3200 cs
  };
  const res = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  assert.strictEqual(res.perId.d1.berekendePunten, 250);
  assert.strictEqual(res.perId.d2.berekendePunten, 245);
  assert.strictEqual(res.perId.d3.berekendePunten, 240);
});

runTest("15. Onvolledige tijden krijgen geen rang of punten", () => {
  const deelnemers = [
    { id: "d1", startnummer: 10, klasse: "Jeugd", geslacht: "Reu", buitenMededinging: false }
  ];
  const tafel = { d1: { tijdA: 1000, tijdB: 1000, tijdC: null } };
  const res = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  assert.strictEqual(res.perId.d1.compleet, false);
  assert.strictEqual(res.perId.d1.rangInGroep, null);
  assert.strictEqual(res.perId.d1.berekendePunten, null);
});

runTest("16. Buiten mededinging krijgt geen punten", () => {
  const deelnemers = [
    { id: "d1", startnummer: 10, klasse: "Jeugd", geslacht: "Reu", buitenMededinging: true }
  ];
  const tafel = { d1: { tijdA: 1000, tijdB: 1000, tijdC: 1000 } };
  const res = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  assert.strictEqual(res.perId.d1.rangInGroep, null);
  assert.strictEqual(res.perId.d1.berekendePunten, null);
});

runTest("17. Gelijke totaaltijd beslist op laagste startnummer", () => {
  const deelnemers = [
    { id: "d_hoog", startnummer: 25, klasse: "Jeugd", geslacht: "Reu", buitenMededinging: false },
    { id: "d_laag", startnummer: 12, klasse: "Jeugd", geslacht: "Teef", buitenMededinging: false }
  ];
  const tafel = {
    d_hoog: { tijdA: 1000, tijdB: 1000, tijdC: 1000 },
    d_laag: { tijdA: 1000, tijdB: 1000, tijdC: 1000 }
  };
  const res = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  assert.strictEqual(res.perId.d_laag.rangInGroep, 1);
  assert.strictEqual(res.perId.d_hoog.rangInGroep, 2);
});

// 18-19: Klokkerregistraties & BREVET
runTest("18. Laatste registratie per oefening wint", () => {
  const deelnemers = [{ id: "h1", startnummer: 81, klasse: "Open", geslacht: "Reu" }];
  const regs = [
    { deelnemerId: "h1", oefening: "A", tijd: 5000, timestamp: "2027-05-01T10:00:00Z", seq: 1 },
    { deelnemerId: "h1", oefening: "A", tijd: 4500, timestamp: "2027-05-01T10:05:00Z", seq: 2 }
  ];
  const comb = R.combineerTafelMetRegistraties(deelnemers, {}, regs);
  assert.strictEqual(comb.h1.tijdA.cs, 4500);
});

runTest("19. Registratie met oefening BREVET werkt brevetUitslag bij zonder tijden te raken", () => {
  const deelnemers = [{ id: "h1", startnummer: 81, klasse: "Open", geslacht: "Reu" }];
  const tafel = { h1: { tijdA: 2000, tijdB: 2100, tijdC: 2200 } };
  const regs = [{ deelnemerId: "h1", oefening: "BREVET", type: "BREVET_OK", timestamp: "2027-05-01T11:00:00Z" }];
  const comb = R.combineerTafelMetRegistraties(deelnemers, tafel, regs);
  assert.strictEqual(comb.h1.brevetUitslag, "Geslaagd");
  assert.strictEqual(comb.h1.tijdA.cs, 2000);
});

// 20-23: Bekers (Neptunus, Ceasar, Spetter, oldest_colony)
runTest("20. Neptunus kiest snelste Open reu en Open teef", () => {
  const deelnemers = [
    { id: "r1", startnummer: 81, klasse: "Open", geslacht: "Reu", buitenMededinging: false },
    { id: "r2", startnummer: 82, klasse: "Open", geslacht: "Reu", buitenMededinging: false },
    { id: "t1", startnummer: 83, klasse: "Open", geslacht: "Teef", buitenMededinging: false },
    { id: "t2", startnummer: 84, klasse: "Open", geslacht: "Teef", buitenMededinging: false }
  ];
  const tafel = {
    r1: { tijdA: 2000, tijdB: 2000, tijdC: 2000 },
    r2: { tijdA: 1500, tijdB: 1500, tijdC: 1500 },
    t1: { tijdA: 1800, tijdB: 1800, tijdC: 1800 },
    t2: { tijdA: 2200, tijdB: 2200, tijdC: 2200 }
  };
  const ber = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  const bekers = R.maakBekerVoorstellen(ber);
  assert.strictEqual(bekers.neptunus.reu.id, "r2");
  assert.strictEqual(bekers.neptunus.teef.id, "t1");
});

runTest("21. Ceasar Beker sluit Veteraan met weigering (60000 cs) uit", () => {
  const deelnemers = [
    { id: "v_weig", startnummer: 31, klasse: "Veteranen", geslacht: "Reu", buitenMededinging: false },
    { id: "v_ok", startnummer: 32, klasse: "Veteranen", geslacht: "Teef", buitenMededinging: false }
  ];
  const tafel = {
    v_weig: { tijdA: 60000, tijdB: 1000, tijdC: 1000 },
    v_ok: { tijdA: 3000, tijdB: 3000, tijdC: 3000 }
  };
  const ber = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  const bekers = R.maakBekerVoorstellen(ber);
  assert.strictEqual(bekers.ceasar.id, "v_ok");
});

runTest("22. Spetter gebruikt klasse-punten plus KCM-bonus", () => {
  const deelnemers = [
    { id: "s1", startnummer: 81, klasse: "Open", geslacht: "Reu", kcm: "GEEN", buitenMededinging: false },
    { id: "s2", startnummer: 82, klasse: "Open", geslacht: "Teef", kcm: "BOB", buitenMededinging: false }
  ];
  const tafel = {
    s1: { tijdA: 1000, tijdB: 1000, tijdC: 1000 },
    s2: { tijdA: 1500, tijdB: 1500, tijdC: 1500 }
  };
  const ber = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  const bekers = R.maakBekerVoorstellen(ber);
  assert.strictEqual(bekers.spetter.id, "s2");
});

runTest("23. oldest_colony kiest breverthouder op hoogste KCM-bonus en snelste tijd", () => {
  const deelnemers = [
    { id: "b_geen", startnummer: 81, klasse: "Open", geslacht: "Reu", huidigBrevet: "Geen", kcm: "BOB", buitenMededinging: false },
    { id: "b_laag", startnummer: 82, klasse: "Open", geslacht: "Reu", huidigBrevet: "Brevet A", kcm: "U1", buitenMededinging: false },
    { id: "b_hoog", startnummer: 83, klasse: "Open", geslacht: "Teef", huidigBrevet: "Brevet B", kcm: "CAC", buitenMededinging: false }
  ];
  const tafel = {
    b_geen: { tijdA: 1000, tijdB: 1000, tijdC: 1000 },
    b_laag: { tijdA: 1200, tijdB: 1200, tijdC: 1200 },
    b_hoog: { tijdA: 1400, tijdB: 1400, tijdC: 1400 }
  };
  const ber = R.berekenTijdenEnPunten(deelnemers, tafel, []);
  const bekers = R.maakBekerVoorstellen(ber);
  assert.strictEqual(bekers.oldest_colony.id, "b_hoog");
});

console.log(`${passed} geslaagd, ${failed} mislukt`);
if (failed > 0) process.exit(1);
