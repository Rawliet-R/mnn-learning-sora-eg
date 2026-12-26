---
Project: SSW PM/MNN
Tag: [Animeme.id]
Email: [Animememe.id2@gmail.com]
Date: 2026-12-25
Version: v40 (EN)
---

# English edition v40 — synced with the Indonesian edition (Sora, SW v157)

Base: Indonesian edition v157 (Sora look, five colour themes, Fuji/torii ornaments, new flashcard and level cards,
SRS review, roadmap, onboarding, premium panel). The English edition keeps its own parts on top of it.

## What changed
- Whole app brought up to the Sora version (was the Blue/Classic checkpoint 39).
- Meme Dojo is **not** included (Indonesian memes): no Meme tab in Quiz, no home tile, no `meme/` folder, no service-worker entries.
- Premium panel: new flat layout; checkout is **Polar** ($9.99 one-time). All Tripay / QRIS / WhatsApp payment UI is hidden and not called.
- Premium comparison table: English, exam row shows N5, N4 + JFT; the "bonus apps" row is omitted.
- Exam Simulation (iframe): new loading screen and image certificate (English text); data stays N5 / N4 / JFT-Basic.
- Dokkai: question fixes from the Indonesian edition merged; English translations (`translation_en`, `meaning_en`) kept.
- Flashcard / example sentences keep neutral names and places (Ahmad→John, Ami→Emily, Nina→Sara, Ani→Anna, Sita→Lisa, Nia→Mary, Indonesia→America, Jakarta→Tokyo) through `edition-en-data.js`; vocabulary entries for those words are untouched.
- English text added for: onboarding guide, SRS review card, roadmap details, navigation labels, premium comparison, aria-labels.
- Indonesian-only pages and APIs removed (contact, FAQ, privacy, terms, refund, Tripay functions, QRIS image, ID APK, master_kotoba.json).
- Service worker cache: `mnn-en-v3`.
- v40b: hostname lock (`mnn-en` → English), Polar Checkout Link with `?customer_email=`, webhook `api/webhook/polar.js` (matches buyer by email via Firebase Auth), Terms/Privacy/Refund footer links.

## Known gaps
- Legal pages for the English domain are still drafts in `legal-drafts/`.
- Polar product id / price must match `PRICE_LABEL` in `polar-pay.js` (see DEPLOY-EN.md).
- v40c: Payment status card (Verifying / Premium Active / Not Yet Confirmed / Cancelled) redesigned: white card with a thin blue border and the Fuji/torii ornament on top, Sora-blue title and button, dark-blue blurred backdrop (replaces the dark card with the red border). The "Premium is now active" toast uses the same style. Styles live in styles.css (.pmr-*).
- v40c: About section social links replaced with the English-edition accounts (Facebook Rawliet.EN, Instagram @rawliet.en, TikTok @rawliet.en, YouTube @rawliet-en); the WhatsApp community button is removed.
- v40c: Texts that sent buyers to the WhatsApp admin or a Contact page now point to Instagram @rawliet.en (the English edition has no WhatsApp or Contact page). Service-worker cache: `mnn-en-v4`.
