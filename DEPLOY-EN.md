# MNN Learning — English edition: deployment checklist

This project is a standalone English edition. Deploy it as a **new Vercel project on its own domain**
(do not reuse the Indonesian project). Nothing here changes the Indonesian app.

## 0. Prepare the folder
```
bash scripts/prepare-en-deploy.sh
```
Removes the Tripay / AI proxy functions, the QRIS image, the Indonesian APK and the leftover snippet files.
`api/` then contains only `polar-create-checkout.js` and `polar-webhook.js`.
(`vercel.json` already lists only those two functions.)

## 1. Edit before the first deploy
| File | What to change |
|---|---|
| `app.js` (~line 5420) | `firebaseConfig` → the Firebase project you use for the EN edition (section 2) |
| `index.html` | `og:image`, `og:url`, `twitter:image` still point to `rawliet-app.uk` → your new domain (add `assets/og-image.jpeg`) |
| `polar-pay.js` (top) | `PRICE_LABEL` must match the product price in Polar |
| `index.html` | Optional: remove the hidden "More apps" block (`.recommend-apps-card`) and links to `hub.rawliet-app.uk`; decide what to do with the "WhatsApp Community" button in Settings (it points to the Indonesian community) |

## 2. Firebase (Auth + Firestore)
**Recommended: a new project** (e.g. `mnn-learn-en`) so EN users, Premium status and security rules stay separate.
If you reuse the existing project, accounts are shared with the Indonesian edition (an Indonesian Premium user would
also be Premium here) — only do this on purpose.

1. Authentication → enable the same sign-in providers the app uses (Email/Password, Google).
2. Authentication → Settings → **Authorized domains** → add the new domain (and the `*.vercel.app` preview domain while testing).
3. Firestore → create a document `config/appSettings` with:
   `autoPaymentEnabled: true`, `autoPaymentMaintenance: false`
   (the checkout function refuses to run unless this flag is on).
4. Project settings → Service accounts → generate a key → paste the whole JSON into the Vercel env var `FIREBASE_SERVICE_ACCOUNT`.
5. Firestore rules — a starting point to review (not tested against your app's full read/write paths):
   - `users/{uid}`: a signed-in user may read/write their own document **except** `isPremium`, `premiumSource`,
     `premiumActivatedAt`, `premiumRevokedAt` (only the server, via the service account, may set those).
   - `transactions/{id}`: read only if `resource.data.uid == request.auth.uid`; no client writes.
   - `config/appSettings`: read-only for clients.

## 3. Polar (payments) — do everything in the **Sandbox** first
Sandbox is a separate environment (sandbox.polar.sh): its own account, organization, products and access tokens.
1. Create an organization, then a product: **MNN Learning Premium — Lifetime**, one-time, USD, e.g. 9.99. Copy the **Product ID**.
2. Settings → Developers → create an **Access Token**.
3. Settings → Webhooks → add endpoint: `https://<your-domain>/api/polar-webhook`, format **Raw**,
   events **order.paid** and **order.refunded**. Copy the **signing secret**.
4. Vercel → Settings → Environment Variables:

| Variable | Value |
|---|---|
| `POLAR_ENV` | `sandbox` (later `production`) |
| `POLAR_ACCESS_TOKEN` | the token from step 2 |
| `POLAR_PRODUCT_ID` | the product ID from step 1 |
| `POLAR_WEBHOOK_SECRET` | the signing secret from step 3 |
| `FIREBASE_SERVICE_ACCOUNT` | JSON from section 2 |
| `APP_BASE_URL` | `https://<your-domain>` (no trailing slash) |
| `POLAR_REVOKE_ON_REFUND` | optional, `false` to keep Premium after a refund (default: revoke) |

5. Test: sign in → open Premium → **Upgrade** → pay with a sandbox test card (see Polar's Sandbox page for the current one)
   → you return to the app, the "verifying payment" overlay appears, and Premium turns on (Firestore: `users/{uid}.isPremium = true`,
   `transactions/{ref}.status = "paid"`). Then refund the order in the Polar dashboard and confirm Premium is revoked.

## 4. Going live
1. Complete Polar's account review (identity verification + payout account) — payouts are held until it passes.
2. In the **production** Polar dashboard create the product, an access token and a webhook again (sandbox values do not carry over).
3. Switch the Vercel variables to the production values and set `POLAR_ENV=production`, then redeploy.
4. Before announcing: publish reviewed Privacy / Terms / Refund pages (drafts are in `legal-drafts/`, with placeholders) and add a support email address; link them from Settings and the Premium modal.

## 5. Things to know
- Premium is granted by the webhook, never by the browser. The `?premium=return&ref=…` page only *verifies* what the webhook wrote.
- The webhook checks the Standard Webhooks signature and ignores orders for other products (`POLAR_PRODUCT_ID`).
- Local check of the two functions (no network needed): `node dev-tests/polar-functions.test.js` (needs `firebase-admin` and `standardwebhooks` installed locally).
