const assert = require("assert");
const NNFCRekenen = require("./nnfc-rekenen-v2.js");

// 1. Tijdparser (totale honderdsten, scheidingstekens, weigeringen)
assert.strictEqual(NNFCRekenen.parseTijdNaarCs("8345"), 8345);
assert.strictEqual(NNFCRekenen.parseTijdNaarCs("12345"), 12345);
assert.strictEqual(NNFCRekenen.parseTijdNaarCs("1:23,45"), 8345);
assert.strictEqual(NNFCRekenen.parseTijdNaarCs("83,45"), 8345);
assert.strictEqual(NNFCRekenen.parseTijdNaarCs("W"), 60000);
assert.strictEqual(NNFCRekenen.formatCs(8345), "1:23,45");
assert.strictEqual(NNFCRekenen.formatCs(12345), "2:03,45");

// 2. Brevetvolgorde en klasse-afhankelijke vervolgstap
assert.strictEqual(NNFCRekenen.volgendBrevetNa("Geen", "Jeugd"), "Jeugdbrevet");
assert.strictEqual(NNFCRekenen.volgendBrevetNa("Geen", "Open"), "Brevet A");
assert.strictEqual(NNFCRekenen.volgendBrevetNa("Geen", "Veteranen"), "Brevet A");
assert.strictEqual(NNFCRekenen.volgendBrevetNa("Brevet A", "Open"), "Brevet B");
assert.strictEqual(NNFCRekenen.volgendBrevetNa("Brevet E", "Open"), "Seaman Brevet");

// 3. Verouderde brevetnamen worden niet stilletjes omgezet
assert.strictEqual(NNFCRekenen.normaliseerBrevet("Trialsbrevet"), null);
assert.strictEqual(NNFCRekenen.normaliseerBrevet("Brevet F"), null);
assert.strictEqual(NNFCRekenen.isVerouderdBrevet("Trialsbrevet"), true);

// 4. Randgevallen in puntentelling en bekervoorstellen:
// - Buiten mededinging (BM) telt niet mee in rang en bekers
// - Gelijke tijd wordt beslist op laagste startnummer
// - Veteraan met weigering (60000 cs) valt af voor Ceasar Beker
const deelnemers = [
  { id: "h1", startnummer: 12, roepnaam: "Max", geslacht: "Reu", klasse: "Open", buitenMededinging: true },
  { id: "h2", startnummer: 8, roepnaam: "Bram", geslacht: "Reu", klasse: "Open", buitenMededinging: false },
  { id: "h3", startnummer: 4, roepnaam: "Sam", geslacht: "Reu", klasse: "Open", buitenMededinging: false },
  { id: "h4", startnummer: 15, roepnaam: "Luna", geslacht: "Teef", klasse: "Open", buitenMededinging: false },
  { id: "h5", startnummer: 20, roepnaam: "Rex", geslacht: "Reu", klasse: "Veteranen", buitenMededinging: false },
  { id: "h6", startnummer: 21, roepnaam: "Bella", geslacht: "Teef", klasse: "Veteranen", buitenMededinging: false }
];

const tafel = {
  // h1 is sneller, maar buiten mededinging
  h1: { tijdA: { cs: 2500 }, tijdB: { cs: 2500 }, tijdC: { cs: 2500 } },
  // h2 en h3 hebben exact dezelfde totaaltijd (9000 cs); h3 wint op lager startnummer (4 < 8)
  h2: { tijdA: { cs: 3000 }, tijdB: { cs: 3000 }, tijdC: { cs: 3000 } },
  h3: { tijdA: { cs: 3000 }, tijdB: { cs: 3000 }, tijdC: { cs: 3000 } },
  // h4 is snelste teef en overall snelste geklasseerde Open hond (8700 cs)
  h4: { tijdA: { cs: 2900 }, tijdB: { cs: 2900 }, tijdC: { cs: 2900 } },
  // h5 heeft een weigering -> mag Ceasar Beker niet winnen ondanks lagere tijd op A/B
  h5: { tijdA: { cs: 2000 }, tijdB: { cs: 2000 }, tijdC: { cs: 60000, weigering: true } },
  // h6 is veteraan zonder weigering -> wint Ceasar Beker
  h6: { tijdA: { cs: 3500 }, tijdB: { cs: 3500 }, tijdC: { cs: 3500 } }
};

const res = NNFCRekenen.berekenTijdenEnPunten(deelnemers, tafel, []);
assert.strictEqual(res.perId.h1.rangInGroep, null);
assert.strictEqual(res.perId.h1.berekendePunten, null);
assert.strictEqual(res.perId.h3.rangInGroep, 1);
assert.strictEqual(res.perId.h3.berekendePunten, 250);
assert.strictEqual(res.perId.h2.rangInGroep, 2);
assert.strictEqual(res.perId.h2.berekendePunten, 245);
assert.strictEqual(res.perId.h4.rangInGroep, 1);
assert.strictEqual(res.perId.h4.berekendePunten, 250);

const bekers = NNFCRekenen.maakBekerVoorstellen(res);
assert.strictEqual(bekers.neptunus.id, "h4");
assert.strictEqual(bekers.spetter.id, "h4");
assert.strictEqual(bekers.ceasar.id, "h6");

console.log("Alle unit- en randgeval-tests geslaagd!");
