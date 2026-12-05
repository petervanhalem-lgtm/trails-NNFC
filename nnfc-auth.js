(function (global) {
  "use strict";

  var AUTH_SDK_VERSIE = "10.14.1";
  var ROL_PAD = "wedstrijd/gebruikers";
  var _authSdkPromise = null;
  var _huidigeGebruiker = null;
  var _huidigProfiel = null;
  var _listeners = [];

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function zorgFirebaseApp() {
    if (typeof global.initFirebase === "function" && (!global.firebase || !global.firebase.apps || !global.firebase.apps.length)) {
      global.initFirebase();
    }
    if (!global.firebase || !global.firebase.apps || !global.firebase.apps.length) {
      if (typeof global.firebaseConfig !== "undefined" && global.firebaseConfig.apiKey) {
        global.firebase.initializeApp(global.firebaseConfig);
      }
    }
    return global.firebase;
  }

  function laadFirebaseAuthSdk() {
    zorgFirebaseApp();
    if (global.firebase && typeof global.firebase.auth === "function") {
      return Promise.resolve(global.firebase.auth());
    }
    if (_authSdkPromise) return _authSdkPromise;

    _authSdkPromise = new Promise(function (resolve, reject) {
      var h = ["www", "gstatic", "com"].join(".");
      var p = ["firebasejs", AUTH_SDK_VERSIE].join("/");
      var url = "https://" + h + "/" + p + "/firebase-auth-compat.js";

      var bestaand = document.querySelector('script[src="' + url + '"]');
      if (bestaand) {
        bestaand.addEventListener("load", function () {
          zorgFirebaseApp();
          if (global.firebase && typeof global.firebase.auth === "function") {
            resolve(global.firebase.auth());
          } else {
            reject(new Error("Firebase Auth niet beschikbaar."));
          }
        });
        bestaand.addEventListener("error", function () {
          reject(new Error("Kon Firebase Auth script niet laden."));
        });
        return;
      }

      var s = document.createElement("script");
      s.src = url;
      s.onload = function () {
        zorgFirebaseApp();
        if (global.firebase && typeof global.firebase.auth === "function") {
          resolve(global.firebase.auth());
        } else {
          reject(new Error("Firebase Auth niet geladen."));
        }
      };
      s.onerror = function () {
        reject(new Error("Fout bij laden van Firebase Auth."));
      };
      document.head.appendChild(s);
    });

    return _authSdkPromise;
  }

  function leesGebruikersProfiel(uid, email) {
    var fb = zorgFirebaseApp();
    if (!uid || !fb || typeof fb.database !== "function") {
      return Promise.resolve({ uid: uid || "", email: email || "", rol: "", baan: "" });
    }
    return fb.database().ref(ROL_PAD + "/" + uid).once("value").then(function (snap) {
      var val = snap.val();
      if (!val || typeof val !== "object") {
        return { uid: uid, email: email || "", rol: "", baan: "" };
      }
      return {
        uid: uid,
        email: val.email || email || "",
        naam: val.naam || "",
        rol: String(val.rol || "").trim().toLowerCase(),
        baan: val.baan != null ? String(val.baan).trim() : "",
        actief: val.actief !== false
      };
    }).catch(function () {
      return { uid: uid, email: email || "", rol: "", baan: "" };
    });
  }

  function logAuthGebeurtenis(actie, profiel) {
    try {
      var fb = zorgFirebaseApp();
      if (!fb || typeof fb.database !== "function" || !profiel || !profiel.uid) return;
      fb.database().ref("wedstrijd/logboek").push({
        tijdstip: new Date().toISOString(),
        actie: actie,
        uid: profiel.uid,
        email: profiel.email || "",
        rol: profiel.rol || "",
        baan: profiel.baan || ""
      });
    } catch (e) {}
  }

  function magPaginaOpenen(profiel, vereisteRol, vereisteBaan) {
    if (!profiel || !profiel.uid || profiel.actief === false) {
      return { toegestaan: false, reden: "Geen actief account of geen rechten gevonden." };
    }
    var rol = profiel.rol;
    if (!rol) {
      return { toegestaan: false, reden: "Dit account heeft nog geen rol toegewezen in NNFC Trials." };
    }
    if (rol === "admin") {
      return { toegestaan: true, reden: "" };
    }
    if (vereisteRol === "admin") {
      return { toegestaan: false, reden: "Alleen Beheer / Admin heeft toegang tot dit onderdeel." };
    }
    if (vereisteRol === "tafel") {
      if (rol === "tafel") return { toegestaan: true, reden: "" };
      return { toegestaan: false, reden: "Dit onderdeel is alleen bedoeld voor de Wedstrijdtafel of Beheer." };
    }
    if (vereisteRol === "klokker") {
      if (rol === "tafel") return { toegestaan: true, reden: "" };
      if (rol === "klokker") {
        if (vereisteBaan && String(profiel.baan) !== String(vereisteBaan)) {
          return {
            toegestaan: false,
            reden: "Jouw klokkersaccount is gekoppeld aan Baan " + (profiel.baan || "onbekend") + ", niet aan Baan " + vereisteBaan + "."
          };
        }
        return { toegestaan: true, reden: "" };
      }
      return { toegestaan: false, reden: "Geen klokkerstoegang voor dit account." };
    }
    return { toegestaan: true, reden: "" };
  }

  function standaardUrlVoorProfiel(profiel, jaar) {
    var j = encodeURIComponent(String(jaar || "2027"));
    if (!profiel || !profiel.rol) return "index.html?jaar=" + j;
    if (profiel.rol === "admin") return "beheer.html?jaar=" + j;
    if (profiel.rol === "tafel") return "wedstrijdtafel.html?jaar=" + j;
    if (profiel.rol === "klokker") {
      var b = encodeURIComponent(String(profiel.baan || "1"));
      return "klokker.html?baan=" + b + "&jaar=" + j;
    }
    return "index.html?jaar=" + j;
  }

  function renderInlogScherm(foutMelding, infoMelding) {
    var wrap = document.createElement("div");
    wrap.id = "nnfcAuthOverlay";
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--bg,#EEF3F5);color:var(--ink,#0E2A3A);display:flex;align-items:center;justify-content:center;padding:16px;";
    wrap.innerHTML =
      '<div style="width:100%;max-width:420px;background:var(--sf,#FFFFFF);border:2px solid var(--ln,#C3D3DB);border-radius:16px;padding:22px;box-shadow:0 10px 30px rgba(0,0,0,.12)">' +
        '<h1 style="margin:0 0 6px;font-size:24px">NNFC Trials – Inloggen</h1>' +
        '<p style="margin:0 0 14px;color:var(--mut,#4D6573);font-size:15px">Log in met jouw persoonlijke NNFC Trials-account.</p>' +
        (foutMelding ? '<div style="background:rgba(179,38,30,0.12);border:1.5px solid var(--bad,#B3261E);color:var(--bad,#B3261E);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:14px;font-weight:700">' + esc(foutMelding) + "</div>" : "") +
        (infoMelding ? '<div style="background:rgba(11,110,143,0.12);border:1.5px solid var(--ac,#0B6E8F);color:var(--ink,#0E2A3A);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:14px;font-weight:700">' + esc(infoMelding) + "</div>" : "") +
        '<form id="nnfcLoginForm">' +
          '<label style="display:block;font-weight:700;font-size:14px;margin-bottom:4px">E-mailadres</label>' +
          '<input id="nnfcLoginEmail" type="email" required autocomplete="username" style="width:100%;min-height:42px;padding:8px 10px;border:1.5px solid var(--ln,#C3D3DB);border-radius:10px;margin-bottom:10px;font:inherit">' +
          '<label style="display:block;font-weight:700;font-size:14px;margin-bottom:4px">Wachtwoord</label>' +
          '<div style="display:flex;gap:8px;align-items:center;margin-bottom:14px">' +
            '<input id="nnfcLoginPass" type="password" required autocomplete="current-password" style="flex:1;min-width:0;min-height:42px;padding:8px 10px;border:1.5px solid var(--ln,#C3D3DB);border-radius:10px;font:inherit">' +
            '<button type="button" id="nnfcTogglePass" aria-label="Wachtwoord tonen of verbergen" style="min-height:42px;padding:0 12px;border:1.5px solid var(--ln,#C3D3DB);border-radius:10px;background:var(--sf,#FFFFFF);color:var(--ink,#0E2A3A);font:inherit;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap">Toon</button>' +
          '</div>' +
          '<button type="submit" style="width:100%;min-height:44px;border:none;border-radius:10px;background:var(--ac,#0B6E8F);color:var(--acink,#FFFFFF);font:inherit;font-weight:700;font-size:16px;cursor:pointer">Inloggen</button>' +
          '<div style="margin-top:12px;text-align:center">' +
            '<button type="button" id="nnfcResetPassBtn" style="background:none;border:none;padding:4px 6px;color:var(--ac,#0B6E8F);font:inherit;font-size:14px;font-weight:700;text-decoration:underline;cursor:pointer">Wachtwoord vergeten?</button>' +
          '</div>' +
        "</form>" +
      "</div>";

    var bestaand = document.getElementById("nnfcAuthOverlay");
    if (bestaand && bestaand.parentNode) bestaand.parentNode.removeChild(bestaand);
    document.body.appendChild(wrap);

    var toggleBtn = document.getElementById("nnfcTogglePass");
    var passInput = document.getElementById("nnfcLoginPass");
    if (toggleBtn && passInput) {
      toggleBtn.addEventListener("click", function () {
        var isGeheim = passInput.type === "password";
        passInput.type = isGeheim ? "text" : "password";
        toggleBtn.textContent = isGeheim ? "Verberg" : "Toon";
      });
    }

    var resetBtn = document.getElementById("nnfcResetPassBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        var emailVeld = document.getElementById("nnfcLoginEmail");
        var em = emailVeld ? String(emailVeld.value || "").trim() : "";
        if (!em) {
          renderInlogScherm("Vul eerst je e-mailadres in en klik dan op Wachtwoord vergeten?.");
          return;
        }
        laadFirebaseAuthSdk().then(function (auth) {
          return auth.sendPasswordResetEmail(em);
        }).then(function () {
          renderInlogScherm("", "Als dit e-mailadres bekend is, is er een mail verstuurd om het wachtwoord opnieuw in te stellen.");
        }).catch(function () {
          renderInlogScherm("Kon geen wachtwoordreset versturen. Controleer het e-mailadres en probeer het opnieuw.");
        });
      });
    }

    var form = document.getElementById("nnfcLoginForm");
    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var em = String(document.getElementById("nnfcLoginEmail").value || "").trim();
        var pw = String(document.getElementById("nnfcLoginPass").value || "");
        laadFirebaseAuthSdk().then(function (auth) {
          return auth.signInWithEmailAndPassword(em, pw);
        }).then(function (cred) {
          return leesGebruikersProfiel(cred.user.uid, cred.user.email).then(function (prof) {
            logAuthGebeurtenis("INLOGGEN", prof);
          });
        }).catch(function () {
          renderInlogScherm("Inloggen mislukt. Controleer e-mailadres en wachtwoord.");
        });
      });
    }
  }

  function verwijderInlogScherm() {
    var el = document.getElementById("nnfcAuthOverlay");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function renderGeenToegangScherm(reden, doelUrl) {
    var wrap = document.createElement("div");
    wrap.id = "nnfcAuthOverlay";
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--bg,#EEF3F5);color:var(--ink,#0E2A3A);display:flex;align-items:center;justify-content:center;padding:16px;";
    wrap.innerHTML =
      '<div style="width:100%;max-width:440px;background:var(--sf,#FFFFFF);border:2px solid var(--warn,#B45309);border-radius:16px;padding:22px;box-shadow:0 10px 30px rgba(0,0,0,.12)">' +
        '<h1 style="margin:0 0 8px;font-size:22px">NNFC Trials – Geen toegang tot dit scherm</h1>' +
        '<p style="margin:0 0 16px;color:var(--mut,#4D6573);font-size:15px">' + esc(reden) + "</p>" +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<a href="' + esc(doelUrl) + '" style="flex:1;min-width:160px;min-height:42px;padding:8px 14px;border-radius:10px;background:var(--ac,#0B6E8F);color:var(--acink,#FFFFFF);text-decoration:none;font-weight:700;display:inline-flex;align-items:center;justify-content:center">Naar mijn scherm</a>' +
          '<button type="button" id="nnfcAuthLogoutBtn" style="min-height:42px;padding:8px 14px;border-radius:10px;border:1.5px solid var(--ln,#C3D3DB);background:var(--sf,#FFFFFF);color:var(--ink,#0E2A3A);font:inherit;font-weight:700;cursor:pointer">Uitloggen</button>' +
        "</div>" +
      "</div>";

    var bestaand = document.getElementById("nnfcAuthOverlay");
    if (bestaand && bestaand.parentNode) bestaand.parentNode.removeChild(bestaand);
    document.body.appendChild(wrap);

    var btn = document.getElementById("nnfcAuthLogoutBtn");
    if (btn) {
      btn.addEventListener("click", function () {
        uitloggen();
      });
    }
  }

  function uitloggen() {
    var prof = _huidigProfiel;
    laadFirebaseAuthSdk().then(function (auth) {
      logAuthGebeurtenis("UITLOGGEN", prof);
      return auth.signOut();
    }).catch(function () {});
  }

  function bewaakPagina(opties, callback) {
    var opts = opties || {};
    zorgFirebaseApp();
    laadFirebaseAuthSdk().then(function (auth) {
      auth.onAuthStateChanged(function (user) {
        _huidigeGebruiker = user || null;
        if (!user) {
          _huidigProfiel = null;
          renderInlogScherm("");
          _listeners.forEach(function (fn) { fn(null, null, { toegestaan: false }); });
          return;
        }
        leesGebruikersProfiel(user.uid, user.email).then(function (prof) {
          _huidigProfiel = prof;
          var check = magPaginaOpenen(prof, opts.vereisteRol || "", opts.vereisteBaan || "");
          if (!check.toegestaan) {
            renderGeenToegangScherm(check.reden, standaardUrlVoorProfiel(prof, opts.jaar));
          } else {
            verwijderInlogScherm();
            if (typeof callback === "function") callback(user, prof);
          }
          _listeners.forEach(function (fn) { fn(user, prof, check); });
        });
      });
    }).catch(function () {
      renderInlogScherm("Authenticatie kon niet worden geladen.");
    });
  }

  global.NNFCAuth = {
    laadFirebaseAuthSdk: laadFirebaseAuthSdk,
    leesGebruikersProfiel: leesGebruikersProfiel,
    magPaginaOpenen: magPaginaOpenen,
    standaardUrlVoorProfiel: standaardUrlVoorProfiel,
    bewaakPagina: bewaakPagina,
    uitloggen: uitloggen,
    krijgHuidigeGebruiker: function () { return _huidigeGebruiker; },
    krijgHuidigProfiel: function () { return _huidigProfiel; },
    opAuthWijziging: function (fn) { if (typeof fn === "function") _listeners.push(fn); }
  };
})(typeof window !== "undefined" ? window : this);
