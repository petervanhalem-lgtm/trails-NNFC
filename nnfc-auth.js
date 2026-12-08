(function (global) {
  "use strict";

  var AUTH_SDK_VERSIE = "10.14.1";
  var _authSdkPromise = null;
  var _authListenerGestart = false;
  var _bewaakCallbacks = [];

  function isGeldigJaar(waarde) {
    return /^20\d{2}$/.test(String(waarde == null ? "" : waarde).trim());
  }

  function leesJaarUitUrlOfOpslag(standaardJaar) {
    var fallback = isGeldigJaar(standaardJaar) ? String(standaardJaar).trim() : "2027";
    try {
      var params = new URLSearchParams(global.location ? global.location.search || "" : "");
      var uitUrl = params.get("jaar") || params.get("y") || params.get("year");
      if (isGeldigJaar(uitUrl)) {
        return String(uitUrl).trim();
      }
    } catch (e) {}

    if (global.NNFCJaarNav && typeof global.NNFCJaarNav.bepaalStartJaar === "function") {
      try {
        var navJaar = global.NNFCJaarNav.bepaalStartJaar(fallback);
        if (isGeldigJaar(navJaar)) {
          return String(navJaar).trim();
        }
      } catch (e) {}
    }

    try {
      if (global.localStorage) {
        var opgeslagen = global.localStorage.getItem("nnfc_actief_jaar");
        if (isGeldigJaar(opgeslagen)) {
          return String(opgeslagen).trim();
        }
      }
    } catch (e) {}

    return fallback;
  }

  function vindFirebaseConfig() {
    var kandidaten = [
      typeof global.firebaseConfig !== "undefined" ? global.firebaseConfig : null,
      typeof global.FIREBASE_CONFIG !== "undefined" ? global.FIREBASE_CONFIG : null,
      (global.NNFC_CONFIG && global.NNFC_CONFIG.firebase) ? global.NNFC_CONFIG.firebase : null,
      (global.NNFCConfig && global.NNFCConfig.firebase) ? global.NNFCConfig.firebase : null
    ];

    for (var i = 0; i < kandidaten.length; i++) {
      var kandidaat = kandidaten[i];
      if (
        kandidaat &&
        typeof kandidaat === "object" &&
        typeof kandidaat.apiKey === "string" &&
        kandidaat.apiKey.length > 0 &&
        kandidaat.apiKey !== "JOUW_API_KEY"
      ) {
        return kandidaat;
      }
    }

    return null;
  }

  function zorgFirebaseApp() {
    try {
      if (
        typeof global.initFirebase === "function" &&
        (!global.firebase || !Array.isArray(global.firebase.apps) || global.firebase.apps.length === 0)
      ) {
        try {
          global.initFirebase();
        } catch (initErr) {}
      }

      if (!global.firebase || typeof global.firebase.initializeApp !== "function") {
        return null;
      }

      if (!Array.isArray(global.firebase.apps) || global.firebase.apps.length === 0) {
        var cfg = vindFirebaseConfig();
        if (cfg) {
          global.firebase.initializeApp(cfg);
        }
      }

      return global.firebase;
    } catch (err) {
      return null;
    }
  }

  function heeftFirebaseAuth() {
    return Boolean(global.firebase && typeof global.firebase.auth === "function");
  }

  function heeftFirebaseDatabase() {
    return Boolean(
      global.firebase &&
      Array.isArray(global.firebase.apps) &&
      global.firebase.apps.length > 0 &&
      typeof global.firebase.database === "function"
    );
  }

  function laadFirebaseAuthSdk() {
    zorgFirebaseApp();

    if (heeftFirebaseAuth()) {
      return Promise.resolve(global.firebase.auth());
    }

    if (_authSdkPromise) {
      return _authSdkPromise;
    }

    _authSdkPromise = new Promise(function (resolve, reject) {
      var h = ["www", "gstatic", "com"].join(".");
      var p = ["firebasejs", AUTH_SDK_VERSIE].join("/");
      var url = "https://" + h + "/" + p + "/firebase-auth-compat.js";

      function rondAf() {
        zorgFirebaseApp();
        if (heeftFirebaseAuth()) {
          resolve(global.firebase.auth());
        } else {
          _authSdkPromise = null;
          reject(new Error("Firebase Auth niet beschikbaar."));
        }
      }

      function bijFout() {
        _authSdkPromise = null;
        reject(new Error("Kon Firebase Auth script niet laden."));
      }

      if (typeof document === "undefined" || !document.head) {
        _authSdkPromise = null;
        reject(new Error("Document niet beschikbaar om Firebase Auth te laden."));
        return;
      }

      var bestaand = document.querySelector('script[src="' + url + '"]');
      if (bestaand) {
        if (heeftFirebaseAuth()) {
          rondAf();
          return;
        }
        bestaand.addEventListener("load", rondAf, { once: true });
        bestaand.addEventListener("error", bijFout, { once: true });

        var wachtteller = 0;
        var intervalId = setInterval(function () {
          wachtteller += 1;
          zorgFirebaseApp();
          if (heeftFirebaseAuth()) {
            clearInterval(intervalId);
            rondAf();
          } else if (wachtteller >= 60) {
            clearInterval(intervalId);
            rondAf();
          }
        }, 100);
        return;
      }

      var script = document.createElement("script");
      script.src = url;
      script.async = true;
      script.addEventListener("load", rondAf, { once: true });
      script.addEventListener("error", bijFout, { once: true });
      document.head.appendChild(script);
    });

    return _authSdkPromise;
  }

  function voegJaarToeAanPad(pad, jaar) {
    var doel = String(pad || "index.html");
    var y = isGeldigJaar(jaar) ? String(jaar).trim() : leesJaarUitUrlOfOpslag("2027");
    if (!isGeldigJaar(y)) {
      return doel;
    }
    if (doel.indexOf("jaar=") !== -1) {
      return doel;
    }
    return doel + (doel.indexOf("?") === -1 ? "?" : "&") + "jaar=" + encodeURIComponent(y);
  }

  function standaardUrlVoorProfiel(profiel, jaar) {
    var rol = profiel && profiel.rol ? String(profiel.rol).toLowerCase().trim() : "";
    var y = leesJaarUitUrlOfOpslag(jaar);

    if (rol === "klokker") {
      var baan = profiel && profiel.baan ? String(profiel.baan).trim() : "1";
      var basisKlok = "klokker.html?baan=" + encodeURIComponent(baan || "1");
      return voegJaarToeAanPad(basisKlok, y);
    }

    if (rol === "tafel") {
      return voegJaarToeAanPad("wedstrijdtafel.html", y);
    }

    if (rol === "beheer" || rol === "admin") {
      return voegJaarToeAanPad("beheer.html", y);
    }

    return voegJaarToeAanPad("index.html", y);
  }

  function rolHeeftToegang(rol, vereisteRol) {
    var r = String(rol || "").toLowerCase().trim();
    var req = String(vereisteRol || "").toLowerCase().trim();

    if (!r) return false;
    if (!req) return true;
    if (r === "admin") return true;
    if (r === "beheer") return req !== "admin";
    if (r === "tafel") return req !== "admin" && req !== "beheer";
    return r === req;
  }

  function normaliseerProfiel(uid, email, ruw) {
    var data = (ruw && typeof ruw === "object") ? ruw : {};
    var rolWaarde = data.rol != null ? String(data.rol).trim().toLowerCase() : "";
    var baanWaarde = data.baan != null ? String(data.baan).trim() : "";
    var actiefWaarde = (typeof data.actief === "boolean") ? data.actief : true;

    return {
      uid: uid || "",
      email: data.email || email || "",
      naam: data.naam || data.displayName || "",
      rol: rolWaarde,
      baan: baanWaarde,
      actief: actiefWaarde
    };
  }

  function leesGebruikersProfiel(uid, email) {
    zorgFirebaseApp();

    if (!uid || !heeftFirebaseDatabase()) {
      return Promise.resolve(normaliseerProfiel(uid, email, null));
    }

    return new Promise(function (resolve) {
      try {
        var db = global.firebase.database();
        var paden = [
          "wedstrijd/medewerkers/" + uid,
          "wedstrijd/gebruikers/" + uid,
          "gebruikers/" + uid
        ];
        var index = 0;

        function probeerVolgendPad() {
          if (index >= paden.length) {
            resolve(normaliseerProfiel(uid, email, null));
            return;
          }

          var huidigePad = paden[index];
          index += 1;

          try {
            db.ref(huidigePad).once("value").then(function (snap) {
              var val = snap && typeof snap.val === "function" ? snap.val() : null;
              if (val && typeof val === "object") {
                resolve(normaliseerProfiel(uid, email, val));
              } else {
                probeerVolgendPad();
              }
            }).catch(function () {
              probeerVolgendPad();
            });
          } catch (refErr) {
            probeerVolgendPad();
          }
        }

        probeerVolgendPad();
      } catch (dbErr) {
        resolve(normaliseerProfiel(uid, email, null));
      }
    });
  }

  function stuurNaarLogin(jaar, huidigePad) {
    var y = leesJaarUitUrlOfOpslag(jaar);
    var doel = "login.html";
    if (isGeldigJaar(y)) {
      doel += "?jaar=" + encodeURIComponent(y);
    }
    if (huidigePad && huidigePad.indexOf("login.html") === -1) {
      var sep = doel.indexOf("?") === -1 ? "?" : "&";
      doel += sep + "terug=" + encodeURIComponent(huidigePad);
    }
    try {
      if (global.location) {
        global.location.href = doel;
      }
    } catch (e) {}
  }

  function toonGeenToegang(reden, doelUrl) {
    if (typeof document === "undefined" || !document.body) return;
    var oud = document.getElementById("nnfcAuthOverlay");
    if (oud && oud.parentNode) oud.parentNode.removeChild(oud);
    var wrap = document.createElement("div");
    wrap.id = "nnfcAuthOverlay";
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--bg,#EEF3F5);color:var(--ink,#0E2A3A);display:flex;align-items:center;justify-content:center;padding:16px;";
    var box = document.createElement("div");
    box.style.cssText = "width:100%;max-width:440px;background:var(--sf,#FFFFFF);border:2px solid var(--warn,#B45309);border-radius:16px;padding:22px;";
    var h = document.createElement("h1");
    h.style.cssText = "margin:0 0 8px;font-size:22px";
    h.textContent = "NNFC Trials \u2013 Geen toegang";
    var p = document.createElement("p");
    p.style.cssText = "margin:0 0 16px;font-size:15px";
    p.textContent = reden;
    var rij = document.createElement("div");
    rij.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
    if (doelUrl) {
      var l = document.createElement("a");
      l.href = doelUrl;
      l.textContent = "Naar mijn scherm";
      l.style.cssText = "flex:1;min-width:160px;min-height:42px;padding:8px 14px;border-radius:10px;background:var(--ac,#0B6E8F);color:var(--acink,#FFFFFF);text-decoration:none;font-weight:700;display:inline-flex;align-items:center;justify-content:center";
      rij.appendChild(l);
    }
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = "Uitloggen";
    b.style.cssText = "min-height:42px;padding:8px 14px;border-radius:10px;border:1.5px solid var(--ln,#C3D3DB);background:var(--sf,#FFFFFF);color:var(--ink,#0E2A3A);font:inherit;font-weight:700;cursor:pointer";
    b.addEventListener("click", function () { uitloggen(); });
    rij.appendChild(b);
    box.appendChild(h); box.appendChild(p); box.appendChild(rij);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
  }

  function verwerkAuthGebruiker(user, opties, callback) {
    var opts = (opties && typeof opties === "object") ? opties : {};
    var jaar = leesJaarUitUrlOfOpslag(opts.jaar);
    var vereisteRol = opts.vereisteRol ? String(opts.vereisteRol).toLowerCase().trim() : "";
    var padNaam = (global.location && global.location.pathname) ? global.location.pathname : "";

    if (!user || !user.uid) {
      if (typeof callback === "function") {
        callback(null, null);
      }
      if (opts.geenRedirect !== true) {
        stuurNaarLogin(jaar, padNaam);
      }
      return;
    }

    leesGebruikersProfiel(user.uid, user.email).then(function (profiel) {
      if (!profiel || !profiel.rol || profiel.actief === false) {
        if (typeof callback === "function") {
          callback(null, null);
        }
        toonGeenToegang(
          (profiel && profiel.actief === false)
            ? "Dit account is niet actief."
            : "Dit account heeft nog geen rol in NNFC Trials. Neem contact op met de beheerder.",
          ""
        );
        return;
      }

      if (profiel.rol === "klokker" && opts.vereisteBaan) {
        if (!profiel.baan) {
          if (typeof callback === "function") { callback(null, null); }
          toonGeenToegang("Jouw klokkersaccount is nog niet aan een baan gekoppeld.", "");
          return;
        }
        if (String(profiel.baan) !== String(opts.vereisteBaan)) {
          try {
            if (global.location) { global.location.href = standaardUrlVoorProfiel(profiel, jaar); }
          } catch (e) {}
          return;
        }
      }

      if (vereisteRol && !rolHeeftToegang(profiel.rol, vereisteRol)) {
        try {
          if (global.location) {
            var doel = standaardUrlVoorProfiel(profiel, jaar);
            var huidigBestand = String(global.location.pathname || "").split("/").pop();
            var doelBestand = String(doel || "").split("?")[0].split("/").pop();
            if (doelBestand && huidigBestand !== doelBestand) {
              global.location.href = doel;
            }
          }
        } catch (e) {}
        return;
      }

      if (typeof callback === "function") {
        callback(user, profiel);
      }
    }).catch(function () {
      if (typeof callback === "function") {
        callback(user, normaliseerProfiel(user.uid, user.email, null));
      }
    });
  }

  function startAuthStateListener() {
    if (_authListenerGestart) {
      return;
    }
    _authListenerGestart = true;

    laadFirebaseAuthSdk().then(function (auth) {
      if (!auth || typeof auth.onAuthStateChanged !== "function") {
        return;
      }

      auth.onAuthStateChanged(function (user) {
        var lijst = _bewaakCallbacks.slice();
        for (var i = 0; i < lijst.length; i++) {
          var item = lijst[i];
          verwerkAuthGebruiker(user, item.opties, item.callback);
        }
      });
    }).catch(function () {
      var lijst = _bewaakCallbacks.slice();
      for (var i = 0; i < lijst.length; i++) {
        var item = lijst[i];
        if (typeof item.callback === "function") {
          item.callback(null, null);
        }
      }
    });
  }

  function bewaakPagina(opties, callback) {
    var item = {
      opties: (opties && typeof opties === "object") ? opties : {},
      callback: callback
    };
    _bewaakCallbacks.push(item);

    startAuthStateListener();

    if (heeftFirebaseAuth()) {
      try {
        var auth = global.firebase.auth();
        if (auth && auth.currentUser) {
          verwerkAuthGebruiker(auth.currentUser, item.opties, item.callback);
        }
      } catch (e) {}
    }
  }

  function uitloggen(doelUrl) {
    var jaar = leesJaarUitUrlOfOpslag("2027");
    var bestemming = doelUrl || ("login.html" + (isGeldigJaar(jaar) ? ("?jaar=" + encodeURIComponent(jaar)) : ""));

    function gaVerder() {
      try {
        if (global.location) {
          global.location.href = bestemming;
        }
      } catch (e) {}
    }

    laadFirebaseAuthSdk().then(function (auth) {
      if (auth && typeof auth.signOut === "function") {
        return auth.signOut().then(gaVerder, gaVerder);
      }
      gaVerder();
    }).catch(gaVerder);
  }

  global.NNFCAuth = {
    versie: AUTH_SDK_VERSIE,
    zorgFirebaseApp: zorgFirebaseApp,
    laadFirebaseAuthSdk: laadFirebaseAuthSdk,
    leesGebruikersProfiel: leesGebruikersProfiel,
    standaardUrlVoorProfiel: standaardUrlVoorProfiel,
    bewaakPagina: bewaakPagina,
    uitloggen: uitloggen
  };
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : this));
