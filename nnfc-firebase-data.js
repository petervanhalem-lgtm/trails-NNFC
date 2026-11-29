(function (global) {
  "use strict";

  var ROOT_PAD = "wedstrijd";

  function getDb() {
    if (typeof global.initFirebase === "function" && (!global.firebase || !global.firebase.apps || !global.firebase.apps.length)) {
      global.initFirebase();
    }
    if (!global.firebase || typeof global.firebase.database !== "function") {
      throw new Error("Firebase Realtime Database is nog niet beschikbaar.");
    }
    return global.firebase.database();
  }

  function refPad(subPad) {
    var schoon = String(subPad || "").replace(/^\/+|\/+$/g, "");
    return getDb().ref(schoon ? ROOT_PAD + "/" + schoon : ROOT_PAD);
  }

  function leesWaarde(subPad) {
    return refPad(subPad)
      .once("value")
      .then(function (snap) {
        return snap.val();
      });
  }

  function luisterWaarde(subPad, callback) {
    var r = refPad(subPad);
    var handler = function (snap) {
      callback(snap.val());
    };
    r.on("value", handler);
    return function stopLuisteren() {
      r.off("value", handler);
    };
  }

  function isJaarVergrendeld(jaar) {
    var j = String(jaar || "").trim();
    if (!j) return Promise.resolve(false);
    return leesWaarde("vergrendelde_jaren/" + j).then(function (val) {
      return val === true;
    });
  }

  function schrijfWaarde(subPad, waarde, opties) {
    var opts = opties || {};
    var jaar = opts.jaar ? String(opts.jaar).trim() : "";

    var controle = jaar ? isJaarVergrendeld(jaar) : Promise.resolve(false);
    return controle.then(function (vergrendeld) {
      if (vergrendeld && !opts.negeerVergrendeling) {
        var fout = new Error("Jaar " + jaar + " is vergrendeld (alleen-lezen).");
        fout.code = "JAAR_VERGRENDELD";
        throw fout;
      }
      return refPad(subPad).set(waarde);
    });
  }

  function werkBijWaarde(subPad, updates, opties) {
    var opts = opties || {};
    var jaar = opts.jaar ? String(opts.jaar).trim() : "";

    var controle = jaar ? isJaarVergrendeld(jaar) : Promise.resolve(false);
    return controle.then(function (vergrendeld) {
      if (vergrendeld && !opts.negeerVergrendeling) {
        var fout = new Error("Jaar " + jaar + " is vergrendeld (alleen-lezen).");
        fout.code = "JAAR_VERGRENDELD";
        throw fout;
      }
      return refPad(subPad).update(updates);
    });
  }

  function schrijfLogboek(actie, details) {
    var entry = {
      tijdstip: new Date().toISOString(),
      actie: String(actie || ""),
      details: details || {}
    };
    return refPad("logboek").push(entry);
  }

  function zetJaarVergrendeld(jaar, vergrendeld, reden) {
    var j = String(jaar || "").trim();
    var stand = vergrendeld === true;
    return schrijfWaarde("vergrendelde_jaren/" + j, stand, { negeerVergrendeling: true }).then(function () {
      return schrijfLogboek(stand ? "JAAR_VERGRENDELD" : "JAAR_ONTGRENDELD", {
        jaar: j,
        vergrendeld: stand,
        reden: reden || ""
      });
    });
  }

  global.NNFCFirebaseData = {
    ROOT_PAD: ROOT_PAD,
    leesWaarde: leesWaarde,
    luisterWaarde: luisterWaarde,
    isJaarVergrendeld: isJaarVergrendeld,
    schrijfWaarde: schrijfWaarde,
    werkBijWaarde: werkBijWaarde,
    schrijfLogboek: schrijfLogboek,
    zetJaarVergrendeld: zetJaarVergrendeld
  };
})(typeof window !== "undefined" ? window : this);
