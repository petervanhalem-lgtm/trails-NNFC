(function (global) {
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

  var VEROUDERDE_BREVETTEN = ["trialsbrevet", "brevet f", "f"];

  function isVerouderdBrevet(waarde) {
    var s = String(waarde == null ? "" : waarde).trim().toLowerCase();
    return VEROUDERDE_BREVETTEN.indexOf(s) !== -1;
  }

  function normaliseerBrevet(waarde) {
    if (waarde == null) return "Geen";
    var s = String(waarde).trim();
    if (!s || /^geen$/i.test(s) || s === "—" || s === "-") return "Geen";

    if (isVerouderdBrevet(s)) return null;

    if (/^jeugd\s*brevet$/i.test(s)) return "Jeugdbrevet";
    if (/^seaman(?:\s*brevet)?$/i.test(s)) return "Seaman Brevet";

    var match = s.match(/^(?:brevet\s*)?([a-e])$/i);
    if (match) {
      return "Brevet " + match[1].toUpperCase();
    }

    var exact = BREVET_VOLGORDE.find(function (b) {
      return b.toLowerCase() === s.toLowerCase();
    });
    return exact || null;
  }

  function brevetIndex(waarde) {
    var norm = normaliseerBrevet(waarde);
    if (!norm) return 999;
    var idx = BREVET_VOLGORDE.indexOf(norm);
    return idx === -1 ? 999 : idx;
  }

  function vergelijkBrevet(a, b) {
    var ia = brevetIndex(a);
    var ib = brevetIndex(b);
    if (ia !== ib) return ia - ib;
    return String(normaliseerBrevet(a) || a || "").localeCompare(
      String(normaliseerBrevet(b) || b || ""),
      "nl"
    );
  }

  function volgendBrevetNa(huidigBrevet, klasse) {
    var norm = normaliseerBrevet(huidigBrevet);
    if (!norm || norm === "Geen") {
      return String(klasse || "").trim() === "Jeugd" ? "Jeugdbrevet" : "Brevet A";
    }
    var idx = BREVET_VOLGORDE.indexOf(norm);
    if (idx === -1) {
      return String(klasse || "").trim() === "Jeugd" ? "Jeugdbrevet" : "Brevet A";
    }
    if (idx + 1 < BREVET_VOLGORDE.length) return BREVET_VOLGORDE[idx + 1];
    return BREVET_VOLGORDE[BREVET_VOLGORDE.length - 1];
  }

  function parseTijdNaarCs(val) {
    if (val == null || val === "") return null;
    if (typeof val === "number") {
      return isFinite(val) && val > 0 ? Math.round(val) : null;
    }
    if (typeof val === "object") {
      if (val.weigering) return 60000;
      if (typeof val.cs === "number" && isFinite(val.cs) && val.cs > 0) {
        return Math.round(val.cs);
      }
      if (val.tekst) return parseTijdNaarCs(val.tekst);
      return null;
    }
    var s = String(val).trim();
    if (!s || s === "—" || s === "-") return null;
    if (/^(?:w|weigering|dnf)$/i.test(s)) return 60000;

    var mmSsCc = s.match(/^(\d+):(\d{1,2})[,.](\d{1,2})$/);
    if (mmSsCc) {
      var min = parseInt(mmSsCc[1], 10);
      var sec = parseInt(mmSsCc[2], 10);
      var honderd = parseInt(mmSsCc[3].padEnd(2, "0").slice(0, 2), 10);
      if (sec > 59) return null;
      return min * 6000 + sec * 100 + honderd;
    }

    var ssCc = s.match(/^(\d+)[,.](\d{1,2})$/);
    if (ssCc) {
      var secOnly = parseInt(ssCc[1], 10);
      var honderdOnly = parseInt(ssCc[2].padEnd(2, "0").slice(0, 2), 10);
      return secOnly * 100 + honderdOnly;
    }

    // Alle cijfers zonder scheidingsteken zijn totale honderdsten (cs)
    if (/^\d+$/.test(s)) {
      var csDirect = parseInt(s, 10);
      return csDirect > 0 ? csDirect : null;
    }

    return null;
  }

  function formatCs(cs) {
    if (cs == null || !isFinite(cs) || cs < 0) return "—";
    var totaalCs = Math.round(cs);
    var m = Math.floor(totaalCs / 6000);
    var sec = Math.floor((totaalCs % 6000) / 100);
    var h = totaalCs % 100;
    var sPad = sec < 10 ? "0" + sec : String(sec);
    var hPad = h < 10 ? "0" + h : String(h);
    return m > 0 ? m + ":" + sPad + "," + hPad : sec + "," + hPad;
  }

  function normaliseerBekers(waarde) {
    var lijst = [];
    if (Array.isArray(waarde)) {
      waarde.forEach(function (item) {
        var s = String(item == null ? "" : item).trim();
        if (s && lijst.indexOf(s) === -1) lijst.push(s);
      });
    } else if (typeof waarde === "string") {
      waarde.split(",").forEach(function (deel) {
        var s = String(deel || "").trim();
        if (s && lijst.indexOf(s) === -1) lijst.push(s);
      });
    }
    return lijst;
  }

  function leesRegistratiesVoorJaar(jaar, storage) {
    var st = storage || global.localStorage || null;
    var items = [];
    if (!st) return items;
    for (var b = 1; b <= 5; b++) {
      var outboxKey = "nnfc_klokker_outbox_" + jaar + "_" + b;
      try {
        var raw = JSON.parse(st.getItem(outboxKey)) || [];
        if (Array.isArray(raw)) {
          raw.forEach(function (entry) {
            if (entry && entry.pad === "registraties" && entry.data) {
              items.push(entry.data);
            }
          });
        }
      } catch (e) {}
    }
    return items;
  }

  function pasKlokkerRegistratiesToeOpTafel(deelnemers, tafelData, registraties) {
    var outTafel = {};
    Object.keys(tafelData || {}).forEach(function (id) {
      outTafel[id] = Object.assign({}, tafelData[id]);
    });

    var lijst = Array.isArray(registraties) ? registraties.slice() : [];
    lijst.sort(function (a, b) {
      return String((a && a.timestamp) || "").localeCompare(String((b && b.timestamp) || ""));
    });

    lijst.forEach(function (reg) {
      if (!reg) return;
      var hond = (deelnemers || []).find(function (d) {
        return String(d.startnummer) === String(reg.startnummer);
      });
      if (!hond) return;

      if (!outTafel[hond.id]) {
        outTafel[hond.id] = {
          basisPunten: "",
          basisStatus: "Open",
          tijdA: null,
          tijdB: null,
          tijdC: null,
          totaalTijdCs: null,
          brevetUitslag: "Nog niet gezwommen",
          brevetOpmerking: "",
          rtKandidaat: false,
          rtRang: "",
          bekers: []
        };
      }

      var td = outTafel[hond.id];
      var oef = String(reg.oefening || "").toUpperCase();
      var cs =
        reg.type === "WEIGERING"
          ? 60000
          : parseTijdNaarCs(reg.tijdCs != null ? reg.tijdCs : reg.tijdTekst);

      var tijdObj =
        cs != null
          ? {
              cs: cs,
              tekst: reg.tijdTekst || formatCs(cs),
              weigering: reg.type === "WEIGERING",
              bronId: reg.id || ""
            }
          : null;

      if (oef === "A") td.tijdA = tijdObj;
      else if (oef === "B") td.tijdB = tijdObj;
      else if (oef === "C") td.tijdC = tijdObj;
      else if (oef === "BREVET") {
        td.brevetUitslag = reg.type === "BREVET_OK" ? "Geslaagd" : "Niet geslaagd";
      }
    });

    return outTafel;
  }

  function groepsSleutelVoorKlasse(deelnemer) {
    var klasse = String((deelnemer && deelnemer.klasse) || "Open");
    if (klasse === "Open") {
      var geslacht = String((deelnemer && deelnemer.geslacht) || "").trim();
      return geslacht ? "Open · " + geslacht : "Open";
    }
    return klasse;
  }

  function berekenTijdenEnPunten(deelnemers, tafelData, registraties) {
    var gecombineerdeTafel = pasKlokkerRegistratiesToeOpTafel(deelnemers, tafelData, registraties);
    var rijen = (deelnemers || []).map(function (h) {
      var td = gecombineerdeTafel[h.id] || {};
      var aCs = parseTijdNaarCs(td.tijdA);
      var bCs = parseTijdNaarCs(td.tijdB);
      var cCs = parseTijdNaarCs(td.tijdC);
      var compleet = aCs != null && bCs != null && cCs != null;
      var totaalCs = compleet ? aCs + bCs + cCs : null;
      var heeftWeigering = !!(
        (td.tijdA && td.tijdA.weigering) ||
        (td.tijdB && td.tijdB.weigering) ||
        (td.tijdC && td.tijdC.weigering) ||
        aCs === 60000 ||
        bCs === 60000 ||
        cCs === 60000
      );

      var voorafPunten =
        td.basisPunten !== "" && td.basisPunten != null && !isNaN(Number(td.basisPunten))
          ? Number(td.basisPunten)
          : null;

      return {
        deelnemer: h,
        tafel: td,
        aCs: aCs,
        bCs: bCs,
        cCs: cCs,
        compleet: compleet,
        totaalCs: totaalCs,
        totaalTekst: compleet ? formatCs(totaalCs) : "—",
        heeftWeigering: heeftWeigering,
        berekendePunten: compleet ? voorafPunten : null,
        rangInGroep: null
      };
    });

    var groepen = {};
    rijen.forEach(function (rij) {
      if (!rij.compleet || rij.deelnemer.buitenMededinging) return;
      var sleutel = groepsSleutelVoorKlasse(rij.deelnemer);
      if (!groepen[sleutel]) groepen[sleutel] = [];
      groepen[sleutel].push(rij);
    });

    Object.keys(groepen).forEach(function (sleutel) {
      var groep = groepen[sleutel].slice().sort(function (x, y) {
        if (x.totaalCs !== y.totaalCs) return x.totaalCs - y.totaalCs;
        return (Number(x.deelnemer.startnummer) || 999999) - (Number(y.deelnemer.startnummer) || 999999);
      });

      groep.forEach(function (rij, index) {
        rij.rangInGroep = index + 1;
        rij.berekendePunten = Math.max(0, 250 - index * 5);
      });
    });

    var perId = {};
    rijen.forEach(function (rij) {
      perId[rij.deelnemer.id] = rij;
    });

    return {
      rijen: rijen,
      perId: perId,
      tafel: gecombineerdeTafel
    };
  }

  function maakBekerVoorstellen(berekening) {
    var rijen = berekening && berekening.rijen ? berekening.rijen : [];
    var geklasseerd = rijen.filter(function (r) {
      return r.compleet && !r.deelnemer.buitenMededinging && typeof r.totaalCs === "number";
    });

    function snelste(filterFn) {
      var kandidaten = geklasseerd.filter(filterFn).sort(function (a, b) {
        return a.totaalCs - b.totaalCs;
      });
      return kandidaten.length ? kandidaten[0] : null;
    }

    var snelsteOpenReu = snelste(function (r) {
      return r.deelnemer.klasse === "Open" && r.deelnemer.geslacht === "Reu";
    });
    var snelsteOpenTeef = snelste(function (r) {
      return r.deelnemer.klasse === "Open" && r.deelnemer.geslacht === "Teef";
    });
    var neptunusKandidaat =
      snelsteOpenReu && snelsteOpenTeef
        ? snelsteOpenReu.totaalCs <= snelsteOpenTeef.totaalCs
          ? snelsteOpenReu
          : snelsteOpenTeef
        : snelsteOpenReu || snelsteOpenTeef;

    var ceasarKandidaat = snelste(function (r) {
      return r.deelnemer.klasse === "Veteranen" && !r.heeftWeigering;
    });

    var juniorSpetterKandidaat = snelste(function (r) {
      return r.deelnemer.klasse === "Jeugd";
    });

    var spetterKandidaat = snelste(function (r) {
      return r.deelnemer.klasse === "Open";
    });

    var specialKandidaat = snelste(function (r) {
      return r.deelnemer.klasse === "Specials";
    });

    var jongsteKandidaat = snelste(function (r) {
      return r.deelnemer.klasse === "Jeugd";
    });

    return {
      neptunus: neptunusKandidaat ? neptunusKandidaat.deelnemer : null,
      ceasar: ceasarKandidaat ? ceasarKandidaat.deelnemer : null,
      junior_spetter: juniorSpetterKandidaat ? juniorSpetterKandidaat.deelnemer : null,
      spetter: spetterKandidaat ? spetterKandidaat.deelnemer : null,
      oldest_colony: null,
      special_wissel: specialKandidaat ? specialKandidaat.deelnemer : null,
      jongste_honden: jongsteKandidaat ? jongsteKandidaat.deelnemer : null
    };
  }

  var api = {
    BREVET_VOLGORDE: BREVET_VOLGORDE,
    isVerouderdBrevet: isVerouderdBrevet,
    normaliseerBrevet: normaliseerBrevet,
    brevetIndex: brevetIndex,
    vergelijkBrevet: vergelijkBrevet,
    volgendBrevetNa: volgendBrevetNa,
    parseTijdNaarCs: parseTijdNaarCs,
    formatCs: formatCs,
    normaliseerBekers: normaliseerBekers,
    leesRegistratiesVoorJaar: leesRegistratiesVoorJaar,
    pasKlokkerRegistratiesToeOpTafel: pasKlokkerRegistratiesToeOpTafel,
    groepsSleutelVoorKlasse: groepsSleutelVoorKlasse,
    berekenTijdenEnPunten: berekenTijdenEnPunten,
    maakBekerVoorstellen: maakBekerVoorstellen
  };

  global.NNFCRekenen = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
