/* ============================================================
   MNN Learning — English edition: Premium checkout via Polar
   (Merchant of Record). Active only when the edition flag
   paymentProvider === 'polar'. The Indonesian payment UI
   (QRIS / Tripay / WhatsApp / Instagram) is hidden, not deleted.

   Flow (same pattern as the Tripay flow):
     button → Polar Checkout Link (+ ?customer_email=<account email>)
     Polar → POST /api/webhook/polar (order.paid) → users/{uid}.isPremium
     return → /?premium=return&ref=...  (existing handler verifies
     transactions/{ref} in Firestore and shows the result)
   ============================================================ */
(function () {
  "use strict";
  var FLAGS = window.MNN_EDITION_FLAGS || {};
  if (FLAGS.paymentProvider !== "polar") return;

  // ---- Edit here when the price / checkout link changes (must match the product in Polar) ----
  var PRICE_LABEL = "$9.99";
  var CHECKOUT_LINK = "https://buy.polar.sh/polar_cl_PFJEmgyVYJ0JEbjha9IByLI0ksCokFuEF2E5o0KFGx6";

  function checkoutUrl() {
    var email = (typeof AUTH !== "undefined" && AUTH && AUTH.user && AUTH.user.email) || "";
    return email ? CHECKOUT_LINK + "?customer_email=" + encodeURIComponent(email) : CHECKOUT_LINK;
  }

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
    fine.textContent = "Payments are securely processed by Polar, our Merchant of Record. Use the same email as your account: Premium activates automatically, usually within a minute.";
    var legal = document.createElement("div");
    legal.style.cssText = "text-align:center;font-size:10.5px;color:var(--pm-navy-soft,#6b7a99)";
    legal.innerHTML = '<a href="https://rawliet-app.uk/en/terms" target="_blank" rel="noopener" style="color:inherit">Terms</a> &middot; <a href="https://rawliet-app.uk/en/privacy" target="_blank" rel="noopener" style="color:inherit">Privacy</a> &middot; <a href="https://rawliet-app.uk/en/refund" target="_blank" rel="noopener" style="color:inherit">Refund</a>';
    block.appendChild(btn); block.appendChild(note); block.appendChild(fine); block.appendChild(legal);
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
    // Static Polar Checkout Link; the buyer's email is pre-filled with the Firebase account email so the
    // webhook (/api/webhook/polar) can match the payment to the account.
    window.location.href = checkoutUrl();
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
