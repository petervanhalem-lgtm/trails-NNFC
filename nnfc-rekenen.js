(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.NNFCRekenen = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var BREVET_VOLGORDE = [
    "Geen",
    "Jeugdbrevet",
    "Brevet A",
    "Brevet B",
    "Brevet C",
    "Brevet D",
    "Brevet E",
    "Seaman Brevet"
  ];

  var KCM_PUNTEN = {
    "GEEN": 0,
    "BOB": 75,
    "CAC": 70,
    "Res. CAC": 65,
    "U1": 55,
    "U2": 50,
    "U3": 45,
    "U4": 40,
    "U": 35,
    "ZG": 25,
    "G": 15,
    "M": 10,
    "S": 5
  };

  // Namen die niet meer bestaan in het reglement 2026 (er is geen Trialsbrevet en geen Brevet F).
  var VEROUDERDE_BREVETTEN = ["trialsbrevet", "brevet f", "f"];

  function isVerouderdBrevet(val) {
    var l = String(val == null ? "" : val).trim().toLowerCase();
    return VEROUDERDE_BREVETTEN.indexOf(l) !== -1;
  }

  // Geeft de officiële naam terug, "Geen" bij leeg, en null bij een verouderde of onbekende naam
  // (zodat een scherm kan waarschuwen in plaats van iets te raden).
  function normaliseerBrevet(val) {
    var s = String(val == null ? "" : val).trim();
    if (!s) return "Geen";
    var lower = s.toLowerCase();

    if (isVerouderdBrevet(s)) return null;
    if (lower === "geen" || lower === "geen brevet" || lower === "-" || lower === "\u2014") return "Geen";
    if (lower === "jeugdbrevet" || lower === "jeugd") return "Jeugdbrevet";
    if (lower === "brevet a" || lower === "a") return "Brevet A";
    if (lower === "brevet b" || lower === "b") return "Brevet B";
    if (lower === "brevet c" || lower === "c") return "Brevet C";
    if (lower === "brevet d" || lower === "d") return "Brevet D";
    if (lower === "brevet e" || lower === "e") return "Brevet E";
    if (lower === "seaman brevet" || lower === "seaman") return "Seaman Brevet";

    for (var i = 0; i < BREVET_VOLGORDE.length; i++) {
      if (BREVET_VOLGORDE[i].toLowerCase() === lower) {
        return BREVET_VOLGORDE[i];
      }
    }
    return null;
  }

  function brevetIndex(val) {
    var genorm = normaliseerBrevet(val);
    var idx = BREVET_VOLGORDE.indexOf(genorm);
    return idx === -1 ? 0 : idx;
  }

  function vergelijkBrevet(a, b) {
    return brevetIndex(a) - brevetIndex(b);
  }

  // Zonder klasse (of buiten Jeugd) volgt na "Geen" direct "Brevet A".
  // Het Jeugdbrevet bestaat alleen voor de klasse Jeugd.
  function volgendBrevetNa(val, klasse) {
    var norm = normaliseerBrevet(val);
    var idx = BREVET_VOLGORDE.indexOf(norm);
    if (idx === -1) idx = 0; // onbekende naam: behandel als "Geen" (zie isBekendBrevet)
    norm = BREVET_VOLGORDE[idx];
    if (norm === "Geen") return String(klasse || "") === "Jeugd" ? "Jeugdbrevet" : "Brevet A";
    if (norm === "Jeugdbrevet") return "Brevet A";
    if (idx < BREVET_VOLGORDE.length - 1) return BREVET_VOLGORDE[idx + 1];
    return BREVET_VOLGORDE[BREVET_VOLGORDE.length - 1];
  }

  function isBekendBrevet(val) {
    var s = String(val == null ? "" : val).trim();
    if (!s) return true;
    return BREVET_VOLGORDE.indexOf(normaliseerBrevet(s)) !== -1;
  }

  function bepaalMinimaalVolgendBrevet(huidigBrevet, opvolgendBrevet, klasse) {
    var verwacht = volgendBrevetNa(huidigBrevet, klasse);
    var gekozen = normaliseerBrevet(opvolgendBrevet);
    if (!opvolgendBrevet || gekozen === "Geen") return verwacht;
    return vergelijkBrevet(gekozen, verwacht) < 0 ? verwacht : gekozen;
  }

  function normaliseerBekers(bron) {
    var lijst = [];
    if (Array.isArray(bron)) {
      lijst = bron;
    } else if (typeof bron === "string" && bron.trim() !== "") {
      lijst = bron.split(",").map(function (s) { return s.trim(); });
    } else if (bron && typeof bron === "object") {
      lijst = Object.keys(bron).map(function (k) { return bron[k]; });
    }
    var uniek = [];
    lijst.forEach(function (item) {
      var naam = String(item == null ? "" : item).trim();
      if (naam && uniek.indexOf(naam) === -1) {
        uniek.push(naam);
      }
    });
    return uniek;
  }

  function formatCs(cs) {
    if (typeof cs !== "number" || isNaN(cs) || cs < 0) return "";
    var totalCs = Math.round(cs);
    if (totalCs === 60000) return "WEIGERING";
    var minutes = Math.floor(totalCs / 6000);
    var remCs = totalCs % 6000;
    var seconds = Math.floor(remCs / 100);
    var hundredths = remCs % 100;
    var secStr = seconds < 10 ? "0" + seconds : String(seconds);
    var csStr = hundredths < 10 ? "0" + hundredths : String(hundredths);
    if (minutes > 0) {
      return minutes + ":" + secStr + "," + csStr;
    }
    return seconds + "," + csStr;
  }

  function parseTijdNaarCs(invoer) {
    if (invoer == null) return null;
    if (typeof invoer === "object") {
      if (invoer.weigering === true) return 60000;
      if (typeof invoer.cs === "number" && !isNaN(invoer.cs)) {
        var cObj = Math.round(invoer.cs);
        if (cObj < 0 || cObj > 60000) return null;
        return cObj;
      }
      if (invoer.tekst != null) return parseTijdNaarCs(invoer.tekst);
      return null;
    }

    var raw = String(invoer).trim();
    if (!raw || raw === "\u2014") return null;

    var upper = raw.toUpperCase();
    if (upper === "W" || upper === "WEIGERING" || upper === "WEIG" || upper === "DNF") {
      return 60000;
    }

    var s = raw.replace(/\s+/g, "");
    if (/[,.]\d{3,}/.test(s)) return null;

    var min = 0;
    var secPart = s;
    if (s.indexOf(":") !== -1) {
      var parts = s.split(":");
      if (parts.length !== 2) return null;
      if (!/^\d+$/.test(parts[0])) return null;
      min = parseInt(parts[0], 10);
      secPart = parts[1];
    }

    if (!/^\d+(?:[,.]\d{1,2})?$/.test(secPart)) return null;
    if (min === 0 && /^\d+$/.test(secPart)) {
      var rawInt = parseInt(secPart, 10);
      if (rawInt === 60000) return 60000;
      if (rawInt > 60000) return null;
      if (rawInt >= 1000) return rawInt;
    }

    var normSec = secPart.replace(",", ".");
    var secNum = parseFloat(normSec);
    if (isNaN(secNum) || secNum < 0) return null;
    var cs = min * 6000 + Math.round(secNum * 100);
    if (cs < 0 || cs > 60000) return null;
    return cs;
  }

  // Voor een live voorbeeld naast een invoerveld.
  // Afspraak: alleen cijfers van 1000 tot en met 60000 zijn honderdsten (8345 = 1:23,45);
  // lagere getallen zijn seconden (83 = 1:23,00). Met komma/punt of dubbele punt altijd expliciet.
  function beschrijfTijdInvoer(invoer) {
    var raw = String(invoer == null ? "" : invoer).trim();
    if (!raw) return { ok: true, leeg: true, cs: null, tekst: "", uitleg: "" };
    var cs = parseTijdNaarCs(raw);
    if (cs == null) {
      return { ok: false, leeg: false, cs: null, tekst: "", uitleg: "Ongeldig. Gebruik bijv. 83,45 of 1:23,45 (maximaal 10:00,00)." };
    }
    return { ok: true, leeg: false, cs: cs, tekst: formatCs(cs), uitleg: cs === 60000 ? "Weigering (600,00 s)" : "= " + formatCs(cs) };
  }

  function normaliseerOefeningWaarde(val) {
    if (val == null || val === "") return null;
    var cs = parseTijdNaarCs(val);
    if (cs == null) return null;
    return {
      cs: cs,
      tekst: formatCs(cs),
      weigering: cs === 60000
    };
  }

  function leesRegistratiesVoorJaar(jaar) {
    var out = [];
    if (!jaar) return out;
    var sleutels = [
      "nnfc_registraties_" + jaar,
      "nnfc_klokker_registraties_" + jaar,
      "nnfc_wachtrij_" + jaar
    ];
    for (var i = 0; i < sleutels.length; i++) {
      try {
        var raw = localStorage.getItem(sleutels[i]);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          out = out.concat(parsed);
        } else if (parsed && typeof parsed === "object") {
          Object.keys(parsed).forEach(function (k) {
            out.push(parsed[k]);
          });
        }
      } catch (e) {}
    }
    for (var b = 1; b <= 5; b++) {
      try {
        var rawOutbox = localStorage.getItem("nnfc_klokker_outbox_" + jaar + "_" + b);
        if (!rawOutbox) continue;
        var wachtrij = JSON.parse(rawOutbox);
        if (!Array.isArray(wachtrij)) continue;
        wachtrij.forEach(function (entry) {
          if (entry && entry.pad === "registraties" && entry.data) out.push(entry.data);
        });
      } catch (e) {}
    }
    return out;
  }

  function combineerTafelMetRegistraties(deelnemers, tafelData, registraties) {
    var basis = {};
    if (tafelData && typeof tafelData === "object") {
      Object.keys(tafelData).forEach(function (id) {
        var item = tafelData[id] || {};
        basis[id] = {
          basisPunten: item.basisPunten != null ? item.basisPunten : "",
          basisStatus: item.basisStatus || "Open",
          tijdA: normaliseerOefeningWaarde(item.tijdA),
          tijdB: normaliseerOefeningWaarde(item.tijdB),
          tijdC: normaliseerOefeningWaarde(item.tijdC),
          brevetUitslag: item.brevetUitslag || "Nog niet gezwommen",
          brevetOpmerking: item.brevetOpmerking || "",
          rtKandidaat: !!item.rtKandidaat,
          rtRang: item.rtRang || "",
          bekers: normaliseerBekers(item.bekers)
        };
      });
    }

    var deelnemerById = {};
    var deelnemerByNr = {};
    (deelnemers || []).forEach(function (h) {
      if (!h) return;
      deelnemerById[String(h.id)] = h;
      if (h.startnummer != null && h.startnummer !== "") {
        deelnemerByNr[String(h.startnummer)] = h;
      }
    });

    var regs = Array.isArray(registraties) ? registraties.slice() : [];
    regs.sort(function (a, b) {
      var tA = Date.parse(a && (a.timestamp || a.tijdstip || a.updatedAt || a.createdAt) || 0) || 0;
      var tB = Date.parse(b && (b.timestamp || b.tijdstip || b.updatedAt || b.createdAt) || 0) || 0;
      if (tA !== tB) return tA - tB;
      var sA = typeof (a && a.seq) === "number" ? a.seq : 0;
      var sB = typeof (b && b.seq) === "number" ? b.seq : 0;
      return sA - sB;
    });

    regs.forEach(function (reg) {
      if (!reg || typeof reg !== "object") return;
      var h = null;
      if (reg.deelnemerId && deelnemerById[String(reg.deelnemerId)]) {
        h = deelnemerById[String(reg.deelnemerId)];
      } else if (reg.hondId && deelnemerById[String(reg.hondId)]) {
        h = deelnemerById[String(reg.hondId)];
      } else if (reg.startnummer != null && deelnemerByNr[String(reg.startnummer)]) {
        h = deelnemerByNr[String(reg.startnummer)];
      } else if (reg.nr != null && deelnemerByNr[String(reg.nr)]) {
        h = deelnemerByNr[String(reg.nr)];
      }
      if (!h) return;

      var id = String(h.id);
      if (!basis[id]) {
        basis[id] = {
          basisPunten: "",
          basisStatus: "Open",
          tijdA: null,
          tijdB: null,
          tijdC: null,
          brevetUitslag: "Nog niet gezwommen",
          brevetOpmerking: "",
          rtKandidaat: false,
          rtRang: "",
          bekers: []
        };
      }

      var oefRaw = String(reg.oefening || reg.onderdeel || reg.oef || "").trim().toUpperCase();
      if (oefRaw === "BREVET") {
        // Het klokkersscherm stuurt voor de brevetoefeningen (E t/m J) oefening "BREVET" mee.
        basis[id].brevetUitslag = reg.type === "BREVET_OK" ? "Geslaagd" : "Niet geslaagd";
        return;
      }
      var veld = null;
      if (oefRaw === "A" || oefRaw === "TIJDA" || oefRaw === "OEFA") veld = "tijdA";
      else if (oefRaw === "B" || oefRaw === "TIJDB" || oefRaw === "OEFB") veld = "tijdB";
      else if (oefRaw === "C" || oefRaw === "TIJDC" || oefRaw === "OEFC") veld = "tijdC";
      if (!veld) return;

      var tijdBron = reg.tijd != null ? reg.tijd : (reg.cs != null ? reg.cs : (reg.tijdCs != null ? reg.tijdCs : reg.waarde));
      if (reg.weigering === true) tijdBron = 60000;
      var parsedOef = normaliseerOefeningWaarde(tijdBron);
      if (parsedOef) {
        basis[id][veld] = parsedOef;
      }
    });

    return basis;
  }

  function groepsSleutelVoorDeelnemer(h) {
    var klasse = String((h && h.klasse) || "Open");
    var geslacht = String((h && h.geslacht) || "");
    if (klasse === "Open") {
      return "Open|" + (geslacht || "Onbekend");
    }
    return klasse;
  }

  function besteOpSpetter(rijen, filterFn) {
    var kandidaten = (rijen || [])
      .filter(function (r) {
        if (!r || !r.rangInGroep || !r.deelnemer) return false;
        if (r.deelnemer.buitenMededinging) return false;
        return typeof filterFn === "function" ? !!filterFn(r) : true;
      })
      .map(function (r) {
        var kcmNaam = String(r.deelnemer.kcm || "GEEN");
        var kcmBonus = Object.prototype.hasOwnProperty.call(KCM_PUNTEN, kcmNaam)
          ? KCM_PUNTEN[kcmNaam]
          : (KCM_PUNTEN[kcmNaam.toUpperCase()] || 0);
        var basisP = typeof r.berekendePunten === "number" ? r.berekendePunten : 0;
        return {
          rij: r,
          totaalPunten: basisP + kcmBonus,
          totaalCs: typeof r.totaalCs === "number" ? r.totaalCs : 999999999,
          startnr: r.deelnemer.startnummer != null ? r.deelnemer.startnummer : 999999
        };
      })
      .sort(function (a, b) {
        if (b.totaalPunten !== a.totaalPunten) return b.totaalPunten - a.totaalPunten;
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return a.startnr - b.startnr;
      });

    return kandidaten.length ? kandidaten[0].rij.deelnemer : null;
  }

  function maakBekerVoorstellen(berekening) {
    var rijen = (berekening && Array.isArray(berekening.rijen)) ? berekening.rijen : [];

    var completeRijen = rijen.filter(function (r) {
      return r && r.deelnemer && !r.deelnemer.buitenMededinging && typeof r.totaalCs === "number";
    });

    var openReuen = completeRijen
      .filter(function (r) { return r.deelnemer.klasse === "Open" && r.deelnemer.geslacht === "Reu"; })
      .sort(function (a, b) {
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return (a.deelnemer.startnummer || 999999) - (b.deelnemer.startnummer || 999999);
      });

    var openTeven = completeRijen
      .filter(function (r) { return r.deelnemer.klasse === "Open" && r.deelnemer.geslacht === "Teef"; })
      .sort(function (a, b) {
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return (a.deelnemer.startnummer || 999999) - (b.deelnemer.startnummer || 999999);
      });

    var neptunusFinalisten = {
      reu: openReuen.length ? openReuen[0].deelnemer : null,
      teef: openTeven.length ? openTeven[0].deelnemer : null
    };

    var veteranen = completeRijen
      .filter(function (r) {
        return r.deelnemer.klasse === "Veteranen" && r.aCs !== 60000 && r.bCs !== 60000 && r.cCs !== 60000;
      })
      .sort(function (a, b) {
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return (a.deelnemer.startnummer || 999999) - (b.deelnemer.startnummer || 999999);
      });

    var jeugdSnelste = completeRijen
      .filter(function (r) { return r.deelnemer.klasse === "Jeugd"; })
      .sort(function (a, b) {
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return (a.deelnemer.startnummer || 999999) - (b.deelnemer.startnummer || 999999);
      });

    var specials = completeRijen
      .filter(function (r) {
        var kl = String(r.deelnemer.klasse || "");
        return kl === "Specials" || kl === "Special";
      })
      .sort(function (a, b) {
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return (a.deelnemer.startnummer || 999999) - (b.deelnemer.startnummer || 999999);
      });

    var juniorSpetter = besteOpSpetter(rijen, function (r) {
      return r.deelnemer.klasse === "Jeugd";
    });

    var spetter = besteOpSpetter(rijen, function (r) {
      return r.deelnemer.klasse === "Open";
    });

    var brevetHouders = rijen
      .filter(function (r) {
        if (!r || !r.deelnemer || r.deelnemer.buitenMededinging) return false;
        var br = normaliseerBrevet(r.deelnemer.huidigBrevet);
        return br !== "Geen";
      })
      .map(function (r) {
        var kcmNaam = String(r.deelnemer.kcm || "GEEN");
        var kcmBonus = Object.prototype.hasOwnProperty.call(KCM_PUNTEN, kcmNaam)
          ? KCM_PUNTEN[kcmNaam]
          : (KCM_PUNTEN[kcmNaam.toUpperCase()] || 0);
        return {
          deelnemer: r.deelnemer,
          kcmBonus: kcmBonus,
          totaalCs: typeof r.totaalCs === "number" ? r.totaalCs : 999999999,
          startnr: r.deelnemer.startnummer != null ? r.deelnemer.startnummer : 999999
        };
      })
      .sort(function (a, b) {
        if (b.kcmBonus !== a.kcmBonus) return b.kcmBonus - a.kcmBonus;
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        return a.startnr - b.startnr;
      });

    return {
      neptunus: neptunusFinalisten,
      ceasar: veteranen.length ? veteranen[0].deelnemer : null,
      junior_spetter: juniorSpetter,
      spetter: spetter,
      oldest_colony: brevetHouders.length ? brevetHouders[0].deelnemer : null,
      special_wissel: specials.length ? specials[0].deelnemer : null,
      jongste_honden: jeugdSnelste.length ? jeugdSnelste[0].deelnemer : null
    };
  }

  function berekenTijdenEnPunten(deelnemers, tafelData, registraties) {
    var lijst = Array.isArray(deelnemers) ? deelnemers : [];
    var gecombineerdTafel = combineerTafelMetRegistraties(lijst, tafelData, registraties);
    var perId = {};
    var rijen = [];

    lijst.forEach(function (h) {
      if (!h || !h.id) return;
      var id = String(h.id);
      var td = gecombineerdTafel[id] || {
        basisPunten: "",
        basisStatus: "Open",
        tijdA: null,
        tijdB: null,
        tijdC: null,
        brevetUitslag: "Nog niet gezwommen",
        brevetOpmerking: "",
        rtKandidaat: false,
        rtRang: "",
        bekers: []
      };

      var aObj = normaliseerOefeningWaarde(td.tijdA);
      var bObj = normaliseerOefeningWaarde(td.tijdB);
      var cObj = normaliseerOefeningWaarde(td.tijdC);

      var aCs = aObj ? aObj.cs : null;
      var bCs = bObj ? bObj.cs : null;
      var cCs = cObj ? cObj.cs : null;

      var compleet = (aCs != null && bCs != null && cCs != null);
      var totaalCs = compleet ? (aCs + bCs + cCs) : null;
      var totaalTekst = compleet ? formatCs(totaalCs) : "";
      var groep = groepsSleutelVoorDeelnemer(h);

      var rij = {
        id: id,
        deelnemer: h,
        tafel: td,
        aCs: aCs,
        bCs: bCs,
        cCs: cCs,
        compleet: compleet,
        totaalCs: totaalCs,
        totaalTekst: totaalTekst,
        groep: groep,
        rangInGroep: null,
        berekendePunten: null
      };

      perId[id] = rij;
      rijen.push(rij);
    });

    var groepen = {};
    rijen.forEach(function (r) {
      if (!r.compleet || r.deelnemer.buitenMededinging) return;
      if (!groepen[r.groep]) groepen[r.groep] = [];
      groepen[r.groep].push(r);
    });

    Object.keys(groepen).forEach(function (gKey) {
      var grp = groepen[gKey].slice().sort(function (a, b) {
        if (a.totaalCs !== b.totaalCs) return a.totaalCs - b.totaalCs;
        var nrA = a.deelnemer.startnummer != null ? a.deelnemer.startnummer : 999999;
        var nrB = b.deelnemer.startnummer != null ? b.deelnemer.startnummer : 999999;
        return nrA - nrB;
      });

      grp.forEach(function (r, idx) {
        var rang = idx + 1;
        r.rangInGroep = rang;
        var punten = 250 - (rang - 1) * 5;
        r.berekendePunten = punten < 0 ? 0 : punten;
      });
    });

    return {
      rijen: rijen,
      perId: perId,
      tafel: gecombineerdTafel
    };
  }

  return {
    VERSIE: "geconsolideerd",
    BREVET_VOLGORDE: BREVET_VOLGORDE,
    isBekendBrevet: isBekendBrevet,
    isVerouderdBrevet: isVerouderdBrevet,
    beschrijfTijdInvoer: beschrijfTijdInvoer,
    KCM_PUNTEN: KCM_PUNTEN,
    normaliseerBrevet: normaliseerBrevet,
    vergelijkBrevet: vergelijkBrevet,
    volgendBrevetNa: volgendBrevetNa,
    bepaalMinimaalVolgendBrevet: bepaalMinimaalVolgendBrevet,
    normaliseerBekers: normaliseerBekers,
    formatCs: formatCs,
    parseTijdNaarCs: parseTijdNaarCs,
    leesRegistratiesVoorJaar: leesRegistratiesVoorJaar,
    combineerTafelMetRegistraties: combineerTafelMetRegistraties,
    besteOpSpetter: besteOpSpetter,
    maakBekerVoorstellen: maakBekerVoorstellen,
    berekenTijdenEnPunten: berekenTijdenEnPunten
  };
});
```[cite: 9]

### 2. `test-rekenen.js`

```javascript
/* NNFC Waterwerk – tests voor nnfc-rekenen.js
 * Draaien:   node test-rekenen.js
 * In de browser: open browser-test.html (laadt dit bestand en de module).
 * Alle verwachte uitkomsten zijn met de hand uit het reglement (2.15, 2.16, 2.17) nagerekend. */
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    var assert = require("assert");
    var api = factory(assert, require("./nnfc-rekenen.js"), true);
    module.exports = api;
    if (require.main === module) {
      var res = api.runAll();
      res.lijst.forEach(function (r) { console.log((r.ok ? "OK   " : "FOUT ") + r.naam + (r.ok ? "" : "\n     " + r.fout)); });
      console.log("\n" + res.geslaagd + " geslaagd, " + res.mislukt + " mislukt");
      process.exit(res.mislukt ? 1 : 0);
    }
  } else {
    var shim = {
      strictEqual: function (a, b, m) { if (a !== b) throw new Error((m || "strictEqual") + ": verwacht " + JSON.stringify(b) + ", kreeg " + JSON.stringify(a)); },
      deepStrictEqual: function (a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || "deepStrictEqual") + ": verwacht " + JSON.stringify(b) + ", kreeg " + JSON.stringify(a)); }
    };
    root.NNFCTests = factory(shim, root.NNFCRekenen, false);
  }
})(typeof self !== "undefined" ? self : this, function (assert, R, isNode) {
  "use strict";

  function hond(id, nr, klasse, geslacht, kcm, extra) {
    var h = { id: id, startnummer: nr, roepnaam: id, klasse: klasse, geslacht: geslacht, kcm: kcm || "GEEN", huidigBrevet: "Geen", buitenMededinging: false };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }
  function drie(a, b, c) { return { tijdA: a, tijdB: b, tijdC: c }; }
  var tests = [];
  function test(naam, fn) { tests.push({ naam: naam, fn: fn }); }

  // ---------- 1. Brevetten ----------
  test("Brevetvolgorde: Geen, Jeugdbrevet, A t/m E, Seaman", function () {
    assert.deepStrictEqual(R.BREVET_VOLGORDE, ["Geen", "Jeugdbrevet", "Brevet A", "Brevet B", "Brevet C", "Brevet D", "Brevet E", "Seaman Brevet"]);
  });
  test("Volgend brevet is klasse-afhankelijk", function () {
    assert.strictEqual(R.volgendBrevetNa("Geen", "Jeugd"), "Jeugdbrevet");
    assert.strictEqual(R.volgendBrevetNa("Geen", "Open"), "Brevet A");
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
    assert.strictEqual(R.parseTijdNaarCs("8345"), 8345);   // afspraak: cijfers vanaf 1000 zijn honderdsten
    assert.strictEqual(R.parseTijdNaarCs("60000"), 60000);
    assert.strictEqual(R.parseTijdNaarCs("WEIGERING"), 60000);
    assert.strictEqual(R.parseTijdNaarCs("w"), 60000);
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
    assert.strictEqual(R.formatCs(3000), "30,00");
    assert.strictEqual(R.formatCs(60000), "WEIGERING");
    assert.strictEqual(R.beschrijfTijdInvoer("1:23,45").tekst, "1:23,45");
    assert.strictEqual(R.beschrijfTijdInvoer("83,456").ok, false);
    assert.strictEqual(R.beschrijfTijdInvoer("").leeg, true);
    assert.strictEqual(R.beschrijfTijdInvoer("w").uitleg, "Weigering (600,00 s)");
  });

  // ---------- 3. Rangschikking en punten ----------
  test("Alleen complete honden krijgen plek en punten; buiten mededinging telt niet mee", function () {
    var d = [hond("a", 1, "Open", "Reu"), hond("b", 2, "Open", "Reu"), hond("c", 3, "Open", "Reu", "GEEN", { buitenMededinging: true })];
    var t = { a: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }), b: drie({ cs: 2000 }, { cs: 2000 }, null), c: drie({ cs: 2000 }, { cs: 2000 }, { cs: 2000 }) };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.a.rangInGroep, 1);
    assert.strictEqual(ber.perId.a.berekendePunten, 250);
    assert.strictEqual(ber.perId.b.rangInGroep, null);
    assert.strictEqual(ber.perId.b.berekendePunten, null);
    assert.strictEqual(ber.perId.c.rangInGroep, null);
  });
  test("Open wordt apart per geslacht gerangschikt (2.14.2)", function () {
    var d = [hond("r", 1, "Open", "Reu"), hond("t", 2, "Open", "Teef")];
    var t = { r: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }), t: drie({ cs: 4000 }, { cs: 4000 }, { cs: 4000 }) };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.r.berekendePunten, 250);
    assert.strictEqual(ber.perId.t.berekendePunten, 250);
  });
  test("Weigering telt als 600 s per oefening", function () {
    var d = [hond("w", 1, "Open", "Teef")];
    var ber = R.berekenTijdenEnPunten(d, { w: drie({ cs: 3000 }, { weigering: true, cs: 60000 }, { cs: 3000 }) }, []);
    assert.strictEqual(ber.perId.w.bCs, 60000);
    assert.strictEqual(ber.perId.w.totaalCs, 66000);
  });
  test("Gelijke tijd: plaats op startnummer (nog geen besluit commissie)", function () {
    var d = [hond("x", 5, "Jeugd", "Reu"), hond("y", 3, "Jeugd", "Reu")];
    var t = { x: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }), y: drie({ cs: 3000 }, { cs: 3000 }, { cs: 3000 }) };
    var ber = R.berekenTijdenEnPunten(d, t, []);
    assert.strictEqual(ber.perId.y.rangInGroep, 1);
    assert.strictEqual(ber.perId.x.rangInGroep, 2);
  });
  test("Punten per plek: 250, 245, ... en ondergrens 0 vanaf plek 52", function () {
    var d = [], t = {};
    for (var i = 1; i <= 52; i++) { d.push(hond("h" + i, i, "Jeugd", "Reu")); t["h" + i] = drie({ cs: 1000 + i }, { cs: 1000 + i }, { cs: 1000 + i }); }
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
      } finally { global.localStorage = oud; }
    });
  }

  // ---------- 5. Bekers ----------
  test("Meerdere bekers per hond zonder dubbelen", function () {
    assert.deepStrictEqual(R.normaliseerBekers(["Neptunus-finale", "Spetter", "Spetter"]), ["Neptunus-finale", "Spetter"]);
    assert.deepStrictEqual(R.normaliseerBekers("Spetter, Ceasar"), ["Spetter", "Ceasar"]);
  });
  test("Bekers: kleine set (Jeugd, Open) met KCM", function () {
    var d = [hond("j1", 12, "Jeugd", "Teef"), hond("j2", 14, "Jeugd", "Reu", "BOB"),
             hond("r1", 26, "Open", "Reu"), hond("r2", 28, "Open", "Reu", "BOB"), hond("t1", 22, "Open", "Teef")];
    var t = { j1: drie("30,00", "30,00", "30,00"), j2: drie("35,00", "35,00", "35,00"),
              r1: drie("30,00", "30,00", "30,00"), r2: drie("31,00", "31,00", "31,00"), t1: drie("29,00", "29,00", "29,00") };
    var v = R.maakBekerVoorstellen(R.berekenTijdenEnPunten(d, t, []));
    assert.strictEqual(v.jongste_honden.id, "j1");
    assert.strictEqual(v.junior_spetter.id, "j2");
    assert.strictEqual(v.spetter.id, "r2");
    assert.strictEqual(v.neptunus.reu.id, "r1");
    assert.strictEqual(v.neptunus.teef.id, "t1");
  });
  test("Bekers: uitgebreide set met gelijke tijden, weigering en onvolledige hond", function () {
    var d = [
      hond("d1", 1, "Open", "Reu", "GEEN"), hond("d2", 2, "Open", "Teef", "CAC"), hond("d3", 3, "Open", "Reu", "BOB"),
      hond("d4", 4, "Jeugd", "Teef", "U1"), hond("d5", 5, "Veteranen", "Reu"), hond("d6", 6, "Open", "Reu"),
      hond("d7", 7, "Open", "Teef"), hond("d8", 8, "Open", "Reu", "BOB")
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
    assert.strictEqual(v.spetter.id, "d2");
  });
  test("Ceasar: veteraan met een weigering komt niet in aanmerking", function () {
    var d = [hond("v1", 1, "Veteranen", "Reu"), hond("v2", 2, "Veteranen", "Teef")];
    var ber = R.berekenTijdenEnPunten(d, { v1: drie("30,00", "WEIGERING", "30,00"), v2: drie("40,00", "40,00", "40,00") }, []);
    assert.strictEqual(R.maakBekerVoorstellen(ber).ceasar.id, "v2");
    var alleen = R.berekenTijdenEnPunten([d[0]], { v1: drie("30,00", "WEIGERING", "30,00") }, []);
    assert.strictEqual(R.maakBekerVoorstellen(alleen).ceasar, null);
  });
  test("Special wisseltrofee: snelste Special, buiten mededinging telt niet", function () {
    var d = [hond("s1", 1, "Specials", "Reu"), hond("s2", 2, "Specials", "Teef", "GEEN", { buitenMededinging: true })];
    var ber = R.berekenTijdenEnPunten(d, { s1: drie("33,00", "33,00", "33,00"), s2: drie("20,00", "20,00", "20,00") }, []);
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

  // ---------- 6. Samengevoegd uit de eigen test-rekenen.js ----------
  test("Eigen test: tijdparser (honderdsten) en weergave", function () {
    assert.strictEqual(R.parseTijdNaarCs("8345"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("12345"), 12345);
    assert.strictEqual(R.parseTijdNaarCs("1:23,45"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("83,45"), 8345);
    assert.strictEqual(R.parseTijdNaarCs("W"), 60000);
    assert.strictEqual(R.parseTijdNaarCs("dnf"), 60000);
    assert.strictEqual(R.formatCs(8345), "1:23,45");
    assert.strictEqual(R.formatCs(12345), "2:03,45");
  });
  test("Eigen test: brevetvervolg per klasse", function () {
    assert.strictEqual(R.volgendBrevetNa("Geen", "Jeugd"), "Jeugdbrevet");
    assert.strictEqual(R.volgendBrevetNa("Geen", "Open"), "Brevet A");
    assert.strictEqual(R.volgendBrevetNa("Geen", "Veteranen"), "Brevet A");
    assert.strictEqual(R.volgendBrevetNa("Brevet A", "Open"), "Brevet B");
    assert.strictEqual(R.volgendBrevetNa("Brevet E", "Open"), "Seaman Brevet");
  });
  test("Eigen test: randgevallen (buiten mededinging, gelijke tijd op startnummer, veteraan met weigering)", function () {
    var d = [
      { id: "h1", startnummer: 12, roepnaam: "Max", geslacht: "Reu", klasse: "Open", buitenMededinging: true },
      { id: "h2", startnummer: 8, roepnaam: "Bram", geslacht: "Reu", klasse: "Open", buitenMededinging: false },
      { id: "h3", startnummer: 4, roepnaam: "Sam", geslacht: "Reu", klasse: "Open", buitenMededinging: false },
      { id: "h4", startnummer: 15, roepnaam: "Luna", geslacht: "Teef", klasse: "Open", buitenMededinging: false },
      { id: "h5", startnummer: 20, roepnaam: "Rex", geslacht: "Reu", klasse: "Veteranen", buitenMededinging: false },
      { id: "h6", startnummer: 21, roepnaam: "Bella", geslacht: "Teef", klasse: "Veteranen", buitenMededinging: false }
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

  function runAll() {
    var lijst = [], geslaagd = 0, mislukt = 0;
    tests.forEach(function (t) {
      try { t.fn(); lijst.push({ naam: t.naam, ok: true }); geslaagd++; }
      catch (e) { lijst.push({ naam: t.naam, ok: false, fout: e && e.message ? e.message : String(e) }); mislukt++; }
    });
    return { geslaagd: geslaagd, mislukt: mislukt, lijst: lijst };
  }
  return { runAll: runAll };
});
```[cite: 7]

### 3. `browser-test.html`

```html
<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Testdashboard – NNFC Rekenen</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;max-width:920px;margin:24px auto;padding:0 16px;background:#f4f7f9;color:#102a38}
  .card{background:#fff;border:1px solid #cbd8e0;border-radius:12px;padding:16px;margin-bottom:14px}
  .ok{color:#157347;font-weight:700}.fail{color:#b02a37;font-weight:700}
  li{margin:4px 0}.fout{color:#b02a37;font-size:13px}
  button{background:#0b6e8f;color:#fff;border:none;border-radius:8px;padding:9px 14px;font-weight:600;cursor:pointer}
</style>
</head>
<body>
  <h1>Testdashboard – NNFC Rekenen</h1>
  <div class="card">
    <p>Draait <code>test-rekenen.js</code> op <code>nnfc-rekenen.js</code> in je browser. Dezelfde tests draaien met <code>node test-rekenen.js</code>.</p>
    <button type="button" id="btnRun">Draai tests opnieuw</button>
  </div>
  <div class="card"><h2>Resultaten</h2><div id="output"></div></div>
<script src="nnfc-rekenen.js"></script>
<script src="test-rekenen.js"></script>
<script>
(function () {
  function toon() {
    var res = window.NNFCTests.runAll();
    var out = document.getElementById("output");
    out.textContent = "";
    var kop = document.createElement("div");
    kop.className = res.mislukt ? "fail" : "ok";
    kop.textContent = res.mislukt ? (res.mislukt + " test(s) mislukt, " + res.geslaagd + " geslaagd") : ("Alle " + res.geslaagd + " tests geslaagd");
    out.appendChild(kop);
    var ul = document.createElement("ul");
    res.lijst.forEach(function (r) {
      var li = document.createElement("li");
      li.textContent = (r.ok ? "\u2713 " : "\u2717 ") + r.naam;
      if (!r.ok) { var f = document.createElement("div"); f.className = "fout"; f.textContent = r.fout; li.appendChild(f); }
      ul.appendChild(li);
    });
    out.appendChild(ul);
  }
  document.getElementById("btnRun").addEventListener("click", toon);
  toon();
})();
</script>
</body>
</html>
