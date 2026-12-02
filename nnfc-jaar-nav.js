(function (global) {
  "use strict";

  var STANDAARD_JAREN = ["2026", "2027", "2028", "2029", "2030", "2031"];

  function isGeldigJaar(waarde) {
    return /^20\d{2}$/.test(String(waarde == null ? "" : waarde).trim());
  }

  function leesJaarUitUrl() {
    try {
      if (!global.location || !global.location.search) return "";
      var params = new URLSearchParams(global.location.search);
      var kandidaat = params.get("jaar") || params.get("y") || params.get("year");
      return isGeldigJaar(kandidaat) ? String(kandidaat).trim() : "";
    } catch (e) {
      return "";
    }
  }

  function bepaalStartJaar(standaardJaar) {
    var uitUrl = leesJaarUitUrl();
    if (uitUrl) return uitUrl;
    if (isGeldigJaar(standaardJaar)) return String(standaardJaar).trim();
    return "2027";
  }

  function bewaarActiefJaar(jaar, werkUrlBij) {
    var j = String(jaar == null ? "" : jaar).trim();
    if (!isGeldigJaar(j)) return "";
    if (werkUrlBij && global.history && typeof global.history.replaceState === "function" && global.location) {
      try {
        var url = new URL(global.location.href);
        url.searchParams.set("jaar", j);
        global.history.replaceState(global.history.state, "", url.toString());
      } catch (e) {}
    }
    return j;
  }

  function werkLinksBij(jaar) {
    var j = String(jaar == null ? "" : jaar).trim();
    if (!isGeldigJaar(j) || !global.document || typeof global.document.querySelectorAll !== "function") {
      return;
    }
    global.document.querySelectorAll("a.btn-link").forEach(function (a) {
      var href = a.getAttribute("href") || "";
      if (!href || href.indexOf("index.html") !== -1 || href.indexOf("klokker.html") !== -1) {
        return;
      }
      var basis = href.split("?")[0];
      a.setAttribute("href", basis + "?jaar=" + encodeURIComponent(j));
    });
  }

  function installeerTerugEnSyncListeners(callback, standaardJaar) {
    var handler = function () {
      var actueel = bepaalStartJaar(standaardJaar);
      werkLinksBij(actueel);
      if (typeof callback === "function") {
        callback(actueel);
      }
    };

    if (typeof global.addEventListener === "function") {
      global.addEventListener("pageshow", handler);
      global.addEventListener("popstate", handler);
      global.addEventListener("storage", handler);
    }

    return function verwijderListeners() {
      if (typeof global.removeEventListener === "function") {
        global.removeEventListener("pageshow", handler);
        global.removeEventListener("popstate", handler);
        global.removeEventListener("storage", handler);
      }
    };
  }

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
    bepaalStartJaar: bepaalStartJaar,
    bewaarActiefJaar: bewaarActiefJaar,
    werkLinksBij: werkLinksBij,
    installeerTerugEnSyncListeners: installeerTerugEnSyncListeners,
    haalBeschikbareJaren: haalBeschikbareJaren,
    haalActiefJaar: haalActiefJaar,
    stelActiefJaarIn: stelActiefJaarIn,
    haalJaarStatus: haalJaarStatus,
    luisterJaarStatus: luisterJaarStatus,
    maakVergrendelTekst: maakVergrendelTekst
  };
})(typeof window !== "undefined" ? window : this);
