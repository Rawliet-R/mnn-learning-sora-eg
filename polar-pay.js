/* ============================================================
   MNN Learning — English edition: Premium checkout via Polar
   (Merchant of Record). Active only when the edition flag
   paymentProvider === 'polar'. The Indonesian payment UI
   (QRIS / Tripay / WhatsApp / Instagram) is hidden, not deleted.

   Flow (same pattern as the Tripay flow):
     button → POST /api/polar-create-checkout → redirect to Polar
     Polar → POST /api/polar-webhook (order.paid) → users/{uid}.isPremium
     return → /?premium=return&ref=...  (existing handler verifies
     transactions/{ref} in Firestore and shows the result)
   ============================================================ */
(function () {
  "use strict";
  var FLAGS = window.MNN_EDITION_FLAGS || {};
  if (FLAGS.paymentProvider !== "polar") return;

  // ---- Edit here when the price changes (must match the product in Polar) ----
  var PRICE_LABEL = "$9.99";

  var LEGACY_IDS = [
    "pm-identity-card", "pm-guest-note", "pm-msg-preview-wrap",
    "pm-confirm-btn", "pm-auto-status", "pm-wa-btn", "pm-ig-btn", "pm-verify-info", "pm-trust-info", "pm-fine-print"
  ];

  function isRealUser() {
    return typeof AUTH !== "undefined" && AUTH && AUTH.user && !AUTH.user.isGuest && !window._guestMode;
  }

  function prepare() {
    var modal = document.getElementById("premium-modal");
    if (!modal || modal.getAttribute("data-polar") === "1") return;
    modal.setAttribute("data-polar", "1");

    // 1. hide everything that belongs to the Indonesian payment flow (whole payment-method section included)
    LEGACY_IDS.forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.classList.add("pm-legacy");
    });
    var paySec = modal.querySelector('[data-pm-sec="pay"]');
    if (paySec) {
      Array.prototype.forEach.call(paySec.children, function (c) { c.classList.add("pm-legacy"); });
    }

    // 2. price (every price label in the modal)
    modal.querySelectorAll("[data-live-price]").forEach(function (d) {
      d.removeAttribute("data-live-price");
      d.textContent = PRICE_LABEL;
    });
    modal.querySelectorAll("div,strong").forEach(function (d) {
      if (d.children.length === 0 && /^Rp\s?29\.000$/.test(d.textContent.trim())) d.textContent = PRICE_LABEL;
    });

    // 5. checkout block (button cloned from the original CTA so it keeps the app's style)
    var cta = document.getElementById("pm-confirm-btn");
    var host = (cta && cta.parentElement) || modal.lastElementChild;
    var block = document.createElement("div");
    block.id = "pm-polar";
    block.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-top:6px";
    var btn = cta ? cta.cloneNode(true) : document.createElement("button");
    btn.id = "pm-polar-btn";
    btn.classList.remove("pm-legacy");
    btn.removeAttribute("onclick");
    btn.innerHTML = '<span id="pm-polar-btn-label"></span>';
    btn.addEventListener("click", checkout);
    var note = document.createElement("div");
    note.style.cssText = "text-align:center;font-size:11px;line-height:1.6;color:var(--pm-navy-soft,#6b7a99)";
    note.innerHTML = "Secure checkout by Polar &middot; cards &amp; local payment methods<br>One-time payment &middot; lifetime access &middot; no subscription";
    var fine = document.createElement("p");
    fine.style.cssText = "margin:0;text-align:center;font-size:10.5px;line-height:1.6;color:var(--pm-navy-soft,#6b7a99)";
    fine.textContent = "Payments are processed by Polar, our Merchant of Record. You will receive a receipt by email, and Premium activates automatically, usually within a minute.";
    block.appendChild(btn); block.appendChild(note); block.appendChild(fine);
    if (cta && cta.parentElement) cta.parentElement.insertBefore(block, cta.parentElement.firstChild);
    else host.appendChild(block);
    refresh();
  }

  function refresh() {
    var label = document.getElementById("pm-polar-btn-label");
    if (!label) return;
    label.textContent = isRealUser() ? "Upgrade — " + PRICE_LABEL + " one-time" : "Sign in to upgrade";
  }

  async function checkout(ev) {
    var btn = ev.currentTarget;
    if (!isRealUser()) {
      if (typeof closePremiumModal === "function") closePremiumModal();
      if (typeof showAuthChoice === "function") showAuthChoice();
      return;
    }
    if (window.__POLAR_DEMO) {
      alert("Demo build: in the live app this opens the secure Polar checkout for " + PRICE_LABEL + ".");
      return;
    }
    var label = document.getElementById("pm-polar-btn-label");
    var original = label.textContent;
    btn.disabled = true;
    label.textContent = "Opening secure checkout…";
    try {
      var res = await fetch("/api/polar-create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: AUTH.user.uid, email: AUTH.user.email || "" })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.paymentUrl) throw new Error(data.error || "Could not start checkout");
      window.location.href = data.paymentUrl;
    } catch (err) {
      console.error("[polar-pay]", err);
      alert("Could not start the payment: " + (err.message || "something went wrong") + ".\nPlease try again in a moment.");
      btn.disabled = false;
      label.textContent = original;
    }
  }

  // wrap the existing modal opener: refresh the button state, keep everything else untouched
  var _orig = window.showPremiumModal;
  if (typeof _orig === "function") {
    window.showPremiumModal = async function () {
      prepare(); refresh();
      var r = await _orig.apply(this, arguments);
      prepare(); refresh();
      return r;
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", prepare);
  else prepare();
})();
