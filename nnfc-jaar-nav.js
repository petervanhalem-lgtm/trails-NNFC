(function (global) {
  "use strict";

  var STANDAARD_JAREN = ["2026", "2027", "2028", "2029", "2030", "2031"];

  function getDataApi() {
    if (!global.NNFCFirebaseData) {
      throw new Error("NNFCFirebaseData ontbreekt. Laad nnfc-firebase-data.js na config.js.");
    }
    return global.NNFCFirebaseData;
  }

  function maakVergrendelTekst(jaar, isVergrendeld) {
    if (!isVergrendeld) return "";
    return "Jaar " + String(jaar) + " is vergrendeld (alleen-lezen).";
  }

  function haalBeschikbareJaren() {
    var api = getDataApi();
    return Promise.all([
      api.leesWaarde("actief_jaar"),
      api.leesWaarde("vergrendelde_jaren")
    ]).then(function (resultaten) {
      var actiefJaar = resultaten[0] ? String(resultaten[0]).trim() : "2026";
      var vergrendeldMap = resultaten[1] && typeof resultaten[1] === "object" ? resultaten[1] : {};

      var setJaren = {};
      STANDAARD_JAREN.forEach(function (j) {
        setJaren[j] = true;
      });
      if (actiefJaar) {
        setJaren[actiefJaar] = true;
      }
      Object.keys(vergrendeldMap).forEach(function (j) {
        if (String(j).trim()) {
          setJaren[String(j).trim()] = true;
        }
      });

      return Object.keys(setJaren).sort();
    });
  }

  function haalActiefJaar() {
    return getDataApi()
      .leesWaarde("actief_jaar")
      .then(function (waarde) {
        var j = waarde ? String(waarde).trim() : "";
        return j || "2026";
      });
  }

  function stelActiefJaarIn(jaar) {
    var j = String(jaar || "").trim();
    if (!j) {
      return Promise.reject(new Error("Geen geldig jaar opgegeven."));
    }
    return getDataApi().schrijfWaarde("actief_jaar", j).then(function () {
      return j;
    });
  }

  function haalJaarStatus(jaar) {
    var j = String(jaar || "").trim();
    var api = getDataApi();
    return api.isJaarVergrendeld(j).then(function (vergrendeld) {
      return {
        jaar: j,
        vergrendeld: vergrendeld,
        melding: maakVergrendelTekst(j, vergrendeld)
      };
    });
  }

  function luisterJaarStatus(jaar, callback) {
    var j = String(jaar || "").trim();
    var api = getDataApi();
    return api.luisterWaarde("vergrendelde_jaren/" + j, function (val) {
      var vergrendeld = val === true;
      callback({
        jaar: j,
        vergrendeld: vergrendeld,
        melding: maakVergrendelTekst(j, vergrendeld)
      });
    });
  }

  global.NNFCJaarNav = {
    haalBeschikbareJaren: haalBeschikbareJaren,
    haalActiefJaar: haalActiefJaar,
    stelActiefJaarIn: stelActiefJaarIn,
    haalJaarStatus: haalJaarStatus,
    luisterJaarStatus: luisterJaarStatus,
    maakVergrendelTekst: maakVergrendelTekst
  };
})(typeof window !== "undefined" ? window : this);
