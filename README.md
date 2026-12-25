# MNN Learning — English edition

A standalone English edition of MNN Learning (Minna no Nihongo Book I & II): vocabulary, grammar, kanji, kana,
counters (Josuushi), Dokkai reading practice and exam simulations (JLPT N5, N4, JFT-Basic).
It is a static PWA (no build step) plus two small Vercel functions for payments.

## What is where
| Path | Purpose |
|---|---|
| `index.html`, `app.js`, `features.js`, `styles.css` | the app (pages, gamification, UI) |
| `data.js` | lessons, vocabulary, grammar. Original Indonesian fields are kept; English lives in `*_en` fields |
| `i18n.js` | edition flags (`MNN_EDITION`), dictionary, helpers (`T`, `TF`, `vocabArti`, `bunpouText` …) |
| `edition-en-data.js` | EN-only data adjustments (neutral names/places in example sentences) |
| `bunpou-titles-en.js` | English display titles for grammar points (originals stay the key for the grammar validator) |
| `grammar_validator.js` | pattern checker behind "Reibun Creator" (Indonesian kept, English shown in the EN edition) |
| `dokkai.js`, `dokkai_data/` | 75 reading passages with English translations (`translation_en`, `meaning_en`) |
| `josuushi.js` | counters module |
| `exam/` | Exam Simulation sub-app (iframe); `exam-host.js` passes login/Premium state to it |
| `polar-pay.js` | Premium checkout button (Polar) for the EN edition |
| `api/polar-*.js` | Vercel functions: create checkout + payment webhook |
| `sw.js`, `manifest.json`, `offline.html` | PWA / offline |
| `DEPLOY-EN.md` | step-by-step deployment checklist |
| `legal-drafts/` | draft Privacy / Terms / Refund pages — must be reviewed before use; not deployed by the cleanup script |
| `dev-tests/polar-functions.test.js` | local test for the two payment functions |

## Editions
Set `window.MNN_EDITION = 'id'` before `i18n.js` to restore the bilingual behaviour (language picker, Indonesian
payment UI hooks, Dokkai/AI cards etc. depend on the flags in `i18n.js`). The default is `'en'`.

## Local run
Any static server works, e.g. `npx serve .` — Firebase and the payment functions need real credentials
(see `DEPLOY-EN.md`).
