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
