/* MNN Learning — host side of the embedded Exam Simulation sub-app (/exam/).
   Passes login + Premium status to the iframe and handles its requests. */
(function () {
  "use strict";
  var frame = null, lastSent = "", examStage = "";
  function frameEl() { return frame || (frame = document.getElementById("exam-frame")); }

  function hostState() {
    var u = (typeof AUTH !== "undefined" && AUTH && AUTH.user) ? AUTH.user : null;
    var guest = (window._guestMode === true) || !u || u.isGuest === true || (typeof AUTH_STATE !== "undefined" && AUTH_STATE !== "authenticated");
    var dark = (document.documentElement.getAttribute("data-theme") || "") === "dark";
    return {
      source: "mnn-host", type: "state",
      user: guest ? null : { uid: u.uid, email: u.email || "" },
      name: guest ? "" : (u.name || ""),
      memberId: guest ? null : (u.memberId || null),
      isPremium: ((typeof isPremiumUser === "function") ? !!isPremiumUser() : false) || (!guest && u && u.jlptSimAccess === true),
      dark: dark,
      ui: document.documentElement.getAttribute("data-ui") || "biru"
    };
  }
  function send(force) {
    var f = frameEl();
    if (!f || !f.contentWindow) return;
    var st = hostState(), key = JSON.stringify(st);
    if (!force && key === lastSent) return;
    lastSent = key;
    try { f.contentWindow.postMessage(st, window.location.origin); } catch (e) {}
  }
  function ensureLoaded() {
    var f = frameEl();
    if (f && !f.getAttribute("src")) f.setAttribute("src", "exam/index.html");
  }

  window.addEventListener("message", function (ev) {
    if (ev.origin !== window.location.origin) return;
    var d = ev.data;
    if (!d || d.source !== "mnn-exam") return;
    if (d.type === "ready") send(true);
    else if (d.type === "back") navigateTo("dashboard");
    else if (d.type === "upgrade") { if (typeof showPremiumModal === "function") showPremiumModal(); }
    else if (d.type === "stage") examStage = d.stage;
    else if (d.type === "need-login") { if (typeof showAuthChoice === "function") showAuthChoice(); }
  });

  var _nav = window.navigateTo;
  if (typeof _nav === "function") {
    window.navigateTo = function (page) {
      // leaving a running exam by accident (bottom nav, shortcuts) would silently throw the attempt away
      var cur = (typeof STATE !== "undefined") ? STATE.currentPage : "";
      if (cur === "exam" && page !== "exam" && examStage === "exam") {
        var msg = (window.MNN_I18N && MNN_I18N.getLang() === "en")
          ? "Leave the exam now? Your progress in this exam will be lost."
          : "Keluar dari ujian sekarang? Progres ujian ini akan hilang.";
        if (!window.confirm(msg)) return;
        examStage = "";
      }
      if (page === "exam") ensureLoaded();
      var r = _nav.apply(this, arguments);
      if (page === "exam") setTimeout(function () { send(true); }, 50);
      return r;
    };
  }
  // Keep the sub-app in sync (login/premium may change while it is open)
  setInterval(function () {
    if (typeof STATE !== "undefined" && STATE.currentPage === "exam") send(false);
  }, 1500);
})();
