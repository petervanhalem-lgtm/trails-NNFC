var project = 'nnfc-trails';

window.firebaseConfig = {
  apiKey: "AIzaSyBAQmFUjwYn_412SUSJHJF3SuvHS7n212k",
  authDomain: project + ".firebaseapp.com",
  databaseURL: "https://" + project + "-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: project
};

(function() {
  var h = ['www', 'gstatic', 'com'].join('.');
  var p = ['firebasejs', '10.14.1'].join('/');
  var pad = 'https://' + h + '/' + p + '/';
  var s1 = document.createElement('script');
  s1.src = pad + 'firebase-app-compat.js';
  s1.onload = function() {
    var s2 = document.createElement('script');
    s2.src = pad + 'firebase-database-compat.js';
    s2.onload = function() {
      if (window.firebase && Array.isArray(window.firebase.apps) && window.firebase.apps.length === 0) {
        window.firebase.initializeApp(window.firebaseConfig);
      }
      if (typeof window.initFirebase === 'function') window.initFirebase();
    };
    document.head.appendChild(s2);
  };
  document.head.appendChild(s1);
})();
