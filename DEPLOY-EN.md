# MNN Learning — English edition: deployment checklist

This project is a standalone English edition. Deploy it as a **new Vercel project on its own domain**
(do not reuse the Indonesian project). Nothing here changes the Indonesian app.

## 0. Prepare the folder
```
bash scripts/prepare-en-deploy.sh
```
Removes the Tripay / AI proxy functions, the QRIS image, the Indonesian APK and the leftover snippet files.
`api/` then contains only `webhook/polar.js` (already listed in `vercel.json`).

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
4. Project settings → Service accounts → generate a key → copy `project_id`, `client_email`, `private_key` into the Vercel env vars of section 3.
5. Firestore rules — a starting point to review (not tested against your app's full read/write paths):
   - `users/{uid}`: a signed-in user may read/write their own document **except** `isPremium`, `premiumSource`,
     `premiumActivatedAt`, `premiumRevokedAt` (only the server, via the service account, may set those).
   - `transactions/{id}`: read only if `resource.data.uid == request.auth.uid`; no client writes.
   - `config/appSettings`: read-only for clients.

## 3. Polar (payments) — Checkout Link + webhook
The app opens the static Polar **Checkout Link** (set in `polar-pay.js` → `CHECKOUT_LINK`). When the user is signed in,
`?customer_email=<Firebase email>` is appended, so the buyer's email in Polar equals the account email.
Polar then calls `POST /api/webhook/polar`, which finds the Firebase user by that email and sets
`isPremium: true`, `premiumProvider: "polar"`, `premiumUpdatedAt`.

1. Polar → the checkout link's **Success URL**: `https://mnn-en.rawliet-app.uk/?premium=return`.
2. Polar → Settings → Webhooks → Add endpoint: `https://mnn-en.rawliet-app.uk/api/webhook/polar`, format **Raw**,
   events **order.paid**, **checkout.updated**, **order.refunded**. Copy the **signing secret**.
3. Vercel → Project → Settings → Environment Variables (Production, then redeploy):

| Variable | Value |
|---|---|
| `POLAR_WEBHOOK_SECRET` | the signing secret from step 2 |
| `FIREBASE_PROJECT_ID` | `project_id` in the service-account JSON |
| `FIREBASE_CLIENT_EMAIL` | `client_email` in the JSON |
| `FIREBASE_PRIVATE_KEY` | `private_key` in the JSON, pasted whole (with the `\n` sequences) |
| `POLAR_REVOKE_ON_REFUND` | optional, `false` to keep Premium after a refund |

4. Test: `node dev-tests/polar-webhook.test.js` (offline). Then pay once and check `users/{uid}` in Firestore.
   Payments whose email matches no Firebase account are stored as `transactions/POLAR-<id>` with `status: "unmatched"`.
