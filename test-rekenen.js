/* NNFC Waterwerk – geconsolideerde tests voor nnfc-rekenen.js
 * Draaien:   node test-rekenen.js
 * In de browser: open browser-test.html (laadt dit bestand en nnfc-rekenen.js). */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    var assert = require("assert");
    var api = factory(assert, require("./nnfc-rekenen.js"), true);
    module.exports = api;
    if (require.main === module) {
      var res = api.runAll();
      res.lijst.forEach(function (r) {
        console.log((r.ok ? "OK   " : "FOUT ") + r.naam + (r.ok ? "" : "\n     " + r.fout));
      });
      console.log("\n" + res.geslaagd + " geslaagd, " + res.mislukt + " mislukt");
      process.exit(res.mislukt ? 1 : 0);
    }
  } else {
    var shim = {
      strictEqual: function (a, b, m) {
        if (a !== b) throw new Error((m || "strictEqual") + ": verwacht " + JSON.stringify(b) + ", kreeg " + JSON.stringify(a));
      },
      deepStrictEqual: function (a, b, m) {
        if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || "deepStrictEqual") + ": verwacht " + JSON.stringify(b) + ", kreeg " + JSON.stringify(a));
      }
    };
    root.NNFCTests = factory(shim, root.NNFCRekenen, false);
  }
})(typeof self !== "undefined" ? self : this, function (assert, R, isNode) {
  "use strict";

  function hond(id, nr, klasse, geslacht, kcm, extra) {
    var h = {
      id: id,
      startnummer: nr,
      roepnaam: id,
      klasse: klasse,
      geslacht: geslacht,
      kcm: kcm || "GEEN",
      huidigBrevet: "Geen",
      buitenMededinging: false
    };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }

  function drie(a, b, c) {
    return { tijdA: a, tijdB: b, tijdC: c };
  }

  var tests = [];
  function test(naam, fn) {
    tests.push({ naam: naam, fn: fn });
  }

  // ---------- 1. Brevetten ----------
  test("Brevetvolgorde: Geen, Jeugdbrevet, A t/m E, Seaman", function () {
    assert.deepStrictEqual(R.BREVET_VOLGORDE, [
      "Geen",
      "Jeugdbrevet",
      "Brevet A",
      "Brevet B",
      "Brevet C",
      "Brevet D",
      "Brevet E",
      "Seaman Brevet"
    ]);
  });

  test("Volgend brevet is klasse-afhankelijk", function () {
    assert.strictEqual(R.volgendBrevetNa("Geen", "Jeugd"), "Jeugdbrevet");
    assert.strictEqual(R.volgendBrevetNa("Geen", "Open"), "Brevet A");
    assert.strictEqual(R.volgendBrevetNa("Geen", "Veteranen"), "Brevet A");
    assert.strictEqual(R.volgendBrevetNa("Geen"), "Brevet A");
    assert.strictEqual(R.volgendBrevetNa("Jeugdbrevet", "Jeugd"), "Brevet A");
    assert.strictEqual(R.volgendBrevetNa("Brevet A", "Open"), "Brevet B");
    assert.strictEqual(R.volgendBrevetNa("Brevet D", "Open"), "Brevet E");
    assert.strictEqual(R.volgendBrevetNa("Brevet E", "Open"), "Seaman Brevet");
    assert.strictEqual(R.volgendBrevetNa("Seaman Brevet", "Open"), "Seaman Brevet");
  });

  test("Verouderde en onbekende brevetnamen geven null (geen stille omzetting)", function () {
    assert.strictEqual(R.normaliseerBrevet("Trialsbrevet"), null);
    assert.strictEqual(R.normaliseerBrevet("Brevet F"), null);
    assert.strictEqual(R.normaliseerBrevet("f"), null);
    assert.strictEqual(R.normaliseerBrevet("Brevet Z"), null);
    assert.strictEqual(R.isVerouderdBrevet("Trialsbrevet"), true);
    assert.strictEqual(R.isVerouderdBrevet("Brevet F"), true);
    assert.strictEqual(R.isVerouderdBrevet("Brevet A"), false);
    assert.strictEqual(R.volgendBrevetNa("Trialsbrevet", "Open"), "Brevet A");
    assert.strictEqual(R.isBekendBrevet("Trialsbrevet"), false);
    assert.strictEqual(R.isBekendBrevet("Brevet F"), false);
    assert.strictEqual(R.isBekendBrevet("Seaman Brevet"), true);
    assert.strictEqual(R.isBekendBrevet(""), true);
    assert.strictEqual(R.normaliseerBrevet("seaman"), "Seaman Brevet");
    assert.strictEqual(R.normaliseerBrevet("b"), "Brevet B");
  });

  test("Minimaal volgend brevet: nooit lager dan het volgende", function () {
    assert.strictEqual(R.bepaalMinimaalVolgendBrevet("Brevet A", "Brevet C", "Open"), "Brevet C");
    assert.strictEqual(R.bepaalMinimaalVolgendBrevet("Brevet B", "Brevet A", "Open"), "Brevet C");
    assert.strictEqual(R.bepaalMinimaalVolgendBrevet("Geen", "", "Jeugd"), "Jeugdbrevet");
  });

  // ---------- 2. Tijdparser ----------
  test("Tijdparser: geldige invoer", function () {
    assert.strictEqual(R.parseTijdNaarCs("83,45"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("83.45"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("1:23,45"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("1:12,34"), 7234);
    assert.strictEqual(R.parseTijdNaarCs("45,37"), 4537);
    assert.strictEqual(R.parseTijdNaarCs("83"), 8300);
    assert.strictEqual(R.parseTijdNaarCs("8345"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("12345"), 12345);
    assert.strictEqual(R.parseTijdNaarCs("60000"), 60000);
    assert.strictEqual(R.parseTijdNaarCs("WEIGERING"), 60000);
    assert.strictEqual(R.parseTijdNaarCs("w"), 60000);
    assert.strictEqual(R.parseTijdNaarCs("dnf"), 60000);
    assert.strictEqual(R.parseTijdNaarCs({ cs: 3000 }), 3000);
    assert.strictEqual(R.parseTijdNaarCs({ weigering: true }), 60000);
  });

  test("Tijdparser: ongeldige invoer wordt geweigerd", function () {
    assert.strictEqual(R.parseTijdNaarCs("83,456"), null);
    assert.strictEqual(R.parseTijdNaarCs("45.123"), null);
    assert.strictEqual(R.parseTijdNaarCs("60001"), null);
    assert.strictEqual(R.parseTijdNaarCs("1:2:3"), null);
    assert.strictEqual(R.parseTijdNaarCs("abc"), null);
    assert.strictEqual(R.parseTijdNaarCs(""), null);
    assert.strictEqual(R.parseTijdNaarCs(null), null);
  });

  test("Tijdweergave en live voorbeeld", function () {
    assert.strictEqual(R.formatCs(8345), "1:23,45");
    assert.strictEqual(R.formatCs(12345), "2:03,45");
    assert.strictEqual(R.formatCs(3000), "30,00");
    assert.strictEqual(R.formatCs(60000), "WEIGERING");
    assert.strictEqual(R.beschrijfTijdInvoer("1:23,45").tekst, "1:23,45");
    assert.strictEqual(R.beschrijfTijdInvoer("83,456").ok, false);
    assert.strictEqual(R.beschrijfTijdInvoer("").leeg, true);
    assert.strictEqual(R.beschrijfTijdInvoer("w").uitleg, "Weigering (600,00 s)");
  });

  // ---------- 3. Rangschikking en punten ----------
  test("Alleen complete honden krijgen plek en punten; buiten mededinging telt niet mee", function () {
    var d = [
      hond("a", 1, "Open", "Reu"),
      hond("b", 2, "Open", "Reu"),
      hond("c", 3, "Open", "Reu", "GEEN", { buitenMededinging: true })
    ];
    var t = {
      a: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }),
      b: drie({ cs: 2000 }, { cs: 2000 }, null),
      c: drie({ cs: 2000 }, { cs: 2000 }, { cs: 2000 })
    };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.a.rangInGroep, 1);
    assert.strictEqual(ber.perId.a.berekendePunten, 250);
    assert.strictEqual(ber.perId.b.rangInGroep, null);
    assert.strictEqual(ber.perId.b.berekendePunten, null);
    assert.strictEqual(ber.perId.c.rangInGroep, null);
  });

  test("Open wordt apart per geslacht gerangschikt", function () {
    var d = [hond("r", 1, "Open", "Reu"), hond("t", 2, "Open", "Teef")];
    var t = {
      r: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }),
      t: drie({ cs: 4000 }, { cs: 4000 }, { cs: 4000 })
    };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.r.berekendePunten, 250);
    assert.strictEqual(ber.perId.t.berekendePunten, 250);
  });

  test("Weigering telt als 600 s per oefening", function () {
    var d = [hond("w", 1, "Open", "Teef")];
    var ber = R.berekenTijdenEnPunten(d, {
      w: drie({ cs: 3000 }, { weigering: true, cs: 60000 }, { cs: 3000 })
    }, []);
    assert.strictEqual(ber.perId.w.bCs, 60000);
    assert.strictEqual(ber.perId.w.totaalCs, 66000);
  });

  test("Gelijke tijd: plaats op startnummer", function () {
    var d = [hond("x", 5, "Jeugd", "Reu"), hond("y", 3, "Jeugd", "Reu")];
    var t = {
      x: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }),
      y: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 })
    };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.y.rangInGroep, 1);
    assert.strictEqual(ber.perId.x.rangInGroep, 2);
  });

  test("Punten per plek: 250, 245, ... en ondergrens 0 vanaf plek 52", function () {
    var d = [], t = {};
    for (var i = 1; i <= 52; i++) {
      d.push(hond("h" + i, i, "Jeugd", "Reu"));
      t["h" + i] = drie({ cs: 1000 + i }, { cs: 1000 + i }, { cs: 1000 + i });
    }
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.h1.berekendePunten, 250);
    assert.strictEqual(ber.perId.h2.berekendePunten, 245);
    assert.strictEqual(ber.perId.h51.berekendePunten, 0);
    assert.strictEqual(ber.perId.h52.berekendePunten, 0);
  });

  // ---------- 4. Klokkerregistraties ----------
  test("Registraties van de klokker: laatste per oefening wint, weigering = 600 s", function () {
    var d = [hond("k", 12, "Open", "Reu")];
    var regs = [
      { id: "B1_A_12_1", startnummer: 12, oefening: "A", type: "TIJD", tijdTekst: "30,00", tijdCs: 3000, timestamp: "2027-10-02T10:00:00.000Z" },
      { id: "B1_B_12_2", startnummer: 12, oefening: "B", type: "WEIGERING", tijdTekst: "WEIGERING (600,00s)", tijdCs: 60000, timestamp: "2027-10-02T10:20:00.000Z" },
      { id: "B1_C_12_3", startnummer: 12, oefening: "C", type: "TIJD", tijdTekst: "31,00", tijdCs: 3100, timestamp: "2027-10-02T10:40:00.000Z" },
      { id: "B1_A_12_4", startnummer: 12, oefening: "A", type: "TIJD", tijdTekst: "29,00", tijdCs: 2900, timestamp: "2027-10-02T10:50:00.000Z" }
    ];
    var ber = R.berekenTijdenEnPunten(d, {}, regs);
    assert.strictEqual(ber.perId.k.aCs, 2900);
    assert.strictEqual(ber.perId.k.bCs, 60000);
    assert.strictEqual(ber.perId.k.cCs, 3100);
    assert.strictEqual(ber.perId.k.totaalCs, 66000);
  });

  test("Brevetresultaat van de klokker (oefening BREVET) wordt verwerkt", function () {
    var d = [hond("b1", 30, "Open", "Reu"), hond("b2", 31, "Open", "Teef")];
    var regs = [
      { id: "B1_BREVET_30_1", startnummer: 30, oefening: "BREVET", type: "BREVET_OK", timestamp: "2027-10-02T12:00:00.000Z" },
      { id: "B1_BREVET_31_2", startnummer: 31, oefening: "BREVET", type: "WEIGERING", timestamp: "2027-10-02T12:05:00.000Z" }
    ];
    var ber = R.berekenTijdenEnPunten(d, {}, regs);
    assert.strictEqual(ber.tafel.b1.brevetUitslag, "Geslaagd");
    assert.strictEqual(ber.tafel.b2.brevetUitslag, "Niet geslaagd");
    assert.strictEqual(ber.perId.b1.aCs, null);
  });

  if (isNode) {
    test("Wachtrij (outbox) van de klokkers wordt meegelezen", function () {
      var store = {};
      store["nnfc_klokker_outbox_2027_1"] = JSON.stringify([
        { pad: "registraties", data: { id: "x1", startnummer: 1, oefening: "A", tijdCs: 3000 } },
        { pad: "meldingen", data: { id: "m1" } }
      ]);
      store["nnfc_klokker_outbox_2027_3"] = JSON.stringify([{ pad: "registraties", data: { id: "x2", startnummer: 2, oefening: "A", tijdCs: 3100 } }]);
      var oud = global.localStorage;
      global.localStorage = { getItem: function (k) { return store[k] || null; } };
      try {
        var regs = R.leesRegistratiesVoorJaar("2027");
        assert.strictEqual(regs.length, 2);
        assert.strictEqual(R.leesRegistratiesVoorJaar("2030").length, 0);
      } finally {
        global.localStorage = oud;
      }
    });
  }

  // ---------- 5. Bekers ----------
  test("Meerdere bekers per hond zonder dubbelen", function () {
    assert.deepStrictEqual(R.normaliseerBekers(["Neptunus-finale", "Spetter", "Spetter"]), ["Neptunus-finale", "Spetter"]);
    assert.deepStrictEqual(R.normaliseerBekers("Spetter, Ceasar"), ["Spetter", "Ceasar"]);
  });

  test("Bekers: kleine set (Jeugd, Open) met KCM", function () {
    var d = [
      hond("j1", 12, "Jeugd", "Teef"),
      hond("j2", 14, "Jeugd", "Reu", "BOB"),
      hond("r1", 26, "Open", "Reu"),
      hond("r2", 28, "Open", "Reu", "BOB"),
      hond("t1", 22, "Open", "Teef")
    ];
    var t = {
      j1: drie("30,00", "30,00", "30,00"),
      j2: drie("35,00", "35,00", "35,00"),
      r1: drie("30,00", "30,00", "30,00"),
      r2: drie("31,00", "31,00", "31,00"),
      t1: drie("29,00", "29,00", "29,00")
    };
    var v = R.maakBekerVoorstellen(R.berekenTijdenEnPunten(d, t, []));
    assert.strictEqual(v.jongste_honden.id, "j1");
    assert.strictEqual(v.junior_spetter.id, "j2");
    assert.strictEqual(v.spetter.id, "r2");
    assert.strictEqual(v.neptunus.reu.id, "r1");
    assert.strictEqual(v.neptunus.teef.id, "t1");
  });

  test("Bekers: uitgebreide set met gelijke tijden, weigering, KCM en onvolledige hond", function () {
    var d = [
      hond("d1", 1, "Open", "Reu", "GEEN"),
      hond("d2", 2, "Open", "Teef", "CAC"),
      hond("d3", 3, "Open", "Reu", "BOB"),
      hond("d4", 4, "Jeugd", "Teef", "U1"),
      hond("d5", 5, "Veteranen", "Reu"),
      hond("d6", 6, "Open", "Reu"),
      hond("d7", 7, "Open", "Teef"),
      hond("d8", 8, "Open", "Reu", "BOB")
    ];
    var t = {
      d1: drie("30,00", "30,00", "30,00"),
      d2: drie("28,50", "29,00", "29,50"),
      d3: drie("31,00", "29,00", "30,00"),
      d4: drie("32,00", "32,00", "32,00"),
      d5: drie("35,00", "35,00", "35,00"),
      d6: drie("29,00", "30,00", "30,00"),
      d7: drie("30,00", "WEIGERING", "30,00"),
      d8: drie("25,00", "25,00", null)
    };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.d6.rangInGroep, 1); assert.strictEqual(ber.perId.d6.berekendePunten, 250);
    assert.strictEqual(ber.perId.d1.rangInGroep, 2); assert.strictEqual(ber.perId.d1.berekendePunten, 245);
    assert.strictEqual(ber.perId.d3.rangInGroep, 3); assert.strictEqual(ber.perId.d3.berekendePunten, 240);
    assert.strictEqual(ber.perId.d2.berekendePunten, 250);
    assert.strictEqual(ber.perId.d7.totaalCs, 66000); assert.strictEqual(ber.perId.d7.berekendePunten, 245);
    assert.strictEqual(ber.perId.d8.rangInGroep, null); assert.strictEqual(ber.perId.d8.berekendePunten, null);
    var v = R.maakBekerVoorstellen(ber);
    assert.strictEqual(v.neptunus.reu.id, "d6");
    assert.strictEqual(v.neptunus.teef.id, "d2");
    assert.strictEqual(v.ceasar.id, "d5");
    assert.strictEqual(v.junior_spetter.id, "d4");
    assert.strictEqual(v.jongste_honden.id, "d4");
    // d2 (Open, Teef, CAC = 70 KCM + 250 punten = 320) wint Spetter op KCM-weging
    assert.strictEqual(v.spetter.id, "d2");
  });

  test("Ceasar: veteraan met een weigering komt niet in aanmerking", function () {
    var d = [hond("v1", 1, "Veteranen", "Reu"), hond("v2", 2, "Veteranen", "Teef")];
    var ber = R.berekenTijdenEnPunten(d, {
      v1: drie("30,00", "WEIGERING", "30,00"),
      v2: drie("40,00", "40,00", "40,00")
    }, []);
    assert.strictEqual(R.maakBekerVoorstellen(ber).ceasar.id, "v2");
    var alleen = R.berekenTijdenEnPunten([d[0]], { v1: drie("30,00", "WEIGERING", "30,00") }, []);
    assert.strictEqual(R.maakBekerVoorstellen(alleen).ceasar, null);
  });

  test("Special wisseltrofee: snelste Special, buiten mededinging telt niet", function () {
    var d = [
      hond("s1", 1, "Specials", "Reu"),
      hond("s2", 2, "Specials", "Teef", "GEEN", { buitenMededinging: true })
    ];
    var ber = R.berekenTijdenEnPunten(d, {
      s1: drie("33,00", "33,00", "33,00"),
      s2: drie("20,00", "20,00", "20,00")
    }, []);
    assert.strictEqual(R.maakBekerVoorstellen(ber).special_wissel.id, "s1");
  });

  test("Oldest colony: brevetteerde hond met hoogste KCM-bonus wint", function () {
    var d = [
      hond("o1", 1, "Open", "Reu", "U1", { huidigBrevet: "Brevet A" }),
      hond("o2", 2, "Open", "Teef", "BOB", { huidigBrevet: "Brevet B" }),
      hond("o3", 3, "Open", "Reu", "BOB", { huidigBrevet: "Geen" })
    ];
    var t = {
      o1: drie("30,00", "30,00", "30,00"),
      o2: drie("32,00", "32,00", "32,00"),
      o3: drie("25,00", "25,00", "25,00")
    };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(R.maakBekerVoorstellen(ber).oldest_colony.id, "o2");
  });

  test("Randgevallen: buiten mededinging, gelijke tijd op startnummer, veteraan met weigering", function () {
    var d = [
      hond("h1", 12, "Open", "Reu", "GEEN", { buitenMededinging: true }),
      hond("h2", 8, "Open", "Reu", "GEEN"),
      hond("h3", 4, "Open", "Reu", "GEEN"),
      hond("h4", 15, "Open", "Teef", "GEEN"),
      hond("h5", 20, "Veteranen", "Reu", "GEEN"),
      hond("h6", 21, "Veteranen", "Teef", "GEEN")
    ];
    var t = {
      h1: drie({ cs: 2500 }, { cs: 2500 }, { cs: 2500 }),
      h2: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }),
      h3: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }),
      h4: drie({ cs: 2900 }, { cs: 2900 }, { cs: 2900 }),
      h5: drie({ cs: 2000 }, { cs: 2000 }, { cs: 60000, weigering: true }),
      h6: drie({ cs: 3500 }, { cs: 3500 }, { cs: 3500 })
    };
    var res = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(res.perId.h1.rangInGroep, null);
    assert.strictEqual(res.perId.h1.berekendePunten, null);
    assert.strictEqual(res.perId.h3.rangInGroep, 1);
    assert.strictEqual(res.perId.h3.berekendePunten, 250);
    assert.strictEqual(res.perId.h2.rangInGroep, 2);
    assert.strictEqual(res.perId.h2.berekendePunten, 245);
    assert.strictEqual(res.perId.h4.rangInGroep, 1);
    assert.strictEqual(res.perId.h4.berekendePunten, 250);
    var v = R.maakBekerVoorstellen(res);
    assert.strictEqual(v.neptunus.reu.id, "h3");
    assert.strictEqual(v.neptunus.teef.id, "h4");
    assert.strictEqual(v.spetter.id, "h4");
    assert.strictEqual(v.ceasar.id, "h6");
  });

  function runAll() {
    var lijst = [], geslaagd = 0, mislukt = 0;
    tests.forEach(function (t) {
      try {
        t.fn();
        lijst.push({ naam: t.naam, ok: true });
        geslaagd++;
      } catch (e) {
        lijst.push({ naam: t.naam, ok: false, fout: e && e.message ? e.message : String(e) });
        mislukt++;
      }
    });
    return { geslaagd: geslaagd, mislukt: mislukt, lijst: lijst };
  }

  return { runAll: runAll };
});
