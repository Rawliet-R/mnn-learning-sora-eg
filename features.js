/* ═══ mnnSeal — ikon stempel kanji (hanko) untuk achievement, misi, dan notifikasi ═══ */
function mnnSeal(ch, size) {
  var s = size || 24;
  return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" aria-hidden="true">' +
    '<rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="currentColor" stroke-width="1.6"/>' +
    '<text x="12" y="17.3" text-anchor="middle" font-size="14" font-weight="600" fill="currentColor" style="font-family:\'Shippori Mincho\',\'Noto Serif JP\',\'Hiragino Mincho ProN\',\'Yu Mincho\',serif">' + ch + '</text></svg>';
}
/* ═══ mnnIcon — ikon garis umum (grid 24, stroke 1.75) untuk achievement, misi, dan notifikasi ═══ */
function mnnIcon(name, size) {
  var P = {"door": "<path d=\"M13 4h3a2 2 0 0 1 2 2v14\"/><path d=\"M2 20h3\"/><path d=\"M13 20h9\"/><path d=\"M10 12v.01\"/><path d=\"M13 4.56v16.16a1 1 0 0 1-1.24.97L5 20V5.56a2 2 0 0 1 1.52-1.94l4-1A2 2 0 0 1 13 4.56z\"/>", "chat": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/><path d=\"M8 9h8\"/><path d=\"M8 13h5\"/>", "file": "<path d=\"M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z\"/><path d=\"M14 2v6h6\"/><path d=\"M8 13h8\"/><path d=\"M8 17h5\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41\"/>", "play": "<path d=\"M6 3l14 9-14 9z\"/>", "sprout": "<path d=\"M7 20h10\"/><path d=\"M10 20c5.5-2.5.8-6.4 3-10\"/><path d=\"M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z\"/><path d=\"M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z\"/>", "layers": "<path d=\"m12 2 10 5-10 5L2 7z\"/><path d=\"m2 12 10 5 10-5\"/><path d=\"m2 17 10 5 10-5\"/>", "library": "<path d=\"m16 6 4 14\"/><path d=\"M12 6v14\"/><path d=\"M8 8v12\"/><path d=\"M4 4v16\"/>", "pen": "<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z\"/>", "checks": "<path d=\"m3 17 2 2 4-4\"/><path d=\"m3 7 2 2 4-4\"/><path d=\"M13 6h8\"/><path d=\"M13 12h8\"/><path d=\"M13 18h8\"/>", "book": "<path d=\"M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z\"/><path d=\"M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z\"/>", "calcheck": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/><path d=\"m9 16 2 2 4-4\"/>", "flame": "<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>", "repeat": "<path d=\"m17 2 4 4-4 4\"/><path d=\"M3 11v-1a4 4 0 0 1 4-4h14\"/><path d=\"m7 22-4-4 4-4\"/><path d=\"M21 13v1a4 4 0 0 1-4 4H3\"/>", "award": "<circle cx=\"12\" cy=\"8\" r=\"6\"/><path d=\"M15.48 12.89 17 22l-5-3-5 3 1.52-9.11\"/>", "checksq": "<path d=\"m9 11 3 3L22 4\"/><path d=\"M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11\"/>", "clip": "<rect x=\"8\" y=\"2\" width=\"8\" height=\"4\" rx=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"m9 14 2 2 4-4\"/>", "gradcap": "<path d=\"M22 10 12 5 2 10l10 5z\"/><path d=\"M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5\"/><path d=\"M22 10v6\"/>", "percent": "<path d=\"M19 5 5 19\"/><circle cx=\"6.5\" cy=\"6.5\" r=\"2.5\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"2.5\"/>", "bars": "<path d=\"M4 20h4v-6H4zM10 20h4V9h-4zM16 20h4V4h-4z\"/>", "mountain": "<path d=\"m8 3 4 8 5-5 5 15H2z\"/>", "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>", "trend": "<path d=\"m22 7-8.5 8.5-5-5L2 17\"/><path d=\"M16 7h6v6\"/>"};
  var s = size || 24;
  return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.award) + '</svg>';
}
/* ═══════════════════════════════════════════════════════
   MNN Learning — みんなの日本語
   features.js — v2.5+ Feature modules
   Contains: GAMIFY, JLPT_MODULE, MISSIONS, CALENDAR,
             REVIEW_QUEUE, ROADMAP_MODULE, STATS_MODULE,
             LEARNING_PATH, UX_ANIM,
             v2.5 Orchestrator
   Depends on: data.js + app.js (must load first)
   ═══════════════════════════════════════════════════════ */


/* ════════════════════════════════════════════════════════════
   MNN GAMIFICATION SYSTEM — GAMIFY MODULE
   Versi: v1 | Project: SSWPM | Account: KANADE BX
   Email: yakinmukhammadainul@gmail.com | Date: 2026-06-07
   ════════════════════════════════════════════════════════════ */

const GAMIFY = (() => {

  // ── SVG Avatar Library ──────────────────────────────────
  const AVATARS = [
    {
      id: "sora-gakusei",
      name: "Gakusei",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-gakusei"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-gakusei)"><path d="M5 64 Q6 51 21 47.5 L43 47.5 Q58 51 59 64Z" style="fill:var(--av-navy,#0B2258)" /><rect x="28" y="37" width="8" height="12" rx="3" style="fill:var(--av-mist,#DCE7F5)" /><path d="M25.6 45.6 Q32 50.8 38.4 45.6 L38.4 49.6 Q32 54.6 25.6 49.6Z" style="fill:var(--av-deep,#12306F)" /><path d="M25.6 49.6 Q32 54.6 38.4 49.6" fill="none" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><circle cx="32" cy="56" r="1.1" style="fill:var(--av-pale,#AFC7E4)" /><circle cx="32" cy="60.6" r="1.1" style="fill:var(--av-pale,#AFC7E4)" /><path d="M32 51.5 V64" fill="none" style="stroke:var(--av-deep,#12306F)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><ellipse cx="21.6" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="42.4" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="32" cy="29" rx="10.5" ry="12" style="fill:var(--av-paper,#F4F7FB)" /><path d="M21.2 29 Q19.4 12.5 32 12 Q44.6 12.5 42.8 29 Q41.6 23.6 38.2 21.6 Q34 24 29.6 21.8 Q26.4 22.8 24.6 25.6 Q22.8 26.4 21.2 29Z" style="fill:var(--av-navy,#0B2258)" /><path d="M25.5 17.2 Q30 14.4 36.2 15.4" fill="none" style="stroke:var(--av-ink,#1B3E86)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" /><ellipse cx="27.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><ellipse cx="36.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><circle cx="27.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><path d="M24.8 26.7 Q27.5 25.5 30.2 26.4" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M33.8 26.4 Q36.5 25.5 39.2 26.7" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M29.6 36 Q32 37.8 34.4 36" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" /><circle cx="24.9" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/><circle cx="39.1" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-gakuseichan",
      name: "Gakuseichan",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-gakuseichan"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-light,#8FB4E8)"/><g clip-path="url(#c-sora-gakuseichan)"><path d="M20.2 30 Q18.4 10.8 32 10.8 Q45.6 10.8 43.8 30 L44.8 40.6 Q43 43.6 39.8 41.4 L39.5 33 L24.5 33 L24.2 41.4 Q21 43.6 19.2 40.6Z" style="fill:var(--av-navy,#0B2258)" /><path d="M5 64 Q6 51 21 47.5 L43 47.5 Q58 51 59 64Z" style="fill:var(--av-mid,#2A4D9B)" /><rect x="28" y="37" width="8" height="12" rx="3" style="fill:var(--av-mist,#DCE7F5)" /><path d="M21 47.6 L32 59.4 L43 47.6 L48 51.8 L32 64.6 L16 51.8Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M18.8 50.6 L32 63 L45.2 50.6" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 57.2 L25.2 53.8 L25.2 60.6Z" style="fill:var(--av-sky,#5785BF)" /><path d="M32 57.2 L38.8 53.8 L38.8 60.6Z" style="fill:var(--av-sky,#5785BF)" /><circle cx="32" cy="57.2" r="1.7" style="fill:var(--av-ink,#1B3E86)" /><ellipse cx="21.6" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="42.4" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="32" cy="29" rx="10.5" ry="12" style="fill:var(--av-paper,#F4F7FB)" /><path d="M21.4 27.6 Q21.4 14.4 32 13.6 Q42.6 14.4 42.6 27.6 L40.2 22.4 L37.6 24.8 L34.6 20.8 L32 24.6 L29.4 20.8 L26.4 24.8 L23.8 22.4Z" style="fill:var(--av-navy,#0B2258)" /><path d="M26 16.4 Q31 13.8 37.5 15" fill="none" style="stroke:var(--av-ink,#1B3E86)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" /><ellipse cx="27.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><ellipse cx="36.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><circle cx="27.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><path d="M24.8 26.7 Q27.5 25.5 30.2 26.4" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M33.8 26.4 Q36.5 25.5 39.2 26.7" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M29.6 36 Q32 37.8 34.4 36" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" /><circle cx="24.9" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/><circle cx="39.1" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-sensei",
      name: "Sensei",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-sensei"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-mist,#DCE7F5)"/><g clip-path="url(#c-sora-sensei)"><rect x="0" y="0" width="64" height="64" rx="0" style="fill:var(--av-mist,#DCE7F5)" /><rect x="6" y="9" width="20" height="14" rx="1.4" style="fill:var(--av-pale,#AFC7E4)" opacity=".55"/><path d="M9 14 H20 M9 18 H16" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M5 64 Q6 51 21 47.5 L43 47.5 Q58 51 59 64Z" style="fill:var(--av-ink,#1B3E86)" /><rect x="28" y="37" width="8" height="12" rx="3" style="fill:var(--av-mist,#DCE7F5)" /><path d="M26 46.4 L32 59.2 L38 46.4 L35.6 45.4 L32 49 L28.4 45.4Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M22 47.6 L31.4 63.8 L28.2 50 L25 46.2Z" style="fill:var(--av-deep,#12306F)" /><path d="M42 47.6 L32.6 63.8 L35.8 50 L39 46.2Z" style="fill:var(--av-deep,#12306F)" /><path d="M31 49.4 H33 L34.1 60.4 L32 62.6 L29.9 60.4Z" style="fill:var(--av-sky,#5785BF)" /><rect x="30.3" y="48.6" width="3.4" height="2.4" rx="1" style="fill:var(--av-mid,#2A4D9B)" /><path d="M44.5 53.4 H49.5" fill="none" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><path d="M47 49.6 V53" fill="none" style="stroke:var(--av-light,#8FB4E8)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" /><ellipse cx="21.6" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="42.4" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="32" cy="29" rx="10.5" ry="12" style="fill:var(--av-paper,#F4F7FB)" /><path d="M21.2 28.6 Q19.4 12 32 11.8 Q44.6 12 42.8 28.6 Q42 22.8 38 20.8 Q33 19.2 27.6 21 Q23 23 21.2 28.6Z" style="fill:var(--av-navy,#0B2258)" /><path d="M27.8 13.4 Q26.8 17.4 27.8 20.4" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><path d="M21.4 26 Q21.8 23.8 23 22.6 L23.2 28Z" style="fill:var(--av-pale,#AFC7E4)" opacity=".9"/><path d="M42.6 26 Q42.2 23.8 41 22.6 L40.8 28Z" style="fill:var(--av-pale,#AFC7E4)" opacity=".9"/><ellipse cx="27.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><ellipse cx="36.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><circle cx="27.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><path d="M24.8 26.7 Q27.5 25.5 30.2 26.4" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M33.8 26.4 Q36.5 25.5 39.2 26.7" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M29.6 36 Q32 37.8 34.4 36" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" /><circle cx="24.9" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/><circle cx="39.1" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/><circle cx="27.4" cy="30.4" r="4.3" style="fill:none" /><circle cx="27.4" cy="30.4" r="4.3" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.15"/><circle cx="36.6" cy="30.4" r="4.3" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.15"/><path d="M31.6 29.8 Q32 29.1 32.4 29.8" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M23.2 29.6 L21.4 29" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M40.8 29.6 L42.6 29" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-samurai",
      name: "Samurai",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-samurai"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-ink,#1B3E86)"/><g clip-path="url(#c-sora-samurai)"><circle cx="17" cy="19" r="10.5" style="fill:var(--av-mist,#DCE7F5)" opacity=".92"/><path d="M5 64 Q6 51 21 47.5 L43 47.5 Q58 51 59 64Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M2.5 64 L6.5 50 Q13 45 21 47 L17.5 64Z" style="fill:var(--av-ink,#1B3E86)" /><path d="M61.5 64 L57.5 50 Q51 45 43 47 L46.5 64Z" style="fill:var(--av-ink,#1B3E86)" /><rect x="28" y="37" width="8" height="12" rx="3" style="fill:var(--av-mist,#DCE7F5)" /><path d="M25.2 46.4 L36.4 64 H41.4 L29.2 45.4Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M38.8 46.4 L27.6 64 H22.6 L34.8 45.4Z" style="fill:var(--av-light,#8FB4E8)" /><ellipse cx="21.6" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="42.4" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="32" cy="29.4" rx="11" ry="12.4" style="fill:var(--av-paper,#F4F7FB)" /><path d="M21.4 28.6 Q19.8 20 24.4 16.8 Q32 11.4 39.6 16.8 Q44.2 20 42.6 28.6 Q41.8 24.6 40.2 22.8 Q32 21 23.8 22.8 Q22.2 24.6 21.4 28.6Z" style="fill:var(--av-navy,#0B2258)" /><path d="M31.6 15.5 Q32 10 36.6 6.5" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round" /><rect x="29.4" y="12.8" width="5.6" height="2.2" rx="1" style="fill:var(--av-pale,#AFC7E4)" /><path d="M24 27.4 L30.4 26.2 L30.4 28.4 L24.4 29.4Z" style="fill:var(--av-navy,#0B2258)" /><path d="M40 27.4 L33.6 26.2 L33.6 28.4 L39.6 29.4Z" style="fill:var(--av-navy,#0B2258)" /><path d="M25.4 31.6 L29.6 31.2" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /><path d="M34.4 31.2 L38.6 31.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /><path d="M29.2 37 H34.8" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /><path d="M26.4 38.4 Q32 42.6 37.6 38.4" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-ninja",
      name: "Ninja",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-ninja"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-ink,#1B3E86)"/><g clip-path="url(#c-sora-ninja)"><path d="M5 64 Q6 51 21 47.5 L43 47.5 Q58 51 59 64Z" style="fill:var(--av-navy,#0B2258)" /><path d="M12 64 L30 49 M52 64 L34 49" fill="none" style="stroke:var(--av-deep,#12306F)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /><path d="M24 44.6 Q32 49.6 40 44.6 L41.4 50 Q32 55.4 22.6 50Z" style="fill:var(--av-sky,#5785BF)" /><ellipse cx="32" cy="28.6" rx="11.8" ry="13.2" style="fill:var(--av-navy,#0B2258)" /><path d="M21.6 26.4 Q32 24 42.4 26.4 L42.6 33.6 Q32 36 21.4 33.6Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M20.8 33 Q32 36.4 43.2 33 L42.2 40.6 Q32 46 21.8 40.6Z" style="fill:var(--av-deep,#12306F)" /><path d="M24 38.4 Q32 42 40 38.4" fill="none" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/><path d="M20.4 21.8 Q32 17.6 43.6 21.8 L43.6 27 Q32 23.4 20.4 27Z" style="fill:var(--av-sky,#5785BF)" /><path d="M25.4 21.2 Q32 19.2 38.6 21.2 L38.6 25.8 Q32 23.8 25.4 25.8Z" style="fill:var(--av-pale,#AFC7E4)" /><path d="M28.4 23.4 Q32 22.4 35.6 23.4" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><path d="M43 23.6 L52 19.6 L48.6 24.6 L54.4 27 L44 27.2Z" style="fill:var(--av-sky,#5785BF)" /><path d="M24.2 31 Q27.2 28.6 30.6 30.4 Q27.4 32.4 24.2 31Z" style="fill:var(--av-navy,#0B2258)" /><path d="M39.8 31 Q36.8 28.6 33.4 30.4 Q36.6 32.4 39.8 31Z" style="fill:var(--av-navy,#0B2258)" /><path d="M23.6 28.2 L30.8 29.2" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M40.4 28.2 L33.2 29.2" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-miko",
      name: "Miko",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-miko"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-pale,#AFC7E4)"/><g clip-path="url(#c-sora-miko)"><ellipse cx="10" cy="14" rx="1.5" ry="0.9" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(30 10 14)"/><ellipse cx="52" cy="10" rx="1.5" ry="0.9" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(-20 52 10)"/><ellipse cx="56" cy="34" rx="1.5" ry="0.9" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(40 56 34)"/><ellipse cx="8" cy="38" rx="1.5" ry="0.9" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(-30 8 38)"/><ellipse cx="46" cy="24" rx="1.5" ry="0.9" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(15 46 24)"/><path d="M19.4 30 Q17.8 10 32 9.8 Q46.2 10 44.6 30 L47.4 58 L16.6 58Z" style="fill:var(--av-navy,#0B2258)" /><path d="M5 64 Q6 51 21 47.5 L43 47.5 Q58 51 59 64Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M5 64 Q6 58.6 20 56.4 L44 56.4 Q58 58.6 59 64Z" style="fill:var(--av-mid,#2A4D9B)" /><rect x="22" y="54.4" width="20" height="3" rx="1.2" style="fill:var(--av-sky,#5785BF)" /><rect x="28" y="37" width="8" height="12" rx="3" style="fill:var(--av-mist,#DCE7F5)" /><path d="M25.4 46.4 L36 64 H40 L29 45.6Z" style="fill:var(--av-mist,#DCE7F5)" /><path d="M38.6 46.4 L28 64 H24 L35 45.6Z" style="fill:var(--av-pale,#AFC7E4)" /><ellipse cx="21.6" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="42.4" cy="30.5" rx="1.8" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="32" cy="29" rx="10.5" ry="12" style="fill:var(--av-paper,#F4F7FB)" /><path d="M21.4 26 Q22 12.6 32 12.2 Q42 12.6 42.6 26 L39.2 21 Q32 24.2 24.8 21Z" style="fill:var(--av-navy,#0B2258)" /><path d="M21.8 21 Q20.6 36 22.4 54 L26.6 54 Q25 38 25.8 23Z" style="fill:var(--av-navy,#0B2258)" /><path d="M42.2 21 Q43.4 36 41.6 54 L37.4 54 Q39 38 38.2 23Z" style="fill:var(--av-navy,#0B2258)" /><path d="M23.4 28 Q23 38 23.6 50" fill="none" style="stroke:var(--av-ink,#1B3E86)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><path d="M40.6 28 Q41 38 40.4 50" fill="none" style="stroke:var(--av-ink,#1B3E86)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><ellipse cx="41" cy="10.4" rx="2" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(0 41 10.4)"/><ellipse cx="43.5" cy="12.2" rx="2" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(72 43.5 12.2)"/><ellipse cx="42.6" cy="15.2" rx="2" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(144 42.6 15.2)"/><ellipse cx="39.4" cy="15.2" rx="2" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(216 39.4 15.2)"/><ellipse cx="38.5" cy="12.2" rx="2" ry="2.6" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(288 38.5 12.2)"/><circle cx="41" cy="13" r="1.5" style="fill:var(--av-mid,#2A4D9B)" /><path d="M41 16 Q40 20 41.4 24" fill="none" style="stroke:var(--av-light,#8FB4E8)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><ellipse cx="27.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><ellipse cx="36.5" cy="30.4" rx="1" ry="1.6" style="fill:var(--av-navy,#0B2258)" /><circle cx="27.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.8" cy="29.7" r="0.35" style="fill:var(--av-paper,#F4F7FB)" /><path d="M24.8 26.7 Q27.5 25.5 30.2 26.4" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M33.8 26.4 Q36.5 25.5 39.2 26.7" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" /><path d="M29.6 36 Q32 37.8 34.4 36" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" /><circle cx="24.9" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/><circle cx="39.1" cy="34.2" r="1.8" style="fill:var(--av-light,#8FB4E8)" opacity=".5"/><circle cx="32" cy="60" r="1.6" style="fill:var(--av-light,#8FB4E8)" /><path d="M32 61 V64" fill="none" style="stroke:var(--av-light,#8FB4E8)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-kitsune",
      name: "Kitsune",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-kitsune"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-deep,#12306F)"/><g clip-path="url(#c-sora-kitsune)"><circle cx="32" cy="34" r="27" style="fill:var(--av-mid,#2A4D9B)" opacity=".55"/><path d="M32 56 Q22 54 14.4 42 Q8.6 34 10.6 25.6 L9.6 6.6 L24.4 16.6 Q32 14 39.6 16.6 L54.4 6.6 L53.4 25.6 Q55.4 34 49.6 42 Q42 54 32 56Z" style="fill:var(--av-light,#8FB4E8)" /><path d="M10.6 8.6 L22.6 17 L12 24Z" style="fill:var(--av-ink,#1B3E86)" /><g transform="translate(64 0) scale(-1 1)"><path d="M10.6 8.6 L22.6 17 L12 24Z" style="fill:var(--av-ink,#1B3E86)" /></g><path d="M12.4 12.6 L20 17.6 L12.8 21.4Z" style="fill:var(--av-paper,#F4F7FB)" /><g transform="translate(64 0) scale(-1 1)"><path d="M12.4 12.6 L20 17.6 L12.8 21.4Z" style="fill:var(--av-paper,#F4F7FB)" /></g><path d="M10.6 27 Q19 32.4 29 47.6 L22.4 49.4 Q14 44.6 10.4 36Z" style="fill:var(--av-paper,#F4F7FB)" /><g transform="translate(64 0) scale(-1 1)"><path d="M10.6 27 Q19 32.4 29 47.6 L22.4 49.4 Q14 44.6 10.4 36Z" style="fill:var(--av-paper,#F4F7FB)" /></g><path d="M24.6 45 Q32 41.2 39.4 45 Q36.6 52.6 32 56 Q27.4 52.6 24.6 45Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 18.6 L36 25 L32 31 L28 25Z" style="fill:var(--av-mid,#2A4D9B)" opacity=".75"/><path d="M19.8 30.4 Q24.6 26.8 29.8 31.4 Q24.8 33.6 19.8 30.4Z" style="fill:var(--av-navy,#0B2258)" /><g transform="translate(64 0) scale(-1 1)"><path d="M19.8 30.4 Q24.6 26.8 29.8 31.4 Q24.8 33.6 19.8 30.4Z" style="fill:var(--av-navy,#0B2258)" /></g><path d="M23 29.7 Q25 29 26.4 30.2" style="fill:var(--av-paper,#F4F7FB)" opacity=".8"/><g transform="translate(64 0) scale(-1 1)"><path d="M23 29.7 Q25 29 26.4 30.2" style="fill:var(--av-paper,#F4F7FB)" opacity=".8"/></g><path d="M18.4 26.4 Q23 23.6 28.6 25.8" style="fill:var(--av-mid,#2A4D9B)" fill="none"/><g transform="translate(64 0) scale(-1 1)"><path d="M18.4 26.4 Q23 23.6 28.6 25.8" style="fill:var(--av-mid,#2A4D9B)" fill="none"/></g><ellipse cx="32" cy="50" rx="2.7" ry="1.9" style="fill:var(--av-navy,#0B2258)" /><path d="M32 52 V54.2 M32 54.2 Q30 55.6 28.6 54.6 M32 54.2 Q34 55.6 35.4 54.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><path d="M17 41 L7.6 39.4 M17.6 44 L8.4 46" fill="none" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M47 41 L56.4 39.4 M46.4 44 L55.6 46" fill="none" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-maneki",
      name: "Maneki",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-maneki"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-light,#8FB4E8)"/><g clip-path="url(#c-sora-maneki)"><circle cx="32" cy="34" r="27" style="fill:var(--av-pale,#AFC7E4)" opacity=".6"/><path d="M12 64 Q12 46 32 44 Q52 46 52 64Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M44 48 Q52 52 52 64 H46 Q47 54 44 48Z" style="fill:var(--av-mist,#DCE7F5)" /><ellipse cx="32" cy="58.4" rx="4.6" ry="3" style="fill:var(--av-pale,#AFC7E4)" opacity=".9"/><path d="M32 55.6 V61" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M28.4 58.4 H35.6" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M14 27 L16.6 9.6 L29 17.6Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M50 27 L47.4 9.6 L35 17.6Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M17.6 22.4 L18.6 13.8 L25 18.2Z" style="fill:var(--av-sky,#5785BF)" /><path d="M46.4 22.4 L45.4 13.8 L39 18.2Z" style="fill:var(--av-sky,#5785BF)" /><rect x="2.4" y="22" width="12" height="22" rx="6" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(-10 8.4 33)"/><rect x="2.4" y="22" width="12" height="7.4" rx="3.7" style="fill:var(--av-mist,#DCE7F5)" transform="rotate(-10 8.4 33)"/><path d="M6 27.6 L6.8 31.6 M10.6 27 L11 31" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-10 8.4 33)"/><circle cx="8.4" cy="38.2" r="2" style="fill:var(--av-pale,#AFC7E4)" transform="rotate(-10 8.4 33)"/><ellipse cx="32" cy="31.4" rx="19" ry="15.4" style="fill:var(--av-paper,#F4F7FB)" /><path d="M24.4 19.6 Q26 24 24.6 27 M32 18 V23.6 M39.6 19.6 Q38 24 39.4 27" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" /><path d="M21.6 31.6 Q25 28 28.4 31.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /><path d="M35.6 31.6 Q39 28 42.4 31.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /><path d="M30.4 35.8 H33.6 L32 37.6Z" style="fill:var(--av-sky,#5785BF)" /><path d="M32 37.6 V39.2 M32 39.2 Q30 41 28.2 39.6 M32 39.2 Q34 41 35.8 39.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" /><circle cx="21.4" cy="36.6" r="2.4" style="fill:var(--av-light,#8FB4E8)" opacity=".55"/><circle cx="42.6" cy="36.6" r="2.4" style="fill:var(--av-light,#8FB4E8)" opacity=".55"/><path d="M16 35.4 L8.8 34 M16.4 38.4 L9.6 40.2 M48 35.4 L55.2 34 M47.6 38.4 L54.4 40.2" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M17 47.6 Q32 53.4 47 47.6 L47.6 51 Q32 57 16.4 51Z" style="fill:var(--av-mid,#2A4D9B)" /><circle cx="32" cy="55.2" r="3.2" style="fill:var(--av-pale,#AFC7E4)" /><path d="M29.2 54.6 H34.8" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><circle cx="32" cy="57.6" r="0.8" style="fill:var(--av-sky,#5785BF)" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-usagi",
      name: "Usagi",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-usagi"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-navy,#0B2258)"/><g clip-path="url(#c-sora-usagi)"><circle cx="32" cy="33" r="22" style="fill:var(--av-mist,#DCE7F5)" /><circle cx="41" cy="25" r="2.4" style="fill:var(--av-pale,#AFC7E4)" opacity=".7"/><circle cx="24" cy="40" r="3" style="fill:var(--av-pale,#AFC7E4)" opacity=".6"/><circle cx="9" cy="15" r="1" style="fill:var(--av-pale,#AFC7E4)" /><circle cx="55" cy="12" r="1.1" style="fill:var(--av-pale,#AFC7E4)" /><circle cx="56" cy="40" r="0.9" style="fill:var(--av-pale,#AFC7E4)" /><circle cx="8" cy="44" r="1" style="fill:var(--av-pale,#AFC7E4)" /><path d="M0 58 Q20 50 36 56 T64 52 V64 H0Z" style="fill:var(--av-deep,#12306F)" /><ellipse cx="24.4" cy="16" rx="5.2" ry="13" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(-10 24.4 16)"/><ellipse cx="24.4" cy="16.4" rx="2.4" ry="9.2" style="fill:var(--av-sky,#5785BF)" transform="rotate(-10 24.4 16.4)"/><ellipse cx="40.4" cy="14" rx="5.2" ry="13" style="fill:var(--av-paper,#F4F7FB)" transform="rotate(14 40.4 14)"/><ellipse cx="40.4" cy="14.6" rx="2.4" ry="9.2" style="fill:var(--av-sky,#5785BF)" transform="rotate(14 40.4 14.6)"/><path d="M16 60 Q14 46 32 44 Q50 46 48 60Z" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="32" cy="36" rx="13.4" ry="11.6" style="fill:var(--av-paper,#F4F7FB)" /><ellipse cx="26.6" cy="35" rx="1.2" ry="1.7" style="fill:var(--av-navy,#0B2258)" /><ellipse cx="37.4" cy="35" rx="1.2" ry="1.7" style="fill:var(--av-navy,#0B2258)" /><circle cx="27" cy="34.3" r="0.4" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="37.8" cy="34.3" r="0.4" style="fill:var(--av-paper,#F4F7FB)" /><path d="M30.8 38.2 H33.2 L32 39.6Z" style="fill:var(--av-sky,#5785BF)" /><path d="M32 39.6 V41 M32 41 Q30.4 42.4 29 41.4 M32 41 Q33.6 42.4 35 41.4" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><circle cx="23.4" cy="39" r="2" style="fill:var(--av-light,#8FB4E8)" opacity=".6"/><circle cx="40.6" cy="39" r="2" style="fill:var(--av-light,#8FB4E8)" opacity=".6"/><path d="M19 38.6 L12.6 37.6 M19.4 41 L13.4 42.6 M45 38.6 L51.4 37.6 M44.6 41 L50.6 42.6" fill="none" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-daruma",
      name: "Daruma",
      group: "char",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-daruma"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-daruma)"><circle cx="32" cy="60" r="30" style="fill:var(--av-mid,#2A4D9B)" opacity=".5"/><path d="M32 5.6 Q55.6 6 56 36 Q56.4 60 32 62 Q7.6 60 8 36 Q8.4 6 32 5.6Z" style="fill:var(--av-ink,#1B3E86)" /><path d="M14 24 Q14.6 12 26 8.4 Q18 16 18.6 30Z" style="fill:var(--av-mid,#2A4D9B)" opacity=".8"/><ellipse cx="32" cy="29" rx="16.4" ry="13.4" style="fill:var(--av-paper,#F4F7FB)" /><path d="M17 27 Q32 12 47 27 Q32 21.4 17 27Z" style="fill:var(--av-mist,#DCE7F5)" opacity=".0"/><path d="M19.6 21.4 Q24.6 15.6 30 20.2" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /><path d="M34 20.2 Q39.4 15.6 44.4 21.4" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /><circle cx="25.2" cy="28" r="3.6" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="25.2" cy="28" r="3.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1"/><circle cx="25.2" cy="28" r="1.7" style="fill:var(--av-navy,#0B2258)" /><circle cx="38.8" cy="28" r="3.6" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="38.8" cy="28" r="3.6" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1"/><path d="M30.6 32 Q32 34 33.4 32Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M21.6 36 Q26 40.6 32 38.4 Q38 40.6 42.4 36" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /><path d="M17.6 33.4 Q16 40 21 45 M46.4 33.4 Q48 40 43 45" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /><path d="M22 44.4 Q32 50 42 44.4" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" /><rect x="14" y="52" width="36" height="3" rx="1.5" style="fill:var(--av-pale,#AFC7E4)" /><rect x="18" y="57" width="28" height="2.4" rx="1.2" style="fill:var(--av-sky,#5785BF)" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-fuji",
      name: "Fuji",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-fuji"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-mist,#DCE7F5)"/><g clip-path="url(#c-sora-fuji)"><circle cx="44" cy="21" r="9" style="fill:var(--av-pale,#AFC7E4)"/><path d="M6 53 L29 21 Q32 17.5 35 21 L58 53Z" style="fill:var(--av-mid,#2A4D9B)"/><path d="M25.5 27 L29 21 Q32 17.5 35 21 L38.5 27 L35 25 L32 28 L29 25Z" style="fill:var(--av-paper,#F4F7FB)"/><rect x="0" y="52" width="64" height="14" style="fill:var(--av-sky,#5785BF)"/><rect x="12" y="57" width="22" height="1.6" rx=".8" style="fill:var(--av-pale,#AFC7E4)"/><rect x="30" y="61" width="24" height="1.6" rx=".8" style="fill:var(--av-pale,#AFC7E4)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-tsuki",
      name: "Tsuki",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-tsuki"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-navy,#0B2258)"/><g clip-path="url(#c-sora-tsuki)"><circle cx="32" cy="27" r="14" style="fill:var(--av-paper,#F4F7FB)"/><circle cx="27" cy="23" r="3" style="fill:var(--av-mist,#DCE7F5)"/><circle cx="37" cy="31" r="2" style="fill:var(--av-mist,#DCE7F5)"/><rect x="8" y="33" width="30" height="3.4" rx="1.7" style="fill:var(--av-mid,#2A4D9B)"/><rect x="26" y="39" width="30" height="3.4" rx="1.7" style="fill:var(--av-sky,#5785BF)"/><rect x="0" y="50" width="64" height="16" style="fill:var(--av-deep,#12306F)"/><rect x="22" y="53" width="20" height="1.8" rx=".9" style="fill:var(--av-pale,#AFC7E4)"/><rect x="27" y="58" width="10" height="1.8" rx=".9" style="fill:var(--av-pale,#AFC7E4)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-torii",
      name: "Torii",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-torii"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-torii)"><circle cx="32" cy="29" r="15" style="fill:var(--av-mist,#DCE7F5)"/><path d="M9 21.5 Q32 26 55 21.5 L53 27 Q32 31 11 27Z" style="fill:var(--av-ink,#1B3E86)"/><rect x="14" y="31" width="36" height="3.6" style="fill:var(--av-ink,#1B3E86)"/><rect x="29.5" y="26" width="5" height="6" style="fill:var(--av-ink,#1B3E86)"/><rect x="19" y="27" width="4.4" height="28" style="fill:var(--av-ink,#1B3E86)"/><rect x="40.6" y="27" width="4.4" height="28" style="fill:var(--av-ink,#1B3E86)"/><rect x="0" y="53" width="64" height="12" style="fill:var(--av-mid,#2A4D9B)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-sakura",
      name: "Sakura",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-sakura"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-sakura)"><g transform="translate(32 32)"><ellipse cx="0" cy="-10.5" rx="6.6" ry="9.8" stroke-width=".8" transform="rotate(0)" style="fill:var(--av-paper,#F4F7FB);stroke:var(--av-pale,#AFC7E4)"/><ellipse cx="0" cy="-10.5" rx="6.6" ry="9.8" stroke-width=".8" transform="rotate(72)" style="fill:var(--av-paper,#F4F7FB);stroke:var(--av-pale,#AFC7E4)"/><ellipse cx="0" cy="-10.5" rx="6.6" ry="9.8" stroke-width=".8" transform="rotate(144)" style="fill:var(--av-paper,#F4F7FB);stroke:var(--av-pale,#AFC7E4)"/><ellipse cx="0" cy="-10.5" rx="6.6" ry="9.8" stroke-width=".8" transform="rotate(216)" style="fill:var(--av-paper,#F4F7FB);stroke:var(--av-pale,#AFC7E4)"/><ellipse cx="0" cy="-10.5" rx="6.6" ry="9.8" stroke-width=".8" transform="rotate(288)" style="fill:var(--av-paper,#F4F7FB);stroke:var(--av-pale,#AFC7E4)"/><circle r="3.2" style="fill:var(--av-sky,#5785BF)"/><circle cx="0.00" cy="-4.00" r=".9" style="fill:var(--av-mid,#2A4D9B)"/><circle cx="3.80" cy="-1.24" r=".9" style="fill:var(--av-mid,#2A4D9B)"/><circle cx="2.35" cy="3.24" r=".9" style="fill:var(--av-mid,#2A4D9B)"/><circle cx="-2.35" cy="3.24" r=".9" style="fill:var(--av-mid,#2A4D9B)"/><circle cx="-3.80" cy="-1.24" r=".9" style="fill:var(--av-mid,#2A4D9B)"/></g></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-nami",
      name: "Nami",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-nami"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-ink,#1B3E86)"/><g clip-path="url(#c-sora-nami)"><circle cx="-12" cy="12" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="12" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="12" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="12" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="12" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="12" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="12" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="12" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="12" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="12" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="12" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="12" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="12" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="12" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="12" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="12" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="12" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="12" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="12" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="12" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="24" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="24" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="24" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="24" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="24" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="24" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="24" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="24" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="24" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="24" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="24" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="24" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="24" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="24" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="24" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="24" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="36" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="36" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="36" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="36" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="36" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="36" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="36" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="36" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="36" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="36" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="36" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="36" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="36" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="36" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="36" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="36" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="36" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="36" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="36" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="36" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="48" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="48" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="48" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="0" cy="48" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="48" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="48" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="48" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="24" cy="48" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="48" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="48" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="48" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="48" cy="48" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="48" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="48" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="48" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="72" cy="48" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="60" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="60" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="60" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="-12" cy="60" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="60" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="60" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="60" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="12" cy="60" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="60" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="60" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="60" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="36" cy="60" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="60" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="60" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="60" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="60" cy="60" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="60" r="13" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="60" r="9.6" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="60" r="6.2" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/><circle cx="84" cy="60" r="3" stroke-width="1" style="fill:var(--av-ink,#1B3E86);stroke:var(--av-pale,#AFC7E4)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-kumo",
      name: "Kumo",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-kumo"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-kumo)"><circle cx="47" cy="17" r="7" style="fill:var(--av-mist,#DCE7F5)"/><rect x="9" y="19" width="34" height="5.2" rx="2.6" style="fill:var(--av-paper,#F4F7FB)"/><rect x="22" y="28" width="33" height="5.2" rx="2.6" style="fill:var(--av-mist,#DCE7F5)"/><rect x="8" y="37" width="28" height="5.2" rx="2.6" style="fill:var(--av-paper,#F4F7FB)"/><rect x="26" y="46" width="26" height="5.2" rx="2.6" style="fill:var(--av-pale,#AFC7E4)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-tsuru",
      name: "Tsuru",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-tsuru"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-paper,#F4F7FB)"/><g clip-path="url(#c-sora-tsuru)"><circle cx="32" cy="32" r="21" style="fill:var(--av-mist,#DCE7F5)"/><polygon points="17,38 33,31 50,38 34,46" style="fill:var(--av-sky,#5785BF)"/><polygon points="50,38 59,32 53,41" style="fill:var(--av-mid,#2A4D9B)"/><polygon points="17,38 9,25 13.5,24 25,34" style="fill:var(--av-ink,#1B3E86)"/><polygon points="33,31 41,12 47,36" style="fill:var(--av-light,#8FB4E8)"/><polygon points="33,31 25,15 38,34" style="fill:var(--av-mid,#2A4D9B)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-yoru",
      name: "Yoru",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-yoru"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-navy,#0B2258)"/><g clip-path="url(#c-sora-yoru)"><circle cx="26" cy="27" r="11.5" style="fill:var(--av-paper,#F4F7FB)"/><circle cx="32" cy="23.5" r="10.5" style="fill:var(--av-navy,#0B2258)"/><circle cx="46" cy="17" r="1.3" style="fill:var(--av-pale,#AFC7E4)"/><circle cx="53" cy="29" r="1" style="fill:var(--av-pale,#AFC7E4)"/><circle cx="42" cy="38" r="1.2" style="fill:var(--av-pale,#AFC7E4)"/><circle cx="16" cy="45" r="1" style="fill:var(--av-pale,#AFC7E4)"/><circle cx="50" cy="45" r="1.1" style="fill:var(--av-pale,#AFC7E4)"/><path d="M0 54 Q18 43 34 51 T64 47 V64 H0Z" style="fill:var(--av-deep,#12306F)"/><path d="M0 60 Q22 52 40 58 T64 56 V64 H0Z" style="fill:var(--av-ink,#1B3E86)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-asa",
      name: "Asa",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-asa"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-light,#8FB4E8)"/><g clip-path="url(#c-sora-asa)"><circle cx="32" cy="43" r="15" style="fill:var(--av-paper,#F4F7FB)"/><rect x="0" y="43" width="64" height="22" style="fill:var(--av-mid,#2A4D9B)"/><rect x="14" y="47" width="36" height="2" rx="1" style="fill:var(--av-pale,#AFC7E4)"/><rect x="20" y="52" width="24" height="2" rx="1" style="fill:var(--av-pale,#AFC7E4)"/><rect x="25" y="57" width="14" height="2" rx="1" style="fill:var(--av-pale,#AFC7E4)"/><rect x="5" y="22" width="14" height="3" rx="1.5" style="fill:var(--av-mist,#DCE7F5)"/><rect x="43" y="15" width="16" height="3" rx="1.5" style="fill:var(--av-mist,#DCE7F5)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-kaze",
      name: "Kaze",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-kaze"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-mist,#DCE7F5)"/><g clip-path="url(#c-sora-kaze)"><path d="M11 25 H39 a6.5 6.5 0 1 0 -6.5 -6.5" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="3" stroke-linecap="round"/><path d="M9 35 H47 a7.5 7.5 0 1 1 -7.5 7.5" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="3" stroke-linecap="round"/><path d="M16 45 H32 a4.5 4.5 0 1 1 -4.5 4.5" fill="none" style="stroke:var(--av-mid,#2A4D9B)" stroke-width="3" stroke-linecap="round"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-take",
      name: "Take",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-take"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-mid,#2A4D9B)"/><g clip-path="url(#c-sora-take)"><rect x="14" y="-2" width="7" height="70" style="fill:var(--av-pale,#AFC7E4)"/><rect x="30" y="-2" width="8" height="70" style="fill:var(--av-mist,#DCE7F5)"/><rect x="47" y="-2" width="6" height="70" style="fill:var(--av-light,#8FB4E8)"/><rect x="13" y="12" width="9" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="13" y="30" width="9" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="13" y="48" width="9" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="29" y="6" width="10" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="29" y="24" width="10" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="29" y="42" width="10" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="29" y="58" width="10" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="46" y="16" width="8" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="46" y="36" width="8" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><rect x="46" y="54" width="8" height="2.2" style="fill:var(--av-ink,#1B3E86)"/><ellipse cx="27" cy="18" rx="7" ry="2.3" style="fill:var(--av-light,#8FB4E8)" transform="rotate(-28 27 18)"/><ellipse cx="42" cy="34" rx="7" ry="2.3" style="fill:var(--av-light,#8FB4E8)" transform="rotate(24 42 34)"/><ellipse cx="25" cy="48" rx="7" ry="2.3" style="fill:var(--av-light,#8FB4E8)" transform="rotate(-18 25 48)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-chochin",
      name: "Chochin",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-chochin"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-navy,#0B2258)"/><g clip-path="url(#c-sora-chochin)"><line x1="32" y1="4" x2="32" y2="16" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="1.4"/><rect x="23" y="15" width="18" height="4.2" rx="1.2" style="fill:var(--av-light,#8FB4E8)"/><ellipse cx="32" cy="34" rx="13" ry="15.5" style="fill:var(--av-mist,#DCE7F5)"/><path d="M20 26 Q32 29 44 26" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="1.4"/><path d="M19 32 Q32 35 45 32" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="1.4"/><path d="M19.5 38 Q32 41 44.5 38" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="1.4"/><path d="M21.5 44 Q32 47 42.5 44" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="1.4"/><rect x="23" y="48.5" width="18" height="4.2" rx="1.2" style="fill:var(--av-light,#8FB4E8)"/><line x1="32" y1="53" x2="32" y2="60" style="stroke:var(--av-pale,#AFC7E4)" stroke-width="1.6"/><circle cx="32" cy="61" r="1.6" style="fill:var(--av-pale,#AFC7E4)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-mizu",
      name: "Mizu",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-mizu"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-mizu)"><circle cx="32" cy="32" r="26" fill="none" style="stroke:var(--av-paper,#F4F7FB)" stroke-width="1.7" opacity="0.35"/><circle cx="32" cy="32" r="19.5" fill="none" style="stroke:var(--av-paper,#F4F7FB)" stroke-width="1.7" opacity="0.55"/><circle cx="32" cy="32" r="13" fill="none" style="stroke:var(--av-paper,#F4F7FB)" stroke-width="1.7" opacity="0.8"/><circle cx="32" cy="32" r="5" style="fill:var(--av-paper,#F4F7FB)"/></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-sora",
      name: "Sora",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-sora"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-ink,#1B3E86)"/><g clip-path="url(#c-sora-sora)"><circle cx="46" cy="18" r="5.2" style="fill:var(--av-pale,#AFC7E4)"/><text x="32" y="43" text-anchor="middle" font-family="'Shippori Mincho','Noto Serif JP',serif" font-weight="600" font-size="31" style="fill:var(--av-paper,#F4F7FB)">空</text></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-koi",
      name: "Koi",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-koi"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-sky,#5785BF)"/><g clip-path="url(#c-sora-koi)"><circle cx="32" cy="34" r="27" fill="none" style="stroke:var(--av-paper,#F4F7FB)" stroke-width="1.2" opacity="0.22"/><circle cx="32" cy="34" r="20" fill="none" style="stroke:var(--av-paper,#F4F7FB)" stroke-width="1.2" opacity="0.3"/><path d="M20.0 59.0 Q29.0 62.0 33.0 56.0 Q28.0 66.0 34.0 71.0 Q25.0 67.0 20.0 63.0Z" style="fill:var(--av-pale,#AFC7E4)" opacity=".85"/><circle cx="43.0" cy="9.0" r="3.63" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="42.53" cy="9.82" r="3.83" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="42.08" cy="10.63" r="4.01" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="41.63" cy="11.46" r="5.99" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="41.2" cy="12.28" r="6.22" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="40.78" cy="13.11" r="6.45" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="40.37" cy="13.94" r="6.65" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="39.97" cy="14.77" r="6.85" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="39.57" cy="15.6" r="7.03" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="39.18" cy="16.44" r="7.2" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="38.8" cy="17.27" r="7.35" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="38.42" cy="18.11" r="7.49" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="38.05" cy="18.95" r="7.62" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="37.69" cy="19.79" r="7.73" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="37.32" cy="20.64" r="7.83" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.97" cy="21.48" r="7.92" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.61" cy="22.33" r="7.99" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.26" cy="23.17" r="8.06" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="35.9" cy="24.02" r="8.11" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="35.55" cy="24.87" r="8.15" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="35.2" cy="25.72" r="8.17" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="34.86" cy="26.56" r="8.19" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="34.51" cy="27.41" r="8.19" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="34.16" cy="28.27" r="8.18" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="33.81" cy="29.12" r="8.17" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="33.46" cy="29.97" r="8.14" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="33.11" cy="30.82" r="8.09" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="32.76" cy="31.68" r="8.04" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="32.41" cy="32.53" r="7.98" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="32.05" cy="33.38" r="7.91" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="31.7" cy="34.24" r="7.83" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="31.34" cy="35.1" r="7.74" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="30.98" cy="35.96" r="7.64" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="30.62" cy="36.81" r="7.53" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="30.25" cy="37.67" r="7.41" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="29.89" cy="38.54" r="7.29" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="29.52" cy="39.4" r="7.15" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="29.15" cy="40.26" r="7.01" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="28.78" cy="41.13" r="6.86" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="28.41" cy="41.99" r="6.71" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="28.03" cy="42.86" r="6.55" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="27.66" cy="43.73" r="6.38" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="27.28" cy="44.61" r="6.2" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="26.9" cy="45.48" r="6.02" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="26.52" cy="46.36" r="5.84" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="26.15" cy="47.24" r="5.65" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="25.77" cy="48.13" r="5.45" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="25.39" cy="49.01" r="5.25" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="25.01" cy="49.9" r="5.04" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="24.63" cy="50.8" r="4.83" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="24.25" cy="51.7" r="4.62" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="23.88" cy="52.6" r="4.4" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="23.5" cy="53.51" r="4.17" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="23.13" cy="54.42" r="3.94" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="22.77" cy="55.33" r="3.7" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="22.4" cy="56.25" r="3.45" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="22.04" cy="57.18" r="3.18" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="21.69" cy="58.12" r="2.89" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="21.34" cy="59.05" r="2.6" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="21.0" cy="60.0" r="2.6" style="fill:var(--av-paper,#F4F7FB)" /><circle cx="36.09" cy="19.78" r="3.8" style="fill:var(--av-ink,#1B3E86)" opacity=".92"/><circle cx="35.14" cy="29.78" r="4.6" style="fill:var(--av-mid,#2A4D9B)" opacity=".92"/><circle cx="28.14" cy="38.88" r="3.6" style="fill:var(--av-ink,#1B3E86)" opacity=".92"/><circle cx="27.36" cy="48.14" r="2.4" style="fill:var(--av-mid,#2A4D9B)" opacity=".92"/><ellipse cx="35.3" cy="20.4" rx="5.6" ry="2.2" style="fill:var(--av-pale,#AFC7E4)" transform="rotate(-50 35.3 20.4)"/><ellipse cx="48.7" cy="19.4" rx="5.6" ry="2.2" style="fill:var(--av-pale,#AFC7E4)" transform="rotate(46 48.7 19.4)"/><circle cx="39.1" cy="12.6" r="1.1" style="fill:var(--av-navy,#0B2258)" /><circle cx="44.3" cy="12.6" r="1.1" style="fill:var(--av-navy,#0B2258)" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-sensu",
      name: "Sensu",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-sensu"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-ink,#1B3E86)"/><g clip-path="url(#c-sora-sensu)"><path d="M0.21 39.10 A36 36 0 0 1 5.15 32.02 L25.29 50.00 A9 9 0 0 0 24.05 51.77Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M5.15 32.02 A36 36 0 0 1 11.64 26.31 L26.91 48.58 A9 9 0 0 0 25.29 50.00Z" style="fill:var(--av-mist,#DCE7F5)" /><path d="M11.64 26.31 A36 36 0 0 1 19.29 22.32 L28.82 47.58 A9 9 0 0 0 26.91 48.58Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M19.29 22.32 A36 36 0 0 1 27.68 20.26 L30.92 47.06 A9 9 0 0 0 28.82 47.58Z" style="fill:var(--av-mist,#DCE7F5)" /><path d="M27.68 20.26 A36 36 0 0 1 36.32 20.26 L33.08 47.06 A9 9 0 0 0 30.92 47.06Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M36.32 20.26 A36 36 0 0 1 44.71 22.32 L35.18 47.58 A9 9 0 0 0 33.08 47.06Z" style="fill:var(--av-mist,#DCE7F5)" /><path d="M44.71 22.32 A36 36 0 0 1 52.36 26.31 L37.09 48.58 A9 9 0 0 0 35.18 47.58Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M52.36 26.31 A36 36 0 0 1 58.85 32.02 L38.71 50.00 A9 9 0 0 0 37.09 48.58Z" style="fill:var(--av-mist,#DCE7F5)" /><path d="M58.85 32.02 A36 36 0 0 1 63.79 39.10 L39.95 51.77 A9 9 0 0 0 38.71 50.00Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M24.05 51.77 L0.21 39.10" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M25.29 50.00 L5.15 32.02" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M26.91 48.58 L11.64 26.31" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M28.82 47.58 L19.29 22.32" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M30.92 47.06 L27.68 20.26" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M33.08 47.06 L36.32 20.26" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M35.18 47.58 L44.71 22.32" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M37.09 48.58 L52.36 26.31" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M38.71 50.00 L58.85 32.02" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><path d="M39.95 51.77 L63.79 39.10" fill="none" style="stroke:var(--av-sky,#5785BF)" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" /><circle cx="32" cy="34" r="7" style="fill:var(--av-mid,#2A4D9B)" /><path d="M0.21 39.10 A36 36 0 0 1 63.79 39.10" fill="none" style="stroke:var(--av-ink,#1B3E86)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /><circle cx="32" cy="56" r="3.4" style="fill:var(--av-pale,#AFC7E4)" /><rect x="30.6" y="56" width="2.8" height="10" rx="1.2" style="fill:var(--av-light,#8FB4E8)" /><circle cx="32" cy="56" r="1.4" style="fill:var(--av-ink,#1B3E86)" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    },
    {
      id: "sora-kasa",
      name: "Kasa",
      group: "motif",
      svg: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img"><defs><clipPath id="c-sora-kasa"><circle cx="32" cy="32" r="30"/></clipPath></defs><circle cx="32" cy="32" r="30" style="fill:var(--av-pale,#AFC7E4)"/><g clip-path="url(#c-sora-kasa)"><circle cx="32" cy="32" r="29" style="fill:var(--av-sky,#5785BF)" opacity=".35"/><path d="M32 32 L32.00 7.00 A25 25 0 0 1 41.57 8.90Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L41.57 8.90 A25 25 0 0 1 49.68 14.32Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L49.68 14.32 A25 25 0 0 1 55.10 22.43Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L55.10 22.43 A25 25 0 0 1 57.00 32.00Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L57.00 32.00 A25 25 0 0 1 55.10 41.57Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L55.10 41.57 A25 25 0 0 1 49.68 49.68Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L49.68 49.68 A25 25 0 0 1 41.57 55.10Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L41.57 55.10 A25 25 0 0 1 32.00 57.00Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L32.00 57.00 A25 25 0 0 1 22.43 55.10Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L22.43 55.10 A25 25 0 0 1 14.32 49.68Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L14.32 49.68 A25 25 0 0 1 8.90 41.57Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L8.90 41.57 A25 25 0 0 1 7.00 32.00Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L7.00 32.00 A25 25 0 0 1 8.90 22.43Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L8.90 22.43 A25 25 0 0 1 14.32 14.32Z" style="fill:var(--av-mid,#2A4D9B)" /><path d="M32 32 L14.32 14.32 A25 25 0 0 1 22.43 8.90Z" style="fill:var(--av-paper,#F4F7FB)" /><path d="M32 32 L22.43 8.90 A25 25 0 0 1 32.00 7.00Z" style="fill:var(--av-mid,#2A4D9B)" /><circle cx="32" cy="32" r="25" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="1.6"/><path d="M32 32 L32.00 7.00" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L41.57 8.90" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L49.68 14.32" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L55.10 22.43" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L57.00 32.00" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L55.10 41.57" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L49.68 49.68" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L41.57 55.10" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L32.00 57.00" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L22.43 55.10" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L14.32 49.68" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L8.90 41.57" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L7.00 32.00" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L8.90 22.43" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L14.32 14.32" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M32 32 L22.43 8.90" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round" /><circle cx="32" cy="32" r="8" fill="none" style="stroke:var(--av-navy,#0B2258)" stroke-width=".8"/><circle cx="32" cy="32" r="4.6" style="fill:var(--av-navy,#0B2258)" /><circle cx="32" cy="32" r="2" style="fill:var(--av-pale,#AFC7E4)" /></g><circle cx="32" cy="32" r="29.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/></svg>`
    }
  ];
  // Avatar lama (karakter) -> padanan di set baru "Sora", supaya pilihan pengguna yang sudah tersimpan tidak hilang
  const LEGACY_AVATAR = { 'av-ninja':'sora-ninja','av-sensei':'sora-sensei','av-kitsune':'sora-kitsune','av-neko':'sora-maneki','av-samurai':'sora-samurai','av-miko':'sora-miko','av-scholar':'sora-gakusei','av-oni':'sora-nami','av-ronin':'sora-kaze','av-tengu':'sora-tsuru','av-geisha':'sora-chochin','av-daruma':'sora-daruma','av-tanuki':'sora-mizu','av-yokai':'sora-tsuki' };
  function _normAvId(id) { return LEGACY_AVATAR[id] || id; }

  // ── Shared modern line-icon set (feather-style, matches app-wide icon language) ──
  function _ic(name, size) {
    const P = {
      flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="3"/>',
      sparkles: '<path d="M12 3v4M12 17v4M5 12H3M21 12h-2M7.05 7.05 5.64 5.64M18.36 18.36l-1.41-1.41M7.05 16.95l-1.41 1.41M18.36 5.64l-1.41 1.41"/><circle cx="12" cy="12" r="3"/>',
      bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
      gamepad: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="13" r="1" fill="currentColor"/><circle cx="18" cy="11" r="1" fill="currentColor"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
      snowflake: '<line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
      bookopen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
      pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      library: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
      trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M5 4H3a2 2 0 0 0 0 4h2M19 4h2a2 2 0 0 1 0 4h-2"/>',
      tag: '<path d="M20.59 13.41 13.42 20.6a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/>',
      landmark: '<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12,2 21,9 3,9"/>',
      gradcap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/>',
      flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3 1.5-1.826 3.5-2.5 3.5-2.5z"/>',
      zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
      crown: '<path d="M2 18h20l-2-9-5 4-3-7-3 7-5-4z"/>',
      target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
      medal: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
      checkbadge: '<circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>',
      percent: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
      star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
      rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
      refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
      layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
      sprout: '<path d="M12 22V12M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 12C12 8 9 5 5 5c0 4 3 7 7 7z"/>',
      activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      palette: '<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c1.4 0 2-1.2 2-2 0-.5-.2-1-.5-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17c2.8 0 5-2.2 5-5 0-5.5-4.9-9.5-10-9.5z"/><circle cx="7" cy="10" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="14" cy="7" r="1.2" fill="currentColor"/><circle cx="17" cy="10" r="1.2" fill="currentColor"/>',
      lock: '<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      page: '<rect x="5" y="3" width="14" height="18" rx="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="13" y2="13"/>',
      calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="16" y1="2" x2="16" y2="6"/>',
      mountain: '<path d="M3 20 9.5 9l4 6.5 2.5-3.5L21 20Z"/>',
      bars: '<path d="M4 20h4v-5H4zM10 20h4V10h-4zM16 20h4V5h-4z"/>',
      checksq: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'
    };
    const s = size || 20;
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.star}</svg>`;
  }

  // ── Achievement Definitions ──────────────────────────────
  const ACHIEVEMENTS = [
    // Pemula — mudah didapat, cocok untuk pengguna baru
    { id: 'app_start',    cat: 'Pemula', catIcon: 'sprout', icon: mnnIcon('door'),     name: 'Selamat Datang!',      desc: 'Buka MNN Learning untuk pertama kali',   check: (d) => true },
    { id: 'vocab_first',  cat: 'Pemula', catIcon: 'sprout', icon: mnnIcon('chat'), name: 'Kosakata Pertama',     desc: 'Hafalkan 1 kosakata pertamamu',          check: (d) => d._vocabLearned >= 1 },
    { id: 'grammar_first',cat: 'Pemula', catIcon: 'sprout', icon: mnnIcon('file'), name: 'Tata Bahasa Pertama',  desc: 'Pelajari 1 poin tata bahasa',            check: (d) => d._grammarDone >= 1 },
    { id: 'quiz_first',   cat: 'Pemula', catIcon: 'sprout', icon: mnnIcon('help'),  name: 'Quiz Perdana',         desc: 'Selesaikan 1 sesi quiz apapun',          check: (d) => d._quizDone >= 1 },
    { id: 'streak_today', cat: 'Pemula', catIcon: 'sprout', icon: mnnIcon('sun'),      name: 'Belajar Hari Ini!',   desc: 'Aktif belajar setidaknya 1 hari',        check: (d) => (d.currentStreak >= 1 || d.bestStreak >= 1) },
    // Belajar
    { id: 'first_lesson', cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('play'), name: 'Pelajaran Pertama',  desc: 'Hafalkan 5 kosakata (mulai pelajaran)',  check: (d) => d._vocabLearned >= 5 },
    { id: 'vocab_10',     cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('sprout'),   name: '10 Kotoba',           desc: 'Hafalkan 10 kosakata',                   check: (d) => d._vocabLearned >= 10 },
    { id: 'vocab_50',     cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('layers'),  name: '50 Kotoba',           desc: 'Hafalkan 50 kosakata',                   check: (d) => d._vocabLearned >= 50 },
    { id: 'vocab_100',    cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('library'),   name: '100 Kotoba',          desc: 'Hafalkan 100 kosakata',                  check: (d) => d._vocabLearned >= 100 },
    { id: 'grammar_5',    cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('pen'),      name: '5 Tata Bahasa',      desc: 'Pelajari 5 poin tata bahasa',            check: (d) => d._grammarDone >= 5 },
    { id: 'grammar_10',   cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('checks'), name: '10 Tata Bahasa',      desc: 'Pelajari 10 poin tata bahasa',           check: (d) => d._grammarDone >= 10 },
    { id: 'grammar_25',   cat: 'Belajar', catIcon: 'bookopen', icon: mnnIcon('book'),  name: '25 Tata Bahasa',      desc: 'Pelajari 25 poin tata bahasa',           check: (d) => d._grammarDone >= 25 },
    // Konsisten
    { id: 'streak_3',  cat: 'Konsisten', catIcon: 'flame', icon: mnnIcon('calcheck'), name: 'Streak 3 Hari',  desc: 'Belajar 3 hari berturut-turut',  check: (d) => d.currentStreak >= 3 || d.bestStreak >= 3 },
    { id: 'streak_7',  cat: 'Konsisten', catIcon: 'flame', icon: mnnIcon('flame'),   name: 'Streak 7 Hari',  desc: 'Belajar 7 hari berturut-turut',  check: (d) => d.currentStreak >= 7 || d.bestStreak >= 7 },
    { id: 'streak_14', cat: 'Konsisten', catIcon: 'flame', icon: mnnIcon('repeat'),  name: 'Streak 14 Hari', desc: 'Belajar 14 hari berturut-turut', check: (d) => d.currentStreak >= 14 || d.bestStreak >= 14 },
    { id: 'streak_30', cat: 'Konsisten', catIcon: 'flame', icon: mnnIcon('award'), name: 'Streak 30 Hari', desc: 'Belajar 30 hari berturut-turut', check: (d) => d.currentStreak >= 30 || d.bestStreak >= 30 },
    // Skill
    { id: 'quiz_5',       cat: 'Skill', catIcon: 'activity', icon: mnnIcon('checksq'),     name: '5 Quiz Selesai',   desc: 'Selesaikan 5 sesi quiz',       check: (d) => d._quizDone >= 5 },
    { id: 'quiz_10',      cat: 'Skill', catIcon: 'activity', icon: mnnIcon('clip'),      name: '10 Quiz Selesai',  desc: 'Selesaikan 10 sesi quiz',      check: (d) => d._quizDone >= 10 },
    { id: 'quiz_50',      cat: 'Skill', catIcon: 'activity', icon: mnnIcon('gradcap'), name: '50 Quiz Selesai',  desc: 'Selesaikan 50 sesi quiz',      check: (d) => d._quizDone >= 50 },
    { id: 'accuracy_80',  cat: 'Skill', catIcon: 'activity', icon: mnnIcon('percent'),    name: 'Akurasi Master',  desc: 'Capai akurasi quiz 80%+',      check: (d) => d._bestAccuracy >= 80 },
    { id: 'level_3',      cat: 'Skill', catIcon: 'activity', icon: mnnIcon('bars'),       name: 'Level 3',          desc: 'Capai Level 3',                check: (d) => d.level >= 3 },
    { id: 'level_5',      cat: 'Skill', catIcon: 'activity', icon: mnnIcon('mountain'),     name: 'Level 5',          desc: 'Capai Level 5',                check: (d) => d.level >= 5 },
  ];

  // ── i18n helpers (achievement/category/day labels) ─────────
  const _tx  = (k, fb) => (typeof T === 'function') ? T(k, fb) : fb;
  const _txf = (k, fb, v) => (typeof TF === 'function') ? TF(k, fb, v) : fb;
  const _achName = (a) => _tx('ach.' + a.id + '.name', a.name);
  const _achDesc = (a) => _tx('ach.' + a.id + '.desc', a.desc);
  const _catName = (c) => _tx('ach.cat.' + c, c);
  const _dayWord = (n) => n === 1 ? _tx('gfy.day1', 'Hari') : _tx('gfy.dayN', 'Hari');

  // ── Level Thresholds ──────────────────────────────────────
  // Level n requires sum of 100*i for i=1..n
  function _expForLevel(n) {
    let total = 0;
    for (let i = 1; i < n; i++) total += i * 100;
    return total;
  }

  function _levelFromExp(exp) {
    let lv = 1;
    while (_expForLevel(lv + 1) <= exp) lv++;
    return lv;
  }

  function _expToNext(exp) {
    const lv = _levelFromExp(exp);
    const nextThreshold = _expForLevel(lv + 1);
    return { needed: nextThreshold - _expForLevel(lv), progress: exp - _expForLevel(lv), pct: Math.min(100, Math.round(((exp - _expForLevel(lv)) / (nextThreshold - _expForLevel(lv))) * 100)) };
  }

  // ── Default data ──────────────────────────────────────────
  const _defaultData = () => ({
    totalEXP: 0,
    level: 1,
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: '',
    unlockedAchievements: [],
    selectedAvatarId: 'sora-sora',
    _vocabLearned: 0,
    _grammarDone: 0,
    _quizDone: 0,
    _bestAccuracy: 0,
    // [STREAK FREEZE] Mulai dengan 1 freeze gratis. Nambah 1 lagi tiap
    // kelipatan 7 hari streak (maksimal disimpan 2 sekaligus), dipakai
    // otomatis kalau user kelewat PERSIS 1 hari biar streak-nya gak reset.
    streakFreezes: 1,
    _lastFreezeAwardStreak: 0,
  });

  // ── Private state ─────────────────────────────────────────
  let _d = _defaultData();
  let _rewardTimeout = null;
  let _pendingAvatarId = null;

  // ── Persistence ───────────────────────────────────────────
  const STORAGE_KEY = 'mnn_gamify';

  function _save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(_d)); } catch(e) {}
    // [PROGRESS_SYNC v2.7.4]
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
  }

  function _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        _d = Object.assign(_defaultData(), parsed);
      }
    } catch(e) { _d = _defaultData(); }
  }

  // ── Date helpers ──────────────────────────────────────────
  function _today() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  }

  function _daysDiff(a, b) {
    const da = new Date(a), db = new Date(b);
    return Math.round((db - da) / 86400000);
  }

  // ── Streak Logic ──────────────────────────────────────────
  function _trackActivity() {
    const today = _today();
    if (_d.lastActiveDate === today) {
      // Already logged today, but still re-check achievements in case data changed
      _checkAchievements();
      return;
    }
    let freezeUsed = false;
    if (_d.lastActiveDate) {
      const diff = _daysDiff(_d.lastActiveDate, today);
      if (diff === 1) {
        _d.currentStreak += 1;
      } else if (diff === 2 && (_d.streakFreezes || 0) > 0) {
        // [STREAK FREEZE] Kelewat PERSIS 1 hari (diff=2 artinya ada 1 hari
        // kosong di antaranya) — pakai freeze otomatis biar streak lanjut,
        // bukan reset ke 1.
        _d.streakFreezes -= 1;
        _d.currentStreak += 1;
        freezeUsed = true;
      } else if (diff > 1) {
        _d.currentStreak = 1; // reset — lewat lebih dari yang bisa di-cover freeze
      }
    } else {
      _d.currentStreak = 1;
    }
    _d.lastActiveDate = today;
    _d.bestStreak = Math.max(_d.bestStreak, _d.currentStreak);
    _awardFreezeIfEligible();
    _save();
    if (freezeUsed) {
      _showReward(_ic('snowflake'), _tx('gfy.freezeUsedTitle','Streak Freeze Terpakai!'), _tx('gfy.freezeUsedSub','Kemarin ke-cover otomatis — streak kamu aman.'), null);
    } else {
      _checkStreakMilestone();
    }
    // FIX v2.6.1: Always re-check achievements after activity update
    _checkAchievements();
  }

  // [STREAK FREEZE] Kasih 1 freeze baru tiap kelipatan 7 hari streak,
  // maksimal disimpan 2 sekaligus biar gak numpuk gak kepake.
  function _awardFreezeIfEligible() {
    const MAX_FREEZES = 2;
    if (_d.currentStreak > 0 && _d.currentStreak % 7 === 0 && _d.currentStreak !== _d._lastFreezeAwardStreak) {
      _d._lastFreezeAwardStreak = _d.currentStreak;
      if ((_d.streakFreezes || 0) < MAX_FREEZES) {
        _d.streakFreezes = (_d.streakFreezes || 0) + 1;
      }
    }
  }

  function _checkStreakMilestone() {
    const milestones = [3, 7, 14, 30];
    const labels = { 3: _tx('gfy.ms3','Awal Konsisten!'), 7: _tx('gfy.ms7','Seminggu Stabil!'), 14: _tx('gfy.ms14','Dua Minggu Disiplin!'), 30: _tx('gfy.ms30','Satu Bulan Master!') };
    if (milestones.includes(_d.currentStreak)) {
      _showReward(_ic('flame'), _txf('gfy.streakTitle','Streak {n} Hari!',{n:_d.currentStreak}), labels[_d.currentStreak], null);
    }
  }

  // ── EXP Logic ─────────────────────────────────────────────
  const EXP_MAP = { lesson: 50, quiz: 30, review: 10 };

  function _addEXP(type) {
    _trackActivity();
    const gain = EXP_MAP[type] || 10;
    const oldLevel = _levelFromExp(_d.totalEXP);
    _d.totalEXP += gain;
    const newLevel = _levelFromExp(_d.totalEXP);
    _d.level = newLevel;

    // Sync vocab/quiz counts from STATE if available
    try {
      if (type === 'review' && window.STATE && window.STATE.learnedCards) {
        _d._vocabLearned = Math.max(_d._vocabLearned, window.STATE.learnedCards.size);
      }
      if (type === 'quiz') _d._quizDone += 1;
    } catch(e) {}

    _save();
    _showReward(mnnIcon('trend', 28), `+${gain} EXP`, `${type === 'lesson' ? _tx('gfy.expLesson','Pelajaran selesai') : type === 'quiz' ? _tx('gfy.expQuiz','Quiz selesai') : _tx('gfy.expVocab','Kosakata dihafal')}`, gain);

    if (newLevel > oldLevel) {
      setTimeout(() => _showLevelUp(newLevel), 800);
    }

    _checkAchievements();
    _renderDashboardWidget();
  }

  // ── Achievement Logic ─────────────────────────────────────
  function _checkAchievements() {
    // FIX v2.6.3: gunakan STATE langsung (bukan window.STATE) + localStorage fallback
    try {
      const rawL = localStorage.getItem('mnn_learned');
      const rawB = localStorage.getItem('mnn_bunpou_prog');
      // Vocab count: prioritas STATE, fallback localStorage
      const vocabCount = (typeof STATE !== 'undefined' && STATE.learnedCards && STATE.learnedCards.size > 0)
          ? STATE.learnedCards.size
          : (window.STATE?.learnedCards?.size > 0 ? window.STATE.learnedCards.size : 0)
          || (rawL ? JSON.parse(rawL).length : 0);
      if (vocabCount > 0) _d._vocabLearned = Math.max(_d._vocabLearned, vocabCount);
      // Grammar count: prioritas STATE, fallback localStorage
      const bpSrc = (typeof STATE !== 'undefined' && STATE.bunpouProgress)
          ? STATE.bunpouProgress
          : (window.STATE?.bunpouProgress || (rawB ? JSON.parse(rawB) : null));
      if (bpSrc) {
        const bpCount = Object.values(bpSrc).filter(Boolean).length;
        if (bpCount > 0) _d._grammarDone = Math.max(_d._grammarDone, bpCount);
      }
    } catch(e) {}

    let newUnlocks = [];
    for (const ach of ACHIEVEMENTS) {
      if (!_d.unlockedAchievements.includes(ach.id)) {
        if (ach.check(_d)) {
          _d.unlockedAchievements.push(ach.id);
          newUnlocks.push(ach);
        }
      }
    }
    if (newUnlocks.length) {
      _save();
      newUnlocks.forEach((ach, i) => {
        setTimeout(() => {
          _showReward(ach.icon, _tx('gfy.achUnlock','Achievement Unlock!'), _achName(ach), null);
        }, i * 1200);
      });
    }
  }

  // ── Reward Popup ──────────────────────────────────────────
  function _showReward(icon, title, sub, exp) {
    const popup = document.getElementById('gfy-reward-popup');
    if (!popup) return;
    // Jangan menimpa panduan awal: tunda sampai onboarding ditutup
    var _onbPending = false; try { _onbPending = !localStorage.getItem('mnn_onb_v1'); } catch (e) {}
    if (_onbPending || document.body.classList.contains('onb-open')) { setTimeout(function () { _showReward(icon, title, sub, exp); }, 1500); return; }

    popup.querySelector('.gfy-reward-icon').innerHTML = icon;
    popup.querySelector('.gfy-reward-title').textContent = title;
    popup.querySelector('.gfy-reward-sub').textContent = sub;
    const badge = popup.querySelector('.gfy-exp-badge');
    if (exp !== null && exp !== undefined) {
      badge.style.display = '';
      badge.textContent = '+' + exp + ' EXP';
    } else {
      badge.style.display = 'none';
    }

    popup.classList.remove('show');
    clearTimeout(_rewardTimeout);
    // Force reflow
    popup.offsetHeight;
    popup.classList.add('show');
    _rewardTimeout = setTimeout(() => popup.classList.remove('show'), 2800);
  }

  function _showLevelUp(level) {
    const overlay = document.getElementById('gfy-levelup-overlay');
    if (!overlay) return;
    const numEl = overlay.querySelector('.gfy-levelup-num');
    const subEl = overlay.querySelector('.gfy-levelup-sub');
    if (numEl) numEl.textContent = level;
    if (subEl) {
      const msgs = [_tx('gfy.lvMsg0','Bagus! Terus belajar!'), _tx('gfy.lvMsg1','Luar biasa!'), _tx('gfy.lvMsg2','Kamu semakin hebat!'), _tx('gfy.lvMsg3','Tak terbendung!'), _tx('gfy.lvMsg4','Legenda berjalan!')];
      subEl.textContent = msgs[Math.min(level - 2, msgs.length - 1)] || _tx('gfy.lvMsgDefault','Terus semangat!');
    }
    const _btnEl = overlay.querySelector('.gfy-levelup-btn');
    if (_btnEl) _btnEl.textContent = _tx('gfy.levelUpContinue','Lanjutkan');
    overlay.classList.add('show');
  }

  // ── Avatar Helpers ────────────────────────────────────────
  function _getAvatar(id) {
    id = _normAvId(id);
    return AVATARS.find(a => a.id === id) || AVATARS.find(a => a.id === 'sora-sora') || AVATARS[0];
  }

  function _getAvatarSvg(id) {
    return _getAvatar(id).svg;
  }

  // ── Dashboard Widget Renderer ─────────────────────────────
  function _renderDashboardWidget() {
    const hero = document.getElementById('gfy-dashboard-hero');
    if (!hero) return;

    const lv = _d.level;
    const { progress, needed, pct } = _expToNext(_d.totalEXP);
    const streak = _d.currentStreak;
    const avSvg = _getAvatarSvg(_d.selectedAvatarId);

    // Unlock count
    const unlockCount = _d.unlockedAchievements.length;
    const totalAch = ACHIEVEMENTS.length;

    // Streak pill class
    const streakClass = streak >= 7 ? 'hot' : '';

    hero.innerHTML = `
      <div class="gfy2">
        <div class="gfy2-top">
          <div class="gfy-avatar-wrap">
            <div class="gfy-avatar-circle" onclick="GAMIFY.openAvatarModal()" title="${_tx('gfy.chooseAvatar','Pilih Avatar')}">
              ${avSvg}
            </div>
            <div class="gfy-level-badge">Lv.${lv}</div>
          </div>
          <div class="gfy2-main">
            <div class="gfy2-row">
              <span class="gfy2-level">${_tx('gfy.level','Level')} ${lv}</span>
              <span class="gfy2-meta"><span class="gfy2-streak ${streakClass}">${_tx('gfy.streakWord','Streak')} ${streak} ${_dayWord(streak)}</span><span class="gfy2-freeze" title="${_tx('gfy.freezeTip','Streak Freeze — otomatis dipakai kalau kamu kelewat 1 hari, biar streak gak reset')}">${_tx('gfy.freezeWord','Freeze')} ${_d.streakFreezes || 0}</span></span>
            </div>
            <div class="gfy2-exp"><span>${progress} / ${needed} EXP</span><span>${_d.totalEXP} ${_tx('gfy.total','Total')}</span></div>
            <div class="gfy2-track"><div class="gfy2-fill" style="width:${pct}%"></div></div>
          </div>
        </div>
        <div id="gfy-streak-milestones"></div>
        <button class="gfy2-ach" type="button" onclick="navigateTo('achievements')">
          <span class="gfy2-ach-text">${_tx('gfy.achievements','Achievement')}</span>
          <span class="gfy2-ach-bar"><i style="width:${totalAch ? Math.round(unlockCount / totalAch * 100) : 0}%"></i></span>
          <span class="gfy2-ach-count">${unlockCount}/${totalAch}</span>
          <span class="gfy2-ach-chev" aria-hidden="true"></span>
        </button>
      </div>
    `;

    _renderStreakMilestones();
  }

  function _renderStreakMilestones() {
    const el = document.getElementById('gfy-streak-milestones');
    if (!el) return;
    const milestones = [
      { day: 3,  label: _tx('gfy.msLabel3','Konsisten') },
      { day: 7,  label: _tx('gfy.msLabel7','Stabil') },
      { day: 14, label: _tx('gfy.msLabel14','Disiplin') },
      { day: 30, label: _tx('gfy.msLabel30','Master') },
    ];
    const streak = Math.max(_d.currentStreak, _d.bestStreak);
    const next = milestones.find(m => streak < m.day);
    const hint = next
      ? _tx('gfy.nextGoal','Target berikutnya: {d} hari').replace('{d}', next.day)
      : _tx('gfy.allGoals','Semua target streak tercapai!');
    let prev = 0;
    el.innerHTML = `<div class="gfy2-goals">
      <div class="gfy2-goals-head"><span>${_tx('gfy.streakGoals','Target streak')}</span><span>${hint}</span></div>
      <div class="gfy2-rail">` +
      milestones.map(m => {
        const p = Math.max(0, Math.min(1, (streak - prev) / (m.day - prev)));
        prev = m.day;
        return `
        <div class="gfy2-seg ${streak >= m.day ? 'reached' : ''}">
          <div class="gfy2-seg-bar"><i style="width:${Math.round(p * 100)}%"></i></div>
          <span class="gfy2-seg-day">${m.day}<small>${_tx('gfy.daysShort','hari')}</small></span>
          <span class="gfy2-seg-name">${m.label}</span>
        </div>`;
      }).join('') +
      `</div></div>`;
  }

  // ── Avatar Modal ──────────────────────────────────────────
  function _openAvatarModal() {
    _pendingAvatarId = _normAvId(_d.selectedAvatarId);
    const modal = document.getElementById('gfy-avatar-modal');
    if (!modal) return;

    const grid = modal.querySelector('.gfy-avatar-grid');
    const _avItem = av => `
      <div class="gfy-av-item ${av.id === _pendingAvatarId ? 'selected' : ''}"
           data-avid="${av.id}"
           onclick="GAMIFY._selectAvatarPreview('${av.id}')">
        ${av.svg}
        <span class="gfy-av-name">${av.name}</span>
      </div>`;
    const _avGroups = [['char', _tx('gfy.avGroupChar','Karakter')], ['motif', _tx('gfy.avGroupMotif','Motif & Pemandangan')]];
    grid.innerHTML = _avGroups.map(([g, lab]) =>
      `<div class="gfy-av-group">${lab}</div>` + AVATARS.filter(av => (av.group || 'motif') === g).map(_avItem).join('')
    ).join('');

    const _tt = modal.querySelector('.gfy-avatar-title'); if (_tt) _tt.textContent = _tx('gfy.avatarTitle','Pilih Avatar');
    const _ts = modal.querySelector('.gfy-avatar-sub');   if (_ts) _ts.textContent = _tx('gfy.avatarSub','Tampilan di dashboard & profil kamu');
    const _tc = modal.querySelector('.gfy-avatar-confirm'); if (_tc) _tc.textContent = _tx('gfy.avatarApply','Terapkan Avatar');
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function _selectAvatarPreview(id) {
    _pendingAvatarId = id;
    document.querySelectorAll('.gfy-av-item').forEach(el => {
      el.classList.toggle('selected', el.dataset.avid === id);
    });
  }

  function _confirmAvatar() {
    if (!_pendingAvatarId) return;
    _d.selectedAvatarId = _pendingAvatarId;
    _save();
    _closeAvatarModal();
    _renderDashboardWidget();
    _updateHeaderAvatar();
    // Refresh profile sheet avatar if profile panel is currently open
    const profilePanel = document.getElementById('profile-panel-inner');
    if (profilePanel) {
      const bigAvEl = profilePanel.querySelector('.profile-avatar-big');
      if (bigAvEl) { bigAvEl.style.fontSize = '0'; bigAvEl.innerHTML = _getAvatarSvg(_d.selectedAvatarId); }
    }
    _showReward(mnnIcon('user', 28), _tx('gfy.avatarUpdated','Avatar diperbarui!'), _tx('gfy.avatarUpdatedSub','Tampilan baru sudah diterapkan'), null);
  }

  function _closeAvatarModal() {
    const modal = document.getElementById('gfy-avatar-modal');
    if (modal) modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  // ── Header Avatar Sync ────────────────────────────────────
  function _updateHeaderAvatar() {
    const icon = document.getElementById('profile-avatar-icon');
    if (!icon) return;
    // Only replace with SVG if user is NOT logged in (to not break auth state)
    // We show SVG inside profile button when user is in guest mode or logged in
    // We inject a tiny SVG wrapper
    if (icon.tagName === 'SPAN') {
      const avSvg = _getAvatarSvg(_d.selectedAvatarId);
      icon.innerHTML = avSvg;
      icon.style.display = 'flex';
      icon.style.alignItems = 'center';
      icon.style.justifyContent = 'center';
      icon.style.width = '100%';
      icon.style.height = '100%';
    }
  }

  // ── Profile Panel Extension ───────────────────────────────
  function _renderProfileGamifySection() {
    const lv = _d.level;
    const { pct } = _expToNext(_d.totalEXP);
    const unlockCount = _d.unlockedAchievements.length;

    return `
      <div class="gfy-profile-section">
        <div class="gfy-profile-row">
          <div class="gfy-prf-stat">
            <div class="gfy-prf-val">Lv.${lv}</div>
            <div class="gfy-prf-lbl">${_tx('gfy.level','Level')}</div>
          </div>
          <div class="gfy-prf-stat">
            <div class="gfy-prf-val">${_d.totalEXP}</div>
            <div class="gfy-prf-lbl">${_tx('gfy.totalExp','Total EXP')}</div>
          </div>
          <div class="gfy-prf-stat">
            <div class="gfy-prf-val">${(typeof icon==='function') ? icon('flame',14) : ''}${_d.currentStreak}</div>
            <div class="gfy-prf-lbl">${_tx('gfy.streakDays','Streak Hari')}</div>
          </div>
          <div class="gfy-prf-stat">
            <div class="gfy-prf-val">${unlockCount}</div>
            <div class="gfy-prf-lbl">${_tx('gfy.achievements','Achievement')}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:center;gap:5px;font-size:10.5px;color:rgba(255,255,255,.6);margin-bottom:10px">
          ${(typeof icon==='function') ? icon('snowflake',11) : ''} <span>${_d.streakFreezes || 0} ${(_d.streakFreezes || 0) === 1 ? _tx('gfy.freezeOne','Streak Freeze tersedia') : _tx('gfy.freezeMany','Streak Freeze tersedia')}</span>
        </div>
        <div class="gfy-exp-bar-wrap">
          <div class="gfy-exp-label">
            <span>${_tx('gfy.expToLevel','EXP ke Level')} ${lv+1}</span><span>${pct}%</span>
          </div>
          <div class="gfy-exp-track">
            <div class="gfy-exp-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <button class="gfy-avatar-change-btn" onclick="GAMIFY.openAvatarModal()">
          <span style="width:22px;height:22px;display:inline-flex">${_getAvatarSvg(_d.selectedAvatarId)}</span>
          ${_tx('gfy.changeAvatar','Ganti Avatar')}
        </button>
      </div>
    `;
  }

  // ── Achievements Page ─────────────────────────────────────
  function _catColor(cat) {
    return { 'Pemula': '#10b981', 'Belajar': '#3b82f6', 'Konsisten': '#f59e0b', 'Skill': '#8b5cf6' }[cat] || '#c0392b';
  }
  let _achFilter = 'all';
  function _setAchFilter(c) { _achFilter = c; _renderAchievementsPage(); }

  function _renderAchievementsPage() {
    const page = document.getElementById('page-achievements');
    if (!page) return;

    const cats = [...new Set(ACHIEVEMENTS.map(a => a.cat))];
    const total = ACHIEVEMENTS.length;
    const got = _d.unlockedAchievements.length;
    const pct = total ? Math.round((got / total) * 100) : 0;
    const shown = _achFilter === 'all' ? cats : cats.filter(c => c === _achFilter);
    const chip = (key, label) => `<button type="button" class="ach2-chip${_achFilter === key ? ' on' : ''}" onclick="GAMIFY._setAchFilter('${key}')">${label}</button>`;

    page.innerHTML = `
      <header class="pg-head">
        <div class="pg-head-text">
          <p class="pg-kicker">${_tx('ach.kicker','Progres')}</p>
          <h1 class="pg-title">${_tx('ach.title','Achievement')}</h1>
          <p class="pg-sub">${got} / ${total} ${_tx('ach.unlockedSuffix','di-unlock')}</p>
        </div>
        <div class="pg-icon" style="color:var(--mnn-red);background:rgba(var(--mnn-red-rgb),.1);border-color:rgba(var(--mnn-red-rgb),.22)">${mnnIcon('award', 26)}</div>
      </header>
      <div class="ach2-summary">
        <div class="ach2-sum-top"><span class="ach2-sum-pct">${pct}%</span><span class="ach2-sum-of">${got} / ${total}</span></div>
        <div class="ach2-sum-track"><div class="ach2-sum-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="ach2-filters">${chip('all', _tx('ach.all','Semua'))}${cats.map(c => chip(c, _catName(c))).join('')}</div>
    ` + shown.map(cat => {
      const items = ACHIEVEMENTS.filter(a => a.cat === cat);
      const cColor = _catColor(cat);
      const done = items.filter(a => _d.unlockedAchievements.includes(a.id)).length;
      return `
        <section class="ach2-cat">
          <div class="ach2-cat-head">
            <span class="ach2-cat-ic" style="color:${cColor};background:${cColor}1f">${mnnIcon(({Pemula:'sprout',Belajar:'book',Konsisten:'flame',Skill:'trend'})[cat] || 'award', 15)}</span>
            <span class="ach2-cat-name">${_catName(cat)}</span>
            <span class="ach2-cat-count">${done}/${items.length}</span>
          </div>
          <div class="ach2-list">
            ${items.map(ach => {
              const unlocked = _d.unlockedAchievements.includes(ach.id);
              return `
                <div class="ach2-row ${unlocked ? 'on' : 'off'}">
                  <div class="ach2-ic" style="${unlocked ? `color:${cColor};background:${cColor}1f` : ''}">${ach.icon}</div>
                  <div class="ach2-txt">
                    <div class="ach2-name">${_achName(ach)}</div>
                    <div class="ach2-desc">${_achDesc(ach)}</div>
                  </div>
                  <div class="ach2-state">${unlocked ? `<span class="ach2-check" style="background:${cColor}">${_ic('check', 11)}</span>` : `<span class="ach2-lock">${_ic('lock', 13)}</span>`}</div>
                </div>`;
            }).join('')}
          </div>
        </section>`;
    }).join('');
  }

  function _showAchDetail(id) {
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return;
    const unlocked = _d.unlockedAchievements.includes(id);
    _showReward(ach.icon, _achName(ach), unlocked ? _tx('gfy.alreadyUnlocked','Sudah di-unlock!') : _achDesc(ach), null);
  }

  // ── Init & Hooks ──────────────────────────────────────────
  function _init() {
    _load();
    // FIX v2.6.1: Track activity on every app open so streak always increments
    _trackActivity();
    // Check achievements on every init (catches app_start + any already-earned)
    _checkAchievements();

    // Inject reward popup if not present
    if (!document.getElementById('gfy-reward-popup')) {
      const popup = document.createElement('div');
      popup.id = 'gfy-reward-popup';
      popup.innerHTML = `<div class="gfy-reward-inner">
        <div class="gfy-reward-icon">${mnnIcon('award', 28)}</div>
        <div class="gfy-reward-text">
          <div class="gfy-reward-title">—</div>
          <div class="gfy-reward-sub">—</div>
        </div>
        <div class="gfy-exp-badge">+10 EXP</div>
      </div>`;
      document.body.appendChild(popup);
    }

    // Inject level-up overlay if not present
    if (!document.getElementById('gfy-levelup-overlay')) {
      const ov = document.createElement('div');
      ov.id = 'gfy-levelup-overlay';
      ov.innerHTML = `<div class="gfy-levelup-card">
        <div class="gfy-lv-orn"></div>
        <div class="gfy-lv-badge"><span class="gfy-levelup-num">2</span></div>
        <div class="gfy-lv-body">
          <div class="gfy-levelup-label">Level Up!</div>
          <div class="gfy-levelup-sub">${_tx('gfy.lvlGood','Bagus!')}</div>
          <button class="gfy-levelup-btn" onclick="document.getElementById('gfy-levelup-overlay').classList.remove('show')">${_tx('gfy.continue','Lanjutkan')}</button>
        </div>
      </div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click', function(e) {
        if (e.target === ov) ov.classList.remove('show');
      });
    }

    // Inject avatar modal if not present
    if (!document.getElementById('gfy-avatar-modal')) {
      const modal = document.createElement('div');
      modal.id = 'gfy-avatar-modal';
      modal.innerHTML = `
        <div class="gfy-avatar-bg" onclick="GAMIFY.closeAvatarModal()"></div>
        <div class="gfy-avatar-sheet">
          <div class="gfy-avatar-handle"></div>
          <div class="gfy-avatar-title">${_tx('gfy.chooseAvatar','Pilih Avatar')}</div>
          <div class="gfy-avatar-sub">${_tx('gfy.avatarSub','Tampilan di dashboard & profil kamu')}</div>
          <div class="gfy-avatar-grid"></div>
          <button class="gfy-avatar-confirm" onclick="GAMIFY._confirmAvatar()">${_tx('gfy.applyAvatar','Terapkan Avatar')}</button>
        </div>`;
      document.body.appendChild(modal);
    }

    // Inject achievements page if not present
    if (!document.getElementById('page-achievements')) {
      // Must inject inside <main> so navigateTo() layout works correctly
      const mainContent = document.querySelector('main.main-content') ||
                          document.querySelector('main') ||
                          document.getElementById('app');
      if (mainContent) {
        const pg = document.createElement('section');
        pg.className = 'page';
        pg.id = 'page-achievements';
        pg.style.cssText = 'display:none;flex-direction:column;gap:0;padding:16px;overflow-y:auto;';
        mainContent.appendChild(pg);
      }
    }

    // Sinkronisasi _vocabLearned & _grammarDone dari STATE saat init
    // (mencegah achievement tidak terpicu jika data sudah ada sebelum gamify patch aktif)
    // FIX v2.6.3: pakai STATE langsung + localStorage fallback
    try {
      const rawL2 = localStorage.getItem('mnn_learned');
      const rawB2 = localStorage.getItem('mnn_bunpou_prog');
      const initVocab = (typeof STATE !== 'undefined' && STATE.learnedCards && STATE.learnedCards.size > 0)
          ? STATE.learnedCards.size
          : (window.STATE?.learnedCards?.size || 0)
          || (rawL2 ? JSON.parse(rawL2).length : 0);
      if (initVocab > 0) _d._vocabLearned = Math.max(_d._vocabLearned, initVocab);
      const bpSrc2 = (typeof STATE !== 'undefined' && STATE.bunpouProgress)
          ? STATE.bunpouProgress
          : (window.STATE?.bunpouProgress || (rawB2 ? JSON.parse(rawB2) : null));
      if (bpSrc2) {
        const gc = Object.values(bpSrc2).filter(Boolean).length;
        if (gc > 0) _d._grammarDone = Math.max(_d._grammarDone, gc);
      }
      _save();
      // FIX v2.6.3: check achievements immediately after sync
      _checkAchievements();
    } catch(e) {}

    // Render dashboard widget on load
    setTimeout(() => {
      _renderDashboardWidget();
      _updateHeaderAvatar();
      _checkAchievements();
    }, 400);

    // Patch openProfileSheet to inject back/close button
    if (typeof window.openProfileSheet === 'function') {
      const _origOpenSheet = window.openProfileSheet;
      window.openProfileSheet = function() {
        _origOpenSheet.apply(this, arguments);
        // Add back button after renderProfilePanel sets innerHTML
        const panel = document.getElementById('profile-panel-inner');
        if (panel && !panel.querySelector('.gfy-sheet-back-btn')) {
          const btn = document.createElement('button');
          btn.className = 'gfy-sheet-back-btn';
          btn.innerHTML = _tx('profile.backToDashboard','← Kembali ke Dashboard');
          btn.style.cssText = [
            'align-self:flex-start',
            'background:var(--bg-card)',
            'border:1px solid var(--border-strong)',
            'border-radius:10px',
            'color:var(--text-secondary)',
            'font-size:12px',
            'font-weight:700',
            'cursor:pointer',
            'font-family:"DM Sans",sans-serif',
            'padding:7px 14px',
            'display:flex',
            'align-items:center',
            'gap:6px',
            'margin-bottom:8px',
            'transition:color .18s,border-color .18s',
          ].join(';');
          btn.onmouseenter = function() {
            this.style.color = 'var(--accent-primary)';
            this.style.borderColor = 'rgba(var(--accent-t1-rgb),.5)';
          };
          btn.onmouseleave = function() {
            this.style.color = 'var(--text-secondary)';
            this.style.borderColor = 'var(--border-strong)';
          };
          btn.onclick = function() {
            if (typeof closeProfileSheet === 'function') closeProfileSheet();
          };
          // Insert right after the drag handle
          const handle = panel.querySelector('.profile-sheet-handle');
          if (handle && handle.nextSibling) {
            panel.insertBefore(btn, handle.nextSibling);
          } else {
            panel.insertBefore(btn, panel.firstChild);
          }
        }
      };
    }

    // Patch updateProfileUI to also update header avatar
    if (typeof window.updateProfileUI === 'function') {
      const _origPUI = window.updateProfileUI;
      window.updateProfileUI = function() {
        _origPUI.apply(this, arguments);
        // Only show gamify SVG when icon is showing emoji (not photo)
        setTimeout(_updateHeaderAvatar, 50);
      };
    }

    // ── Monkey-patch key functions ──────────────────────────

    // 1. toggleLearnedCard → EXP on marking as learned
    if (typeof window.toggleLearnedCard === 'function') {
      const _orig = window.toggleLearnedCard;
      window.toggleLearnedCard = function() {
        const sizeBefore = (window.STATE && window.STATE.learnedCards) ? window.STATE.learnedCards.size : 0;
        _orig.apply(this, arguments);
        const sizeAfter = (window.STATE && window.STATE.learnedCards) ? window.STATE.learnedCards.size : 0;
        if (sizeAfter > sizeBefore) {
          _addEXP('review');
          _d._vocabLearned = sizeAfter;
          _save();
          // FIX v2.6.2: trigger achievement check immediately after vocab learned
          _checkAchievements();
        }
        // [FIX v2.6.4 -> REMOVED v3.3] counter widget sudah dicabut, gak perlu refresh lagi
      };
    }

    // 2. renderQuizResult → EXP on quiz finish
    if (typeof window.renderQuizResult === 'function') {
      const _origQR = window.renderQuizResult;
      window.renderQuizResult = function() {
        _origQR.apply(this, arguments);
        const score = window.STATE ? window.STATE.quizScore : 0;
        const total = window.STATE ? (window.STATE.quizData || []).length : 10;
        _addEXP('quiz');
        if (total > 0) {
          const acc = Math.round((score / total) * 100);
          _d._bestAccuracy = Math.max(_d._bestAccuracy || 0, acc);
          _save();
        }
        _checkAchievements();
      };
    }

    // 3. navigateTo → refresh widget when going to dashboard
    if (typeof window.navigateTo === 'function') {
      const _origNav = window.navigateTo;
      window.navigateTo = function(page) {
        // Hide achievement page inline style before navigateTo runs (fixes display:flex not being cleared)
        const achPage = document.getElementById('page-achievements');
        if (achPage) {
          achPage.style.display = '';
          achPage.classList.remove('active');
        }
        _origNav.apply(this, arguments);
        if (page === 'dashboard') {
          setTimeout(_renderDashboardWidget, 50);
        }
        if (page === 'achievements') {
          if (achPage) {
            achPage.classList.add('active');
            achPage.style.display = 'flex';
          }
          _renderAchievementsPage();
        }
      };
    }

    // 4. Grammar EXP — observe bunpouProgress via STATE.save
    if (window.STATE && typeof window.STATE.save === 'function') {
      const _origSave = window.STATE.save.bind(window.STATE);
      // Inisialisasi _prevGrammarCount dari data yang SUDAH ADA di STATE
      // agar panggilan STATE.save pertama tidak dihitung sebagai grammar baru
      let _prevGrammarCount = Object.values(window.STATE.bunpouProgress || {}).filter(Boolean).length;
      window.STATE.save = function() {
        const newCount = Object.values(window.STATE.bunpouProgress || {}).filter(Boolean).length;
        if (newCount > _prevGrammarCount) {
          _d._grammarDone = newCount;
          _save();
          _addEXP('lesson');
          _checkAchievements();
        }
        _prevGrammarCount = newCount;
        _origSave();
      };
    }

    console.log('[GAMIFY] Initialized. Level:', _d.level, '| Streak:', _d.currentStreak, '| EXP:', _d.totalEXP);
  }

  // ── Public API ────────────────────────────────────────────
  return {
    init: _init,
    addEXP: _addEXP,
    trackActivity: _trackActivity,
    renderDashboardWidget: _renderDashboardWidget,
    renderAchievementsPage: _renderAchievementsPage,
    getAchievementCounts: function () { return { got: _d.unlockedAchievements.length, total: ACHIEVEMENTS.length }; },
    _setAchFilter: _setAchFilter,
    openAvatarModal: _openAvatarModal,
    closeAvatarModal: _closeAvatarModal,
    _selectAvatarPreview: _selectAvatarPreview,
    _confirmAvatar: _confirmAvatar,
    _showAchDetail: _showAchDetail,
    getProfileSection: _renderProfileGamifySection,
    getData: () => ({ ..._d }),
    getAvatarSvg: _getAvatarSvg,
    getSelectedAvatarId: () => _normAvId(_d.selectedAvatarId),
  };
})();

// ── Auto-init after DOM ready ──────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(GAMIFY.init, 600));
} else {
  setTimeout(GAMIFY.init, 600);
}

// ── Global refreshAchievements — call whenever progress changes ──
// FIX v2.6.1: Central function to re-evaluate all achievements
function refreshAchievements() {
  if (typeof GAMIFY !== 'undefined' && GAMIFY.trackActivity) {
    GAMIFY.trackActivity();
  }
}


const JLPT_MODULE = (() => {
  let _activeFilter = 'all';

  // Heuristic: Book1 vocab (lessonId 1-25) = N5, Book2 (26-50) = N4
  // master_kotoba: id kotoba_0001..1000 = N5, 1001..1949 = N4
  function getLevel(v) {
    // DB vocab: check lessonId
    if (v.lessonId) {
      const lid = parseInt(v.lessonId, 10);
      if (lid >= 1 && lid <= 25)  return 'N5';
      if (lid >= 26 && lid <= 50) return 'N4';
    }
    // book field on vocab
    if (v._book === 'book1' || v.book === 'book1') return 'N5';
    if (v._book === 'book2' || v.book === 'book2') return 'N4';
    // master_kotoba by id number
    if (v._id || v.id) {
      const raw = String(v._id || v.id).replace(/[^0-9]/g,'');
      const num = parseInt(raw, 10);
      if (!isNaN(num)) {
        if (num <= 1000) return 'N5';
        return 'N4';
      }
    }
    // DB vocab without lessonId — derive from source book
    if (v._src === 'master') {
      return 'N5'; // fallback
    }
    return 'N5';
  }

  function setFilter(level, el) {
    _activeFilter = level;
    document.querySelectorAll('.jlpt-chip').forEach(c => c.classList.remove('active'));
    if (el) el.classList.add('active');
    // Also reset any book filter to 'all' to avoid double-filter confusion
    renderKotobaPage();
    _renderMini();
  }

  function getActiveFilter() { return _activeFilter; }

  function matchesFilter(v) {
    if (_activeFilter === 'all') return true;
    return getLevel(v) === _activeFilter;
  }

  // Count totals for stats
  function getCounts() {
    const all = getKotobaAllVocab ? getKotobaAllVocab() : [];
    const n5 = all.filter(v => getLevel(v) === 'N5');
    const n4 = all.filter(v => getLevel(v) === 'N4');
    const n3 = all.filter(v => getLevel(v) === 'N3');
    const learned = window.STATE ? window.STATE.learnedCards : new Set();
    function learnedCount(arr) {
      return arr.filter(v => {
        const k = (v.kana||v.kanji||v.jp||'') + '||' + v.arti;
        return learned.has(k);
      }).length;
    }
    return {
      n5: { total: n5.length, learned: learnedCount(n5) },
      n4: { total: n4.length, learned: learnedCount(n4) },
      n3: { total: n3.length, learned: learnedCount(n3) },
    };
  }

  function _renderMini() {
    const el = document.getElementById('jlpt-progress-mini');
    if (!el) return;
    if (_activeFilter === 'all') { el.innerHTML=''; return; }
    const counts = getCounts();
    const c = counts[_activeFilter.toLowerCase()];
    if (!c) return;
    const pct = c.total > 0 ? Math.round((c.learned / c.total) * 100) : 0;
    const color = _activeFilter==='N5'?'#34d399':_activeFilter==='N4'?'#4a9eff':'#fb923c';
    el.innerHTML = `<div class="jlpt-progress-wrap" style="margin-top:4px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span style="font-size:11px;font-weight:700;color:var(--text-muted)">Progress ${_activeFilter}</span>
        <span style="font-size:12px;font-weight:800;color:${color}">${c.learned} / ${c.total} ${T('st.wordsMemorized','kata hafal')}</span>
      </div>
      <div style="height:6px;background:var(--border-strong);border-radius:99px;overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${color};border-radius:99px;transition:width .6s ease"></div>
      </div>
    </div>`;
  }

  function renderStatsProgress(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const counts = getCounts();
    const levels = [
      { key:'n5', label:'N5', cls:'jlpt-n5', color:'#34d399' },
      { key:'n4', label:'N4', cls:'jlpt-n4', color:'#4a9eff' },
    ];
    el.innerHTML = `<div class="jlpt-progress-wrap">
      ${levels.map(lv => {
        const c = counts[lv.key];
        const pct = c.total > 0 ? Math.round((c.learned/c.total)*100) : 0;
        return `<div class="jlpt-progress-row">
          <span class="jlpt-level-badge ${lv.cls}">${lv.label}</span>
          <div class="jlpt-progress-bar-w"><div class="jlpt-progress-bar-f" style="width:${pct}%;background:${lv.color}"></div></div>
          <span class="jlpt-progress-count">${c.learned}/${c.total}</span>
        </div>`;
      }).join('')}
    </div>`;
  }

  return { getLevel, setFilter, getActiveFilter, matchesFilter, getCounts, renderStatsProgress };
})();


const MISSIONS = (() => {
  const SK = 'mnn_missions_v1';
  const TODAY = () => new Date().toISOString().slice(0,10);

  const TEMPLATES = [
    { id:'vocab_10', icon:mnnIcon('chat', 22), title:'Pelajari 10 kosakata baru', goal:10, exp:20, type:'vocab' },
    { id:'quiz_1',  icon:mnnIcon('help', 22), title:'Selesaikan 1 sesi quiz',    goal:1,  exp:30, type:'quiz'  },
    { id:'flash_5', icon:mnnIcon('layers', 22), title:'Review 5 flashcard',         goal:5,  exp:50, type:'flash' },
  ];

  let _data = null;

  function _load() {
    try {
      const raw = localStorage.getItem(SK);
      if (raw) _data = JSON.parse(raw);
    } catch(e) {}
    const today = TODAY();
    if (!_data || _data.date !== today) {
      _data = { date: today, missions: TEMPLATES.map(t => ({ ...t, progress:0, claimed:false })) };
      _save();
    } else {
      // [FIX] Field statis (icon/title/goal/exp) dulu ikut ke-freeze di
      // localStorage sejak misi hari itu pertama kali dibuat — jadi kalau
      // icon-nya diupdate di kode (mis. ganti SVG), tampilan lama tetap
      // nyangkut sampai gonta-ganti hari. Sekarang disinkronkan ulang dari
      // TEMPLATES tiap _load(), progress & status klaim tetap dipertahankan.
      _data.missions = _data.missions.map(m => {
        const tpl = TEMPLATES.find(t => t.id === m.id);
        return tpl ? { ...tpl, progress: m.progress, claimed: m.claimed } : m;
      });
    }
  }

  function _save() {
    try { localStorage.setItem(SK, JSON.stringify(_data)); } catch(e) {}
    // [PROGRESS_SYNC v2.7.4]
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
  }

  function incrementProgress(type, amount) {
    if (!_data) _load();
    let changed = false;
    _data.missions.forEach(m => {
      if (m.type === type && !m.claimed) {
        m.progress = Math.min(m.goal, (m.progress||0) + amount);
        changed = true;
      }
    });
    if (changed) { _save(); renderWidget(); }
  }

  function claimMission(idx) {
    if (!_data) _load();
    const m = _data.missions[idx];
    if (!m || m.claimed || m.progress < m.goal) return;
    m.claimed = true;
    _save();
    // Give EXP via GAMIFY if available
    if (typeof GAMIFY !== 'undefined' && GAMIFY._addExpDirect) {
      GAMIFY._addExpDirect(m.exp, TF('ms.expReason','Misi: {title}',{title:T('ms.'+m.id,m.title)}));
    } else if (typeof GAMIFY !== 'undefined') {
      // Patch: add EXP directly via internal method exposure
      for (let i = 0; i < m.exp/10; i++) setTimeout(() => {}, 0);
    }
    renderWidget();
    // Show a small toast
    _showMissionToast(m);
  }

  function _showMissionToast(m) {
    const t = document.createElement('div');
    t.style.cssText = 'position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:rgba(52,211,153,.9);color:#fff;padding:10px 18px;border-radius:16px;font-size:13px;font-weight:700;z-index:9999;pointer-events:none;white-space:nowrap;backdrop-filter:blur(10px)';
    t.textContent = `${T('ms.completeToast','Misi selesai!')} +${m.exp} EXP`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }

  function renderWidget() {
    if (!_data) _load();
    const el = document.getElementById('missions-dashboard-widget');
    if (!el) return;
    const totalDone = _data.missions.filter(m => m.claimed).length;
    const resetHour = new Date(); resetHour.setHours(24,0,0,0);
    const diff = resetHour - Date.now();
    const h = Math.floor(diff/3600000); const mi = Math.floor((diff%3600000)/60000);

    const ic = (n, sz) => (typeof icon === 'function') ? icon(n, sz) : '';
    el.innerHTML = `<div class="ms2">
      <div class="ms2-head">
        <span class="ms2-title">${T('ms.daily','Misi Harian')}</span>
        <span class="ms2-count">${totalDone}/${_data.missions.length}</span>
      </div>
      <div class="ms2-reset">${TF('ms.reset','Reset {h}j {m}m',{h:h,m:mi})}</div>
      ${_data.missions.map((m, i) => {
        const pct = Math.min(100, Math.round((m.progress/m.goal)*100));
        const done = m.claimed;
        const ready = m.progress >= m.goal && !done;
        // tap a mission → jump to the page where it can be done
        const _navMap = { vocab: 'kotoba', quiz: 'quiz', flash: 'kotoba' };
        const _navTarget = _navMap[m.type] || null;
        const _navAttr = _navTarget ? `onclick="if(typeof navigateTo==='function')navigateTo('${_navTarget}')" role="button"` : '';
        return `<div class="ms2-item${done ? ' done' : ''}${ready ? ' ready' : ''}" ${_navAttr}>
          <span class="ms2-ic">${done ? ic('check', 16) : ((TEMPLATES.find(t => t.id === m.id) || {}).icon || m.icon)}</span>
          <div class="ms2-info">
            <div class="ms2-name">${T('ms.'+m.id,m.title)}</div>
            <div class="ms2-bar"><div class="ms2-fill" style="width:${pct}%"></div></div>
            <div class="ms2-prog">${m.progress} / ${m.goal}</div>
          </div>
          ${done
            ? `<span class="ms2-done">${ic('check', 11)} ${T('ms.claimed','Klaim')}</span>`
            : ready
              ? `<button class="ms2-claim" onclick="event.stopPropagation();MISSIONS.claimMission(${i})">+${m.exp} EXP</button>`
              : `<span class="ms2-xp">+${m.exp}</span>`
          }
        </div>`;
      }).join('')}
    </div>`;
  }

  function init() {
    _load();
    renderWidget();
    // Hook into GAMIFY's EXP mechanism to track progress
    _patchTracker();
  }

  function _patchTracker() {
    // [FIX v2.7.3] Patch toggleLearnedCard untuk vocab mission (lesson flashcard)
    const origToggle = window.toggleLearnedCard;
    if (origToggle && !origToggle._missionPatched) {
      window.toggleLearnedCard = function(...args) {
        // FIX v2.6.2: toggleLearnedCard is called without args, check via STATE size
        const sizeBefore = (window.STATE && window.STATE.learnedCards) ? window.STATE.learnedCards.size : 0;
        const result = origToggle.apply(this, args);
        const sizeAfter = (window.STATE && window.STATE.learnedCards) ? window.STATE.learnedCards.size : 0;
        if (sizeAfter > sizeBefore) incrementProgress('vocab', 1);
        return result;
      };
      window.toggleLearnedCard._missionPatched = true;
    }
    // [FIX v2.7.3] Patch renderQuizResult untuk quiz mission
    const origQuizResult = window.renderQuizResult;
    if (origQuizResult && !origQuizResult._missionPatched) {
      window.renderQuizResult = function(...args) {
        incrementProgress('quiz', 1);
        return origQuizResult.apply(this, args);
      };
      window.renderQuizResult._missionPatched = true;
    }
    // [FIX v2.7.3] Patch kotobaFlashNav untuk flash mission
    // BUG LAMA: kotobaFlashAction tidak pernah ada → patch tidak pernah terpasang → flash quest selalu 0
    // FIX: patch kotobaFlashNav (dipanggil setiap user pindah kartu prev/next)
    const origFlashNav = window.kotobaFlashNav;
    if (origFlashNav && !origFlashNav._missionPatched) {
      window.kotobaFlashNav = function(...args) {
        incrementProgress('flash', 1);
        return origFlashNav.apply(this, args);
      };
      window.kotobaFlashNav._missionPatched = true;
    }
    // [FIX v2.7.3] Patch kotobaFlashToggleLearned untuk vocab mission (Kotoba flashcard mode)
    // BUG LAMA: kotobaFlashToggleLearned manipulasi STATE.learnedCards langsung, tidak panggil MISSIONS
    const origFlashToggle = window.kotobaFlashToggleLearned;
    if (origFlashToggle && !origFlashToggle._missionPatched) {
      window.kotobaFlashToggleLearned = function(...args) {
        const sizeBefore = (window.STATE && window.STATE.learnedCards) ? window.STATE.learnedCards.size : 0;
        const result = origFlashToggle.apply(this, args);
        const sizeAfter = (window.STATE && window.STATE.learnedCards) ? window.STATE.learnedCards.size : 0;
        if (sizeAfter > sizeBefore) incrementProgress('vocab', 1);
        return result;
      };
      window.kotobaFlashToggleLearned._missionPatched = true;
    }
  }

  return { init, renderWidget, claimMission, incrementProgress };
})();


const CALENDAR = (() => {
  const SK = 'mnn_calendar_v1';
  let _data = {}; // { 'YYYY-MM-DD': level 0-3 }

  function _load() {
    try { const r = localStorage.getItem(SK); if (r) _data = JSON.parse(r); } catch(e) {}
  }
  function _save() {
    try { localStorage.setItem(SK, JSON.stringify(_data)); } catch(e) {}
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
  }

  function TODAY() { return new Date().toISOString().slice(0,10); }

  function logActivity(amount) {
    // amount: 1=light, 2=medium, 3=intense (cumulative in day)
    _load();
    const d = TODAY();
    _data[d] = Math.min(3, (_data[d]||0) + amount);
    _save();
  }

  function renderHeatmap(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    _load();

    // Build 12 weeks (84 days) ending today
    const today = new Date();
    const days = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0,10));
    }

    // Group into weeks of 7
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i+7));

    const levelColors = ['var(--border-strong)','rgba(var(--accent-t1-rgb),.3)','rgba(var(--accent-t1-rgb),.55)','var(--accent-primary)'];
    el.innerHTML = weeks.map(week =>
      `<div class="calendar-week">${week.map(d => {
        const lv = _data[d] || 0;
        return `<div class="calendar-day" data-level="${lv}" title="${d}: ${[T('st.lv0','Tidak aktif'),T('st.lv1','Ringan'),T('st.lv2','Sedang'),T('st.lv3','Intensif')][lv]}" style="background:${levelColors[lv]}"></div>`;
      }).join('')}</div>`
    ).join('');
  }

  function init() {
    _load();
    // Auto-log activity when certain actions happen
    _patchActivityLog();
  }

  function _patchActivityLog() {
    // Log on quiz
    const origQR = window.renderQuizResult;
    if (origQR && !window._calQRPatched) {
      window._calQRPatched = true;
      window.renderQuizResult = function(...args) {
        CALENDAR.logActivity(2);
        return origQR.apply(this, args);
      };
    }
    // Log on vocab learn
    const origTL = window.toggleLearnedCard;
    if (origTL && !window._calTLPatched) {
      window._calTLPatched = true;
      window.toggleLearnedCard = function(...args) {
        CALENDAR.logActivity(1);
        return origTL.apply(this, args);
      };
    }
  }

  return { logActivity, renderHeatmap, init };
})();


const REVIEW_QUEUE = (() => {
  const SK = 'mnn_review_v1';
  let _queue = []; // array of { vocab object, difficulty, addedAt }

  function _load() {
    try { const r = localStorage.getItem(SK); if (r) _queue = JSON.parse(r); } catch(e) {}
  }
  function _save() {
    try { localStorage.setItem(SK, JSON.stringify(_queue)); } catch(e) {}
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
  }

  function addVocab(v, difficulty) {
    _load();
    const key = (v.kana||v.kanji||v.jp||'') + '§' + (v.arti||'');
    const existing = _queue.findIndex(item => ((item.kana||item.kanji||item.jp||'')+'§'+(item.arti||'')) === key);
    if (existing >= 0) {
      _queue[existing].difficulty = Math.max(_queue[existing].difficulty||1, difficulty||1);
      _queue[existing].wrongCount = (_queue[existing].wrongCount||0) + 1;
    } else {
      _queue.push({ ...v, difficulty: difficulty||1, wrongCount:1, addedAt: Date.now() });
    }
    _save();
    _updateBadge();
  }

  function removeVocab(key) {
    _load();
    _queue = _queue.filter(item => ((item.kana||item.kanji||item.jp||'')+'§'+(item.arti||'')) !== key);
    _save();
    renderList();
    _updateBadge();
  }

  function clearAll() {
    if (!confirm(T('rv.clearConfirm','Hapus semua kata dari review queue?'))) return;
    _queue = [];
    _save();
    renderList();
    _updateBadge();
  }

  function getCount() { _load(); return _queue.length; }

  function _updateBadge() {
    const b = document.getElementById('review-count-badge');
    if (b) b.textContent = `${getCount()} ${T('rv.words','kata')}`;
  }

  function renderList() {
    const el = document.getElementById('review-list-container');
    if (!el) return;
    _load();
    _updateBadge();
    if (!_queue.length) {
      el.innerHTML = `<div class="review-empty"><div class="review-empty-icon">${(typeof icon==='function') ? icon('checkbadge',34) : ''}</div><div class="review-empty-text">${T('rv.empty1','Belum ada kata yang perlu di-review.')}<br>${T('rv.empty2','Kata yang salah di quiz akan muncul di sini.')}</div></div>`;
      return;
    }
    // Sort by difficulty desc, then wrongCount desc
    const sorted = [..._queue].sort((a,b) => (b.difficulty||1)-(a.difficulty||1) || (b.wrongCount||0)-(a.wrongCount||0));
    el.innerHTML = sorted.map(v => {
      const key = ((v.kana||v.kanji||v.jp||'')+'§'+(v.arti||'')).replace(/'/g,"\\'");
      const diffLabel = (v.difficulty||1) >= 2 ? T('rv.hard','Sulit') : T('rv.medium','Sedang');
      const diffCls = (v.difficulty||1) >= 2 ? 'review-diff-hard' : 'review-diff-medium';
      const wrong = v.wrongCount||1;
      return `<div class="review-item">
        <div style="flex:1">
          <div class="review-item-jp">${v.jp||v.kanji||v.kana||''}</div>
          <div class="review-item-kana">${v.kana||''} · ${TF('rv.wrong','{n}× salah',{n:wrong})}</div>
          <div class="review-item-arti">${(typeof vocabArti === 'function' ? vocabArti(v) : v.arti) || ''}</div>
        </div>
        <span class="review-item-difficulty ${diffCls}">${diffLabel}</span>
        <button onclick="REVIEW_QUEUE.removeVocab('${key}')" style="border:none;background:none;color:var(--text-muted);font-size:16px;cursor:pointer;padding:4px;line-height:1">✕</button>
      </div>`;
    }).join('');
  }

  function startSession() {
    _load();
    if (!_queue.length) { alert(T('rv.emptyAlert','Review queue kosong! Kerjakan quiz dulu.')); return; }
    // Navigate to kotoba with review queue active
    // Set a global flag and navigate to kotoba
    window._reviewSessionActive = true;
    navigateTo('kotoba');
    setTimeout(() => startKotobaFlash('review'), 200);
  }

  function init() {
    _load();
    _updateBadge();
    // Patch quiz answer handler to add wrong answers to queue
    _patchQuizHooks();
  }

  function _patchQuizHooks() {
    // We hook into answerQuiz or answerKanjiTes to capture wrong answers
    const origAnswer = window.answerQuiz;
    if (origAnswer && !window._rvqPatched) {
      window._rvqPatched = true;
      window.answerQuiz = function(isCorrect, ...rest) {
        if (!isCorrect) {
          // Try to get current vocab from STATE
          if (window.STATE && window.STATE._quizCurrentVocab) {
            REVIEW_QUEUE.addVocab(window.STATE._quizCurrentVocab, 2);
          }
        }
        return origAnswer.apply(this, [isCorrect, ...rest]);
      };
    }
  }

  return { addVocab, removeVocab, clearAll, getCount, renderList, startSession, init };
})();


const ROADMAP_MODULE = (() => {
  const _stTitle = (s) => T('rm.' + s.id + '.title', s.title);
  const _stDesc  = (s) => T('rm.' + s.id + '.desc', s.desc);
  // ── Helper hitung progres — semua dihitung dari data yang benar-benar tersimpan ──
  const _vkey = v => (v.kana||v.kanji||'') + '||' + v.arti;
  const _lessons = bk => (window.DB && window.DB[bk]) || [];
  function _vocabStat(bk) {
    const learned = (window.STATE && window.STATE.learnedCards) || new Set();
    const seen = new Set(); let done = 0;
    _lessons(bk).forEach(l => (l.vocab||[]).forEach(v => { const k = _vkey(v); if (seen.has(k)) return; seen.add(k); if (learned.has(k)) done++; }));
    return { done, total: seen.size };
  }
  // Bunpou: tiap bagian tata bahasa dianggap selesai bila sudah dibaca atau dilatih.
  // Kunci progres mengikuti app.js: `${buku}_${idPelajaran}_${indeksBagian}`
  function _bunpouStat(bk) {
    const bp = (window.STATE && window.STATE.bunpouProgress) || {};
    let total = 0, done = 0;
    _lessons(bk).forEach(l => (l.bunpou||[]).forEach((g, gi) => {
      total++; const e = bp[`${bk}_${l.id}_${gi}`];
      if (e && (e.read || e.practiced)) done++;
    }));
    return { done, total };
  }
  // Quiz: tiap pelajaran dihitung lulus bila akurasi terbaik >= 70% (min. 3 soal pelajaran itu)
  function _quizStat(bk) {
    const ls = _lessons(bk); let done = 0;
    ls.forEach(l => { if (window.QUIZ_BEST && QUIZ_BEST.passed(l.id)) done++; });
    return { done, total: ls.length };
  }
  function _kanaStat(script) {
    if (!window.STATE || typeof KANA_D === 'undefined') return { done: 0, total: 0 };
    const basic = KANA_D[script].basic, hafal = window.STATE.kanaHafal || {}, prog = window.STATE.kanaProg || {};
    let done = 0;
    basic.forEach(({ c }) => { const p = prog[c]; if (hafal[c] || (p && p.seen >= 3 && (p.correct / p.seen) >= 0.7)) done++; });
    return { done, total: basic.length };
  }
  function _examHistory() {
    try { const a = JSON.parse(localStorage.getItem('jlpt_sim_history') || '[]'); return Array.isArray(a) ? a : []; } catch(e) { return []; }
  }
  const _pct = st => st.total > 0 ? Math.round(st.done / st.total * 100) : 0;
  const _mk = (stat, unit) => ({ check: () => _pct(stat()), detail: () => { const s = stat(); return s.total ? s.done + ' / ' + s.total + ' ' + ({kata:'words',bagian:'sections',pelajaran:'lessons',karakter:'characters'}[unit]||unit) : ''; } });

  const STEPS = [
    Object.assign({ id:'hiragana', icon:'あ', title:'Hiragana', num:'STEP 1',
      desc:'Kuasai 46 karakter dasar Hiragana (ditandai hafal, atau benar ≥70% dari min. 3 kali kuis)' }, _mk(() => _kanaStat('hiragana'), 'karakter')),
    Object.assign({ id:'katakana', icon:'ア', title:'Katakana', num:'STEP 2',
      desc:'Kuasai 46 karakter dasar Katakana (ditandai hafal, atau benar ≥70% dari min. 3 kali kuis)' }, _mk(() => _kanaStat('katakana'), 'karakter')),
    Object.assign({ id:'kotoba_buku1', icon:(typeof icon==='function')?icon('bookOpen'): '', title:'Kotoba Buku I', num:'STEP 3',
      desc:'Tandai hafal semua kosakata Pelajaran 1–25' }, _mk(() => _vocabStat('book1'), 'kata')),
    Object.assign({ id:'bunpou_buku1', icon:(typeof icon==='function')?icon('tag'): '', title:'Bunpou Buku I', num:'STEP 4',
      desc:'Baca atau latih semua bagian tata bahasa Pelajaran 1–25' }, _mk(() => _bunpouStat('book1'), 'bagian')),
    Object.assign({ id:'quiz_buku1', icon:(typeof icon==='function')?icon('checkSquare'): '', title:'Quiz Buku I', num:'STEP 5',
      desc:'Lulus kuis tiap pelajaran 1–25 dengan akurasi ≥70% (min. 3 soal per pelajaran)' }, _mk(() => _quizStat('book1'), 'pelajaran')),
    Object.assign({ id:'kotoba_buku2', icon:(typeof icon==='function')?icon('book'): '', title:'Kotoba Buku II', num:'STEP 6',
      desc:'Tandai hafal semua kosakata Pelajaran 26–50' }, _mk(() => _vocabStat('book2'), 'kata')),
    Object.assign({ id:'bunpou_buku2', icon:(typeof icon==='function')?icon('landmark'): '', title:'Bunpou Buku II', num:'STEP 7',
      desc:'Baca atau latih semua bagian tata bahasa Pelajaran 26–50' }, _mk(() => _bunpouStat('book2'), 'bagian')),
    Object.assign({ id:'quiz_buku2', icon:(typeof icon==='function')?icon('award'): '', title:'Quiz Buku II', num:'STEP 8',
      desc:'Lulus kuis tiap pelajaran 26–50 dengan akurasi ≥70% (min. 3 soal per pelajaran)' }, _mk(() => _quizStat('book2'), 'pelajaran')),
    { id:'review_mastery', icon:(typeof icon==='function')?icon('repeat'): '', title:'Review & Mastery', num:'STEP 9',
      desc:'Ingatan jangka panjang: 80% kosakata Buku I–II sudah naik ke jadwal review 7 hari atau lebih',
      _stat: () => {
        const _u = new Set(); ['book1','book2'].forEach(bk => _lessons(bk).forEach(l => (l.vocab||[]).forEach(v => _u.add(_vkey(v)))));
        let total = _u.size, m = 0;
        try { if (typeof SRS !== 'undefined') { const b = SRS.stats().box; m = (b[2]||0) + (b[3]||0) + (b[4]||0); } } catch(e) {}
        return { done: m, total: Math.round(total * 0.8) };
      },
      check() { const s = this._stat(); return s.total ? Math.min(100, Math.round(s.done / s.total * 100)) : 0; },
      detail() { const s = this._stat(); return s.total ? s.done + ' / ' + s.total + ' words' : ''; }
    },
    { id:'jft_simulasi', icon:(typeof icon==='function')?icon('cap'): '', title:'Simulasi JFT Basic', num:'STEP 10',
      desc:'Selesaikan minimal 1 simulasi JFT Basic di Simulasi Ujian — tercatat otomatis',
      check() {
        try { if (localStorage.getItem('mnn_jft_sim_done')) return 100; } catch(e) {}
        return _examHistory().some(e => e && e.level === 'JFT') ? 100 : 0;
      },
      detail() { const n = _examHistory().filter(e => e && e.level === 'JFT').length; return n + ' JFT simulations completed'; }
    },
    { id:'siap_ssw', icon:(typeof icon==='function')?icon('flag'): '', title:'Persiapan JFT / JLPT', num:'STEP 11',
      desc:'Latihan ujian: 5 simulasi selesai (JFT/JLPT) dan minimal 1 lulus',
      check() {
        const h = _examHistory(), n = h.length, ok = h.some(e => e && e.passed);
        return Math.round((Math.min(1, n/5) * 0.7 + (ok ? 0.3 : 0)) * 100);
      },
      detail() { const h = _examHistory(); return h.length + ' / 5 simulations · ' + (h.some(e => e && e.passed) ? 'at least one passed' : 'none passed yet'); }
    },
  ];

  // Peta tujuan navigasi tiap step roadmap → panel/materi terkait
  const STEP_GOTO = {
    hiragana:      () => { navigateTo('kana'); if (typeof switchKanaTab === 'function') switchKanaTab('hiragana'); },
    katakana:      () => { navigateTo('kana'); if (typeof switchKanaTab === 'function') switchKanaTab('katakana'); },
    kotoba_buku1:  () => { switchBookHome('book1'); navigateTo('kotoba'); },
    bunpou_buku1:  () => { switchBookHome('book1'); navigateTo('materi'); },
    quiz_buku1:    () => { switchBookHome('book1'); navigateTo('quiz'); },
    kotoba_buku2:  () => { switchBookHome('book2'); navigateTo('kotoba'); },
    bunpou_buku2:  () => { switchBookHome('book2'); navigateTo('materi'); },
    quiz_buku2:    () => { switchBookHome('book2'); navigateTo('quiz'); },
    review_mastery:() => { navigateTo('kotoba'); },
    jft_simulasi:  () => { navigateTo('exam'); },
    siap_ssw:      () => { navigateTo('exam'); },
  };
  window.ROADMAP_STEP_GOTO = STEP_GOTO;

  function _getStepStatus(step) {
    const pct = step.check();
    if (pct >= 100) return 'done';
    if (pct > 0) return 'active';
    return 'locked';
  }

  // Helper: apakah step ke-i sudah "selesai" (pct 100 atau di-skip)?
  function _isStepDone(i, adjustedPcts) {
    return adjustedPcts[i] >= 100;
  }

  function render() {
    const container = document.getElementById('roadmap-steps-container');
    if (!container) return;

    const pctsArr = STEPS.map(s => s.check());
    // FIX v2.6.5: totalPct harus ikut nilai skipped (100) bukan raw check() yg mungkin 0
    const adjustedPctsArr = STEPS.map((step, i) => {
      const skipKey = 'roadmap_skip_' + step.id;
      return !!localStorage.getItem(skipKey) ? 100 : pctsArr[i];
    });
    const totalPct = Math.round(adjustedPctsArr.reduce((a,b)=>a+b,0) / (STEPS.length * 100) * 100);

    // Update total bar
    const totalFill = document.getElementById('roadmap-total-fill');
    const totalPctEl = document.getElementById('roadmap-total-pct');
    if (totalFill) totalFill.style.width = totalPct + '%';
    if (totalPctEl) totalPctEl.textContent = totalPct + '%';
    const nx = document.getElementById('roadmap-next');
    if (nx) {
      const ni = STEPS.findIndex((st, i) => adjustedPctsArr[i] < 100);
      if (ni < 0) nx.innerHTML = `<div class="rmn-t"><b>${T('rm.allDone','Semua langkah selesai')}</b><span>${T('rm.allDoneSub','Terus latihan agar ingatan tetap kuat.')}</span></div>`;
      else {
        const st = STEPS[ni], dt = st.detail ? st.detail() : '';
        nx.innerHTML = `<div class="rmn-t"><span class="rmn-k">${T('rm.next','Langkah berikutnya')} · ${st.num}</span><b>${_stTitle(st)}</b>${dt ? `<span>${dt}</span>` : ''}</div>` +
          (STEP_GOTO[st.id] ? `<button type="button" class="rmn-go" onclick="ROADMAP_STEP_GOTO['${st.id}']()">${T('rm.go','Lanjut')}</button>` : '');
      }
    }

    let firstActiveFound = false;
    container.innerHTML = STEPS.map((step, i) => {
      const skipKey = 'roadmap_skip_' + step.id;
      const isSkipped = !!localStorage.getItem(skipKey);
      const pct = isSkipped ? 100 : pctsArr[i];
      const status = pct >= 100 ? 'done' : pct > 0 ? 'active' : 'locked';
      const isCurrentActive = status === 'active' && !firstActiveFound;
      if (status !== 'locked') firstActiveFound = true;

      // ── PREREQUISITE LOCK: step hanya bisa diakses jika step sebelumnya selesai ──
      const isPrereqDone = i === 0 || _isStepDone(i - 1, adjustedPctsArr);
      const isPrereqLocked = !isPrereqDone && status !== 'done';

      const isLast = i === STEPS.length - 1;

      // Tombol: "Mulai" selalu tersedia selama belum selesai (urutan hanya saran, bukan kunci)
      const gotoBtn = (STEP_GOTO[step.id] && status !== 'done') ? `
        <button onclick="ROADMAP_STEP_GOTO['${step.id}']()"
          style="margin-top:8px;padding:6px 14px;border-radius:10px;border:none;background:var(--mnn-red);color:#fff;font-size:11.5px;font-weight:700;cursor:pointer">
          ${step.id==='jft_simulasi'||step.id==='siap_ssw' ? T('rm.openJlpt','Buka Simulasi Ujian') : T('rm.startLearning','Mulai Belajar')}
        </button>` : '';
      const skipBtn = (status !== 'done') ? `
        <button onclick="ROADMAP_MODULE.skipStep('${step.id}','${_stTitle(step).replace(/'/g, "\\'")}')"
          style="margin-top:8px;margin-left:6px;padding:6px 12px;border-radius:10px;border:1px solid var(--border-strong);background:var(--bg-card);color:var(--text-muted);font-size:11.5px;font-weight:600;cursor:pointer">
          ${T('rm.mastered','Sudah Menguasai')}
        </button>` : '';
      const jftBtn = '';

      // Saran urutan (bukan kunci)
      const prereqMsg = isPrereqLocked ? `
        <div style="margin-top:8px;color:var(--text-muted);font-size:11px;font-weight:600">
          ${TF('rm.recommend','Disarankan selesaikan {num} — {title} dulu',{num:STEPS[i-1].num,title:_stTitle(STEPS[i-1])})}
        </div>` : '';

      const dimStyle = '';
      const dotContent = status === 'done'
        ? ((typeof icon==='function') ? icon('check', 18) : '✓')
        : step.icon;
      const detailTxt = (!isSkipped && status !== 'done' && step.detail) ? step.detail() : '';

      return `<div class="roadmap-step ${status === 'done' ? 'done' : ''} ${isCurrentActive ? 'active-step' : ''} ${isPrereqLocked ? 'is-locked' : ''}" style="${dimStyle}">
        ${!isLast ? `<div class="roadmap-step-connector"></div>` : ''}
        <div class="roadmap-step-dot">${dotContent}</div>
        <div class="roadmap-step-body">
          <div class="roadmap-step-num">${step.num}</div>
          <div class="roadmap-step-title">${_stTitle(step)}</div>
          <div class="roadmap-step-desc">${_stDesc(step)}${isSkipped ? ' <span style="color:var(--accent-success);font-weight:700">(' + T('rm.skipped','Dilewati') + ')</span>' : ''}</div>
          <div class="roadmap-step-pct">
            <span>${pct}%</span>
            <div class="roadmap-step-pct-bar"><div class="roadmap-step-pct-fill" style="width:${pct}%"></div></div>
            ${status === 'done' ? `<span style="color:var(--accent-success);display:inline-flex;align-items:center;gap:3px">${(typeof icon==='function') ? icon('check', 11) : '✓'} ${T('rm.done','Selesai')}</span>` : ''}
          </div>
          ${detailTxt ? `<div class="roadmap-step-detail">${detailTxt}</div>` : ''}
          ${jftBtn}${gotoBtn}${skipBtn}${prereqMsg}
        </div>
      </div>`;
    }).join('');
  }

  function skipStep(stepId, stepTitle) {
    if (!confirm(TF('rm.confirmSkip','Yakin menandai "{title}" sebagai selesai?',{title:stepTitle}))) return;
    try { localStorage.setItem('roadmap_skip_' + stepId, '1'); } catch(e) {}
    // [CLOUD_SAVE v3.0] sync roadmap progress ke Firestore
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
    render();
    // FIX v2.6.1: Refresh achievements after roadmap step completion
    if (typeof GAMIFY !== 'undefined' && GAMIFY.trackActivity) GAMIFY.trackActivity();
    if (typeof refreshAchievements === 'function') refreshAchievements();
    // Show toast
    if (typeof showToast === 'function') showToast(T('rm.markedDone','Tahap ditandai selesai!'), 'success');
  }

  function getRoadmapPct() {
    const pctsArr = STEPS.map(s => {
      const skip = !!localStorage.getItem('roadmap_skip_' + s.id);
      return skip ? 100 : s.check();
    });
    return Math.round(pctsArr.reduce((a,b)=>a+b,0) / (STEPS.length * 100) * 100);
  }

  function getNextStep() {
    return STEPS.find(s => {
      const skip = !!localStorage.getItem('roadmap_skip_' + s.id);
      return !skip && s.check() < 100;
    }) || STEPS[STEPS.length-1];
  }

  return { render, getRoadmapPct, getNextStep, skipStep, STEPS, stepTitle: _stTitle, stepDesc: _stDesc };
})();


const STATS_MODULE = (() => {
  const SK_SESSIONS = 'mnn_sessions_v1';
  let _sessions = [];

  function _loadSessions() {
    try { const r = localStorage.getItem(SK_SESSIONS); if (r) _sessions = JSON.parse(r); } catch(e) {}
  }
  function _saveSession(type) {
    _loadSessions();
    _sessions.push({ type, ts: Date.now(), date: new Date().toISOString().slice(0,10) });
    if (_sessions.length > 500) _sessions = _sessions.slice(-500);
    try { localStorage.setItem(SK_SESSIONS, JSON.stringify(_sessions)); } catch(e) {}
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
  }

  function logSession(type) { _saveSession(type); }

  function _getStats() {
    _loadSessions();
    const gd = typeof GAMIFY !== 'undefined' && GAMIFY.getData ? GAMIFY.getData() : {};
    const learned = window.STATE ? window.STATE.learnedCards : new Set();
    const bp = window.STATE ? (window.STATE.bunpouProgress||{}) : {};
    const today = new Date().toISOString().slice(0,10);

    // Unique study days from sessions
    const studyDays = new Set(_sessions.map(s => s.date)).size;

    // Quiz sessions
    const quizSessions = _sessions.filter(s => s.type === 'quiz').length;

    // Bunpou done count
    const bunpouDone = Object.keys(bp).filter(k => bp[k]).length;

    // Vocab from master
    const totalLearned = learned ? learned.size : 0;

    // EXP and streaks from GAMIFY
    const totalEXP = gd.totalEXP || 0;
    const streak = gd.currentStreak || 0;
    const bestStreak = gd.bestStreak || 0;
    const quizDone = gd._quizDone || 0;
    const vocabLearned = gd._vocabLearned || totalLearned;
    const level = gd.level || 1;

    return { studyDays, quizSessions, quizDone, totalLearned: vocabLearned, bunpouDone, totalEXP, streak, bestStreak, level };
  }

  function renderPage() {
    const stats = _getStats();

    // Cards grid
    const grid = document.getElementById('stats-cards-grid');
    if (grid) {
      const cards = [
        { icon:'calendar', label:T('st.studyDays','Hari Belajar'),    val: stats.studyDays, bg:'var(--mnn-navy-fg)', fg:'#fff' },
        { icon:'flame', label:T('st.streakNow','Streak Sekarang'), val: stats.streak + ' ' + T(stats.streak === 1 ? 'st.day' : 'st.days','hari'), bg:'var(--mnn-red)', fg:'#fff' },
        { icon:'award', label:T('st.streakBest','Streak Terbaik'),  val: stats.bestStreak + ' ' + T(stats.bestStreak === 1 ? 'st.day' : 'st.days','hari'), bg:'#f59e0b', fg:'#fff' },
        { icon:'star', label:T('gfy.totalExp','Total EXP'),        val: stats.totalEXP.toLocaleString(MNN_I18N.locale()), bg:'#f59e0b', fg:'#fff' },
        { icon:'bookOpen', label:T('st.vocabLearned','Kosakata Hafal'),  val: stats.totalLearned.toLocaleString(MNN_I18N.locale()), bg:'#10b981', fg:'#fff' },
        { icon:'tag', label:T('st.bunpouDone','Bunpou Selesai'),  val: stats.bunpouDone, bg:'var(--mnn-navy-fg)', fg:'#fff' },
        { icon:'checkSquare', label:T('st.quizDone','Quiz Selesai'),    val: stats.quizDone, bg:'var(--mnn-red)', fg:'#fff' },
        { icon:'award', label:T('gfy.level','Level'),            val: stats.level, bg:'#10b981', fg:'#fff' },
      ];
      grid.innerHTML = cards.map(c =>
        `<div class="stat-card"><div class="stat-card-icon-badge" style="background:${c.bg};color:${c.fg}">${(typeof icon==='function') ? icon(c.icon,18) : ''}</div><div class="stat-card-val">${c.val}</div><div class="stat-card-label">${c.label}</div></div>`
      ).join('');
    }

    // Weekly summary
    const wWrap = document.getElementById('stats-weekly-wrap');
    if (wWrap) {
      _loadSessions();
      const days = T('st.weekdays','Min,Sen,Sel,Rab,Kam,Jum,Sab').split(',');
      const today = new Date();
      const weekData = Array.from({length:7}, (_,i) => {
        const d = new Date(today); d.setDate(d.getDate() - (6-i));
        const ds = d.toISOString().slice(0,10);
        const count = _sessions.filter(s => s.date === ds).length;
        return { label: days[d.getDay()], count, isToday: ds === today.toISOString().slice(0,10) };
      });
      const maxCount = Math.max(1, ...weekData.map(d => d.count));
      const _tot = weekData.reduce((a,b)=>a+b.count,0);
      wWrap.innerHTML = `<div class="stw-head"><b>${_tot}</b><span>${TF('st.sessionsWeek','{n} sesi minggu ini',{n:_tot}).replace(/^\d+\s*/,'')}</span></div>
      <div class="stw-bars">
        ${weekData.map(d => {
          const h = Math.max(4, Math.round((d.count/maxCount)*56));
          return `<div class="stw-col"><div class="stw-bar${d.isToday?' on':''}" style="height:${h}px"></div><span class="${d.isToday?'on':''}">${d.label}</span></div>`;
        }).join('')}
      </div>`;
    }

    // Calendar
    CALENDAR.renderHeatmap('cal-grid');

    // JLPT progress
    JLPT_MODULE.renderStatsProgress('stats-jlpt-progress');
    try { SRS.renderCard('srs-card'); } catch(e) {}
  }

  // Patch navigation to log sessions
  function init() {
    _patchLogging();
  }

  function _patchLogging() {
    const origQR = window.renderQuizResult;
    if (origQR && !window._statsQRPatched) {
      window._statsQRPatched = true;
      window.renderQuizResult = function(...args) {
        STATS_MODULE.logSession('quiz');
        CALENDAR.logActivity(2);
        return origQR.apply(this, args);
      };
    }
  }

  return { renderPage, logSession, init };
})();


// ── v2.6: Vocab Database Card ────────────────────────────────
// [REMOVED v3.3] renderVocabDbCard() dihapus permanen — widget "Database Kosakata"
// ini punya bug kronis (rumus getAllVocabCount() gak pernah include master_kotoba,
// jadi selalu nunjukin ~767 padahal total asli 2.318+). Daripada ditambal lagi,
// fiturnya dicabut sesuai permintaan.

const LEARNING_PATH = (() => {
  function render() {
    const el = document.getElementById('lp-dashboard-widget');
    if (!el) return;

    const gd = typeof GAMIFY !== 'undefined' && GAMIFY.getData ? GAMIFY.getData() : {};
    const streak = gd.currentStreak || 0;
    const exp = gd.totalEXP || 0;
    const level = gd.level || 1;
    const unlockedAch = (gd.unlockedAchievements||[]).length;

    // Next material based on current lesson
    const currentLesson = window.STATE ? window.STATE.currentLesson : 0;
    const activeBook = window.STATE ? window.STATE.activeBook : 'book1';
    const lessons = window.DB ? (window.DB[activeBook]||[]) : [];
    const nextLesson = lessons[currentLesson + 1] || lessons[currentLesson];
    const nextLessonTitle = nextLesson ? ((typeof lessonTitle === 'function' ? lessonTitle(nextLesson) : nextLesson.title) || TF('lp.lessonN','Pelajaran {n}',{n:currentLesson+2})) : T('lp.allDone','Selesaikan semua pelajaran!');

    const reviewCount = typeof REVIEW_QUEUE !== 'undefined' ? REVIEW_QUEUE.getCount() : 0;

    const ic = (n, sz) => (typeof icon === 'function') ? icon(n, sz) : '';
    el.innerHTML = `<div class="lp2">
      <button class="lp2-main" type="button" onclick="navigateTo('materi')">
        <span class="lp2-tile">${ic('bookOpen', 22)}</span>
        <span class="lp2-text">
          <span class="lp2-kicker">${T('lp.nextUp','Selanjutnya')}</span>
          <span class="lp2-title">${nextLessonTitle}</span>
        </span>
        <span class="lp2-cta">${T('lp.continue','Lanjut →')}</span>
      </button>
      ${reviewCount > 0 ? `<button class="lp2-review" type="button" onclick="navigateTo('review')">
        <span class="lp2-review-ic">${ic('repeat', 15)}</span>
        <span class="lp2-review-text">${TF(reviewCount === 1 ? 'lp.reviewVal1' : 'lp.reviewVal','{n} kata sulit menunggu',{n:reviewCount})}</span>
        <span class="lp2-review-go">${T('lp.reviewNow','Review →')}</span>
      </button>` : ''}
    </div>`;
  }

  return { render };
})();


const UX_ANIM = (() => {
  function showLevelUp(level) {
    const overlay = document.createElement('div');
    overlay.className = 'v25-levelup-overlay';
    overlay.innerHTML = `<div class="v25-levelup-card">
      <div class="gfy-lv-orn"></div>
      <div class="gfy-lv-badge"><span class="v25-levelup-num">${level}</span></div>
      <div class="gfy-lv-body">
        <div class="v25-levelup-title">Level Up!</div>
        <div class="v25-levelup-sub">${T('lvl.goodJob','Kerja bagus! Terus semangat!')}</div>
      </div>
    </div>`;
    overlay.onclick = () => overlay.remove();
    document.body.appendChild(overlay);
    setTimeout(() => {
      if (overlay.parentNode) {
        overlay.style.animation = 'v25FadeOut .4s ease forwards';
        setTimeout(() => overlay.remove(), 400);
      }
    }, 2800);
  }

  function showRoadmapComplete(stepTitle) {
    const t = document.createElement('div');
    t.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%) translateY(-20px);background:linear-gradient(135deg,rgba(var(--accent-t1-rgb),.95),rgba(129,140,248,.9));color:#fff;padding:12px 20px;border-radius:20px;font-size:13px;font-weight:700;z-index:9999;pointer-events:none;white-space:nowrap;box-shadow:0 8px 32px rgba(0,0,0,.3);opacity:0;transition:all .4s cubic-bezier(.22,.68,0,1.3)';
    t.textContent = TF('rm.completedToast','Selesai: {title}!',{title:stepTitle});
    document.body.appendChild(t);
    requestAnimationFrame(() => {
      t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)';
    });
    setTimeout(() => { t.style.opacity='0'; t.style.transform='translateX(-50%) translateY(-20px)'; setTimeout(()=>t.remove(),400); }, 2500);
  }

  // Patch GAMIFY level-up to show animation
  function _patchGamifyLevelUp() {
    if (typeof GAMIFY === 'undefined') return;
    const origInit = GAMIFY.init;
    // Instead, we'll listen for GAMIFY's level event via polling or override
    // We wrap GAMIFY._addEXP-like behavior by patching navigateTo refresh
    window._lastKnownLevel = (GAMIFY.getData ? (GAMIFY.getData().level||1) : 1);
    const origNav = window.navigateTo;
    if (origNav && !window._uxAnimNavPatched) {
      window._uxAnimNavPatched = true;
      window.navigateTo = function(page) {
        const result = origNav.apply(this, arguments);
        // Check if level changed
        if (typeof GAMIFY !== 'undefined' && GAMIFY.getData) {
          const newLevel = GAMIFY.getData().level || 1;
          if (newLevel > (window._lastKnownLevel||1)) {
            window._lastKnownLevel = newLevel;
            setTimeout(() => UX_ANIM.showLevelUp(newLevel), 300);
          }
        }
        return result;
      };
    }
  }

  function init() {
    setTimeout(_patchGamifyLevelUp, 800);
  }

  return { showLevelUp, showRoadmapComplete, init };
})();


(function() {
  function v25Init() {
    // 1. Expose GAMIFY.getData for modules
    if (typeof GAMIFY !== 'undefined' && !GAMIFY.getData) {
      // GAMIFY stores _d internally; expose via public proxy
      GAMIFY.getData = function() {
        try {
          const raw = localStorage.getItem('mnn_gamify');
          return raw ? JSON.parse(raw) : {};
        } catch(e) { return {}; }
      };
    }

    // 2. Init all modules
    MISSIONS.init();
    CALENDAR.init();
    REVIEW_QUEUE.init();
    STATS_MODULE.init();
    UX_ANIM.init();

    // 3. Render dashboard widgets
    LEARNING_PATH.render();

    // 4. Patch navigateTo for new pages
    _patchNavigateTo();

    // 5. Log today's activity
    CALENDAR.logActivity(1); // Being here = light activity
    STATS_MODULE.logSession('app_open');
  }

  function _patchNavigateTo() {
    const origNav = window.navigateTo;
    if (!origNav || window._v25NavPatched) return;
    window._v25NavPatched = true;

    window.navigateTo = function(page) {
      // Run original
      origNav.apply(this, arguments);

      // v2.5 page hooks
      if (page === 'roadmap') {
        setTimeout(ROADMAP_MODULE.render, 50);
      } else if (page === 'stats') {
        setTimeout(STATS_MODULE.renderPage, 50);
      } else if (page === 'review') {
        setTimeout(REVIEW_QUEUE.renderList, 50);
      } else if (page === 'dashboard') {
        setTimeout(() => {
          LEARNING_PATH.render();
          MISSIONS.renderWidget();
        }, 80);
      }
    };
  }

  // Wait for GAMIFY to finish initializing
  const MAX_WAIT = 3000;
  const START = Date.now();
  function tryInit() {
    if (typeof GAMIFY !== 'undefined' && typeof navigateTo !== 'undefined') {
      v25Init();
    } else if (Date.now() - START < MAX_WAIT) {
      setTimeout(tryInit, 150);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(tryInit, 700));
  } else {
    setTimeout(tryInit, 700);
  }
})();


/* ═══════════════════════════════════════════════════════
   PEMILIH TAMPILAN — warna tema (Biru default, Hijau, Merah, Ungu, Abu-abu) atau Klasik (tampilan lama)
   Skin baru = lapisan CSS di akhir styles.css, aktif selama html[data-ui] bukan "klasik".
   Pilihan disimpan di localStorage 'mnn_ui'; index.html memasang data-ui lebih awal di <head> (tanpa kedip).
   ═══════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var KEY = 'mnn_ui', NOTICE = 'mnn_ui_notice', root = document.documentElement;
  var OPTS = [['biru','Biru','#2F4EA2'],['hijau','Hijau','#1F7A5C'],['merah','Merah','#B33A3A'],['ungu','Ungu','#6A4FB0'],['abu','Abu-abu','#3C4650']];
  var HDR = { biru:['#2F4EA2','#151B2B'], hijau:['#1F7A5C','#131C18'], merah:['#B33A3A','#1D1415'], ungu:['#6A4FB0','#181526'], abu:['#3C4650','#151A1E'], klasik:['#0f1f3d','#a8182f'] };
  var tx = function (k, fb) { return (typeof T === 'function') ? T(k, fb) : fb; };
  function valid(v) { return v === 'klasik' || OPTS.some(function (o) { return o[0] === v; }); }
  function get() { try { var v = localStorage.getItem(KEY); return valid(v) ? v : 'biru'; } catch (e) { return 'biru'; } }
  function paintMeta() {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    var dark = root.getAttribute('data-theme') === 'dark', h = HDR[get()] || HDR.biru;
    m.setAttribute('content', get() === 'klasik' ? (dark ? h[1] : h[0]) : (dark ? h[1] : h[0]));
  }
  function syncButtons() {
    var v = get();
    document.querySelectorAll('#setting-ui [data-ui-val]').forEach(function (b) {
      var on = b.getAttribute('data-ui-val') === v;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function syncFrame() {
    var f = document.getElementById('exam-frame');
    try { if (f && f.contentDocument) f.contentDocument.documentElement.setAttribute('data-ui', get()); } catch (e) {}
  }
  function apply(v, persist) {
    if (!valid(v)) v = 'biru';
    root.setAttribute('data-ui', v);
    if (persist) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    paintMeta(); syncButtons(); syncFrame();
  }
  function mount() {
    var after = document.getElementById('setting-theme');
    if (!after || document.getElementById('setting-ui')) return;
    var el = document.createElement('div');
    el.className = 'settings-item'; el.id = 'setting-ui';
    var sw = OPTS.map(function (o) {
      return '<button type="button" class="ui-sw" data-ui-val="' + o[0] + '" style="background:' + o[2] + '" aria-label="' + tx('settings.ui.c.' + o[0], o[1]) + '"></button>';
    }).join('');
    el.innerHTML =
      '<div class="settings-icon icon-blue-jp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px;display:inline;vertical-align:-2px"><path d="M12 3a9 9 0 1 0 0 18c1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="11" r="1"/></svg></div>' +
      '<div class="settings-text"><div class="settings-label"></div><div class="settings-desc"></div></div>' +
      '<div class="ui-pick" role="group">' + sw + '<button type="button" class="ui-classic" data-ui-val="klasik"></button></div>';
    after.parentNode.insertBefore(el, after.nextSibling);
    el.querySelector('.settings-label').textContent = tx('settings.ui.label', 'Tampilan');
    el.querySelector('.settings-desc').textContent = tx('settings.ui.desc', 'Pilih warna tema, atau kembali ke tampilan Klasik');
    el.querySelector('.ui-classic').textContent = tx('settings.ui.classic', 'Klasik');
    el.querySelectorAll('[data-ui-val]').forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-ui-val'), true); });
    });
    syncButtons();
  }
  window.MNN_UI = { get: get, set: function (v) { apply(v, true); } };
  apply(get(), false);
  new MutationObserver(paintMeta).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  var f = document.getElementById('exam-frame'); if (f) f.addEventListener('load', syncFrame);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  setTimeout(function () {
    try {
      if (get() === 'klasik' || localStorage.getItem(NOTICE)) return;
      localStorage.setItem(NOTICE, '1');
      if (!localStorage.getItem('mnn_onb_v1') || document.body.classList.contains('onb-open')) return; // pengguna baru: panduan yang tampil, bukan pemberitahuan
      if (typeof _showStatusToast === 'function')
        _showStatusToast(tx('settings.ui.notice', 'Tampilan baru tersedia. Ingin kembali ke Klasik atau ganti warna? Setelan › Tampilan'), 6000);
    } catch (e) {}
  }, 4500);
})();


/* ═══ PREMIUM REFRESH ITEM — "Segarkan Status Premium" di Setelan ═══ */
(function () {
  'use strict';
  var tx = function (k, fb) { return (typeof T === 'function') ? T(k, fb) : fb; };
  function toast(m) { try { if (typeof _showStatusToast === 'function') _showStatusToast(m, 4500); } catch (e) {} }
  function mount() {
    return true; // digabung ke tombol "Perbarui & Segarkan Premium" (checkAndRefreshAll)
    var after = document.getElementById('setting-check-update') || document.getElementById('setting-ui') || document.getElementById('setting-theme');
    if (!after || document.getElementById('setting-premium-refresh')) return false;
    var el = document.createElement('div');
    el.className = 'settings-item'; el.id = 'setting-premium-refresh'; el.style.cursor = 'pointer';
    el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
    el.innerHTML = '<div class="settings-icon icon-blue-jp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px;display:inline;vertical-align:-2px"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><polyline points="21 3 21 9 15 9"/></svg></div>' +
      '<div class="settings-text"><div class="settings-label"></div><div class="settings-desc"></div></div><span style="opacity:.5;font-size:18px">›</span>';
    after.parentNode.appendChild(el);   // paling bawah di daftar Setelan
    el.querySelector('.settings-label').textContent = tx('settings.premiumRefresh', 'Segarkan Status Premium');
    el.querySelector('.settings-desc').textContent = tx('settings.premiumRefreshDesc', 'Premium not showing? Tap to re-sync from the server');
    var busy = false;
    function run() {
      if (busy || typeof window.MNN_refreshPremium !== 'function') return; busy = true;
      var d = el.querySelector('.settings-desc'), old = d.textContent; d.textContent = tx('settings.premiumChecking', 'Memeriksa…');
      window.MNN_refreshPremium().then(function (r) {
        toast(r === 'premium' ? tx('settings.premiumIsOn', 'Premium aktif di akun ini.') :
              r === 'free'    ? tx('settings.premiumIsOff', 'Akun ini belum Premium. Jika sudah membayar, hubungi kami lewat halaman Kontak.') :
              r === 'guest'   ? tx('settings.premiumNeedLogin', 'Masuk dulu dengan akun yang dipakai saat membayar.') :
                                tx('settings.premiumError', 'Gagal terhubung ke server. Periksa internet lalu coba lagi.'));
      }).catch(function () { toast(tx('settings.premiumError', 'Gagal terhubung ke server. Periksa internet lalu coba lagi.')); })
        .then(function () { busy = false; d.textContent = old; });
    }
    el.addEventListener('click', run);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } });
    return true;
  }
  function boot() { if (!mount()) setTimeout(mount, 600); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  setTimeout(mount, 1500);
})();


// ═══ SRS — Review berjarak (1·3·7·14·30 hari) untuk kata yang sudah "hafal" ═══
const SRS = (() => {
  const SK = 'mnn_srs_v1', STEPS = [1, 3, 7, 14, 30], DAY = 86400000;
  let _d = null, _q = [], _i = 0, _flip = false, _ok = 0, _no = 0;
  const today0 = () => { const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); };
  const key = v => (v.kana||v.kanji||'') + '||' + v.arti;
  function load() {
    if (_d) return _d;
    try { _d = JSON.parse(localStorage.getItem(SK)) || {}; } catch(e) { _d = {}; }
    return _d;
  }
  function save() { try { localStorage.setItem(SK, JSON.stringify(_d)); } catch(e) {} }
  // Sinkron dengan daftar "hafal": kata baru → box 1 (besok), kata yang dilepas → dihapus
  function sync() {
    const d = load(), learned = (window.STATE && STATE.learnedCards) ? STATE.learnedCards : new Set();
    let ch = false;
    learned.forEach(k => { if (!d[k]) { d[k] = { b: 1, due: today0() + DAY }; ch = true; } });
    Object.keys(d).forEach(k => { if (!learned.has(k)) { delete d[k]; ch = true; } });
    if (ch) save();
    return d;
  }
  function stats() {
    const d = sync(), t = today0(), box = [0,0,0,0,0], fc = [0,0,0,0,0,0,0];
    let due = 0;
    Object.keys(d).forEach(k => {
      const e = d[k]; box[Math.min(4, Math.max(0, e.b - 1))]++;
      if (e.due <= t) due++;
      else { const n = Math.round((e.due - t) / DAY); if (n >= 1 && n <= 7) fc[n-1]++; }
    });
    return { total: Object.keys(d).length, due, box, fc };
  }
  function renderCard(id) {
    const el = document.getElementById(id); if (!el) return;
    const s = stats(), mx = Math.max(1, ...s.fc), bm = Math.max(1, ...s.box);
    const dn = ['Bsk', '+2', '+3', '+4', '+5', '+6', '+7'];
    el.innerHTML = `
      <div class="srs-top">
        <div class="srs-ic">${fcxSvg('review','none',2)}</div>
        <div class="srs-t"><b>${s.due > 0 ? s.due + ' words ready to review' : 'No reviews today'}</b>
          <span>${s.total ? s.total + ' words scheduled · gaps of 1 · 3 · 7 · 14 · 30 days' : 'Mark words as learned to add them to your review schedule'}</span></div>
        <button type="button" class="srs-go" onclick="SRS.start()" ${s.due ? '' : 'disabled'}>Start</button>
      </div>
      <div class="srs-sub">Next 7 days</div>
      <div class="srs-fc">${s.fc.map((n,i)=>`<div><i style="height:${Math.max(4, Math.round(n/mx*44))}px" class="${n?'':'z'}"></i><b>${n}</b><span>${dn[i]}</span></div>`).join('')}</div>
      <div class="srs-sub">Memory level</div>
      <div class="srs-box">${s.box.map((n,i)=>`<div><b>${n}</b><i style="width:${Math.round(n/bm*100)}%"></i><span>${STEPS[i]} d</span></div>`).join('')}</div>`;
  }
  function overlay() {
    let o = document.getElementById('srs-overlay');
    if (!o) { o = document.createElement('div'); o.id = 'srs-overlay'; document.body.appendChild(o); }
    o.style.display = 'block'; return o;
  }
  function close() { const o = document.getElementById('srs-overlay'); if (o) o.style.display = 'none'; renderCard('srs-card'); }
  function start() {
    const d = sync(), t = today0(), all = (typeof getKotobaAllVocab === 'function') ? getKotobaAllVocab() : [];
    const map = {}; all.forEach(v => { map[key(v)] = v; });
    _q = Object.keys(d).filter(k => d[k].due <= t && map[k]).map(k => ({ k, v: map[k] }));
    for (let i = _q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [_q[i], _q[j]] = [_q[j], _q[i]]; }
    _q = _q.slice(0, 30); _i = 0; _flip = false; _ok = 0; _no = 0;
    if (!_q.length) { renderCard('srs-card'); return; }
    draw();
  }
  function draw() {
    const o = overlay();
    if (_i >= _q.length) {
      o.innerHTML = `<div class="srs-wrap">${qzResultHTML({ score: _ok, total: _q.length, retry: 'SRS.start()', back: 'SRS.close()', backLabel: 'Done' })}</div>`;
      return;
    }
    const v = _q[_i].v, main = v.kanji || v.kana || '', rd = v.kanji ? v.kana : '';
    o.innerHTML = `<div class="srs-wrap">
      ${qzTopHTML('SRS.close()', (_i / _q.length) * 100, '<b>' + (_i + 1) + '</b>/' + _q.length)}
      <div class="kana-flashcard srs-fc-card" onclick="SRS.flip()">
        <div class="srs-main">${rd ? '<ruby>' + escHTML(main) + '<rt>' + escHTML(rd) + '</rt></ruby>' : escHTML(main)}</div>
        ${_flip ? `<div class="srs-ans">${escHTML(vocabArti(v) || v.arti || '')}</div>${v.romaji ? '<div class="srs-rom">' + escHTML(v.romaji) + '</div>' : ''}` : ''}
        <div class="kana-fc-hint">${_flip ? '' : 'Tap to see the meaning'}</div>
      </div>
      ${_flip ? `<div class="srs-btns"><button type="button" class="qz-btn" onclick="SRS.answer(false)"><span>Forgot</span></button><button type="button" class="qz-btn pri" onclick="SRS.answer(true)"><span>Remembered</span></button></div>` : `<button type="button" class="qz-btn pri wide" onclick="SRS.flip()"><span>Show meaning</span></button>`}
    </div>`;
  }
  function flip() { _flip = true; draw(); }
  function answer(ok) {
    const d = load(), it = _q[_i], e = d[it.k]; if (!e) { _i++; _flip = false; draw(); return; }
    if (ok) { e.b = Math.min(5, e.b + 1); _ok++; } else { e.b = 1; _no++; }
    e.due = today0() + STEPS[e.b - 1] * DAY; save();
    try { MISSIONS.incrementProgress('flash', 1); } catch(x) {}
    _i++; _flip = false; draw();
  }
  return { start, close, flip, answer, renderCard, stats };
})();


/* ═══ NAV FAB — navigasi satu tombol bulat (tahan Home → geser ke halaman) ═══
   Opsional: Setelan › Navigasi. Default tetap bar bawah (klasik). Disimpan di localStorage 'mnn_nav'. */
(function () {
  'use strict';
  var KEY = 'mnn_nav', body = document.body, fab, ring, tip, items = [], open = false, sticky = false, timer = null, hover = -1, pid = null, moved = false;
  var tx = function (k, fb) { return (typeof T === 'function') ? T(k, fb) : fb; };
  var PAGES = ['materi', 'quiz', 'kotoba', 'kana', 'stats', 'settings'];
  var LAB = { materi: 'Lessons', quiz: 'Quiz', kotoba: 'Kotoba', kana: 'Kana', stats: 'Calendar', settings: 'Settings' };
  function get() { try { return localStorage.getItem(KEY) === 'fab' ? 'fab' : 'bar'; } catch (e) { return 'bar'; } }
  function vib(n) { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} }
  function icon(page) {
    var b = document.querySelector('.bottom-nav .nav-item[data-page="' + page + '"] .nav-icon svg');
    return b ? b.outerHTML : '';
  }
  function curPage() { var a = document.querySelector('.bottom-nav .nav-item.active'); return a ? a.dataset.page : 'dashboard'; }

  function build() {
    if (fab) return;
    ring = document.createElement('div'); ring.id = 'nav-fab-ring'; ring.setAttribute('aria-hidden', 'true');
    var n = PAGES.length, R = 108, a0 = 185, a1 = -5;           // busur setengah lingkaran di atas tombol
    items = PAGES.map(function (p, i) {
      var ang = (a0 + (a1 - a0) * (i / (n - 1))) * Math.PI / 180;
      var el = document.createElement('button'); el.type = 'button'; el.className = 'nfab-it'; el.dataset.page = p; el.tabIndex = -1;
      el.style.setProperty('--x', (Math.cos(ang) * R).toFixed(1) + 'px'); el.style.setProperty('--y', (-Math.sin(ang) * R).toFixed(1) + 'px');
      el.style.setProperty('--d', (i * 22) + 'ms'); el.innerHTML = icon(p); el.setAttribute('aria-label', LAB[p]);
      el.addEventListener('click', function (e) { e.stopPropagation(); go(p); });
      ring.appendChild(el); return el;
    });
    tip = document.createElement('div'); tip.className = 'nfab-tip'; ring.appendChild(tip);
    var bl = document.createElement('div'); bl.id = 'nav-fab-l'; bl.className = 'nfab-side'; document.body.appendChild(bl);
    var br = document.createElement('div'); br.id = 'nav-fab-r'; br.className = 'nfab-side'; br.innerHTML = 'Tahan <b>Home</b> ↑'; document.body.appendChild(br);
    function upd() { var p = curPage(); bl.innerHTML = 'Sekarang · <b>' + (p === 'dashboard' ? 'Beranda' : (LAB[p] || '')) + '</b>'; }
    upd(); var nv = document.querySelector('.bottom-nav');
    if (nv) new MutationObserver(upd).observe(nv, { attributes: true, subtree: true, attributeFilter: ['class'] });
    fab = document.createElement('button'); fab.type = 'button'; fab.id = 'nav-fab'; fab.setAttribute('aria-label', 'Home. Hold for the navigation menu');
    fab.innerHTML = '<span class="nfab-ic">' + icon('dashboard') + '</span>';
    var back = document.createElement('div'); back.id = 'nav-fab-back'; back.addEventListener('click', close);
    document.body.appendChild(back); document.body.appendChild(ring); document.body.appendChild(fab);
    fab.addEventListener('pointerdown', down); fab.addEventListener('pointermove', move);
    fab.addEventListener('pointerup', up); fab.addEventListener('pointercancel', function () { cancelHold(); close(); });
    fab.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    fab.addEventListener('keydown', function (e) { if (e.key === 'ArrowUp' || e.key === 'Enter' && e.shiftKey) { e.preventDefault(); show(true); } else if (e.key === 'Escape') close(); });
  }
  function show(st) { open = true; var cp = curPage(); items.forEach(function (i) { i.classList.toggle('cur', i.dataset.page === cp); }); sticky = !!st; body.classList.add('nfab-open'); items.forEach(function (i) { i.tabIndex = 0; }); vib(12); }
  function close() { open = false; sticky = false; hover = -1; body.classList.remove('nfab-open'); if (tip) tip.classList.remove('show'); items.forEach(function (i) { i.classList.remove('on'); i.tabIndex = -1; }); }
  function cancelHold() { if (timer) { clearTimeout(timer); timer = null; } }
  function go(p) { close(); vib(8); if (typeof navigateTo === 'function') navigateTo(p); }
  function down(e) {
    if (e.button > 0) return; e.preventDefault();
    pid = e.pointerId; moved = false; try { fab.setPointerCapture(pid); } catch (x) {}
    fab.classList.add('press');
    if (open && sticky) return;                                   // menu sudah terbuka: tunggu pilihan
    cancelHold(); timer = setTimeout(function () { timer = null; show(false); }, 280);
  }
  function pick(e) {
    var best = -1, bd = 1e9;
    items.forEach(function (it, i) {
      var r = it.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (d < bd) { bd = d; best = i; }
    });
    return bd < 46 ? best : -1;
  }
  function move(e) {
    if (e.pointerId !== pid) return; moved = true;
    if (!open) return;
    var h = pick(e);
    if (h !== hover) { hover = h; items.forEach(function (it, i) { it.classList.toggle('on', i === h); }); if (h >= 0) { vib(6); tip.textContent = LAB[PAGES[h]]; } }
    tip.classList.toggle('show', hover >= 0);
  }
  function up(e) {
    if (e.pointerId !== pid) return; pid = null; fab.classList.remove('press');
    try { fab.releasePointerCapture(e.pointerId); } catch (x) {}
    var wasTimer = !!timer; cancelHold();
    if (!open) { if (wasTimer || !moved) go('dashboard'); return; }                       // ketukan singkat = Home
    if (hover >= 0) { go(PAGES[hover]); return; }
    if (sticky) { close(); return; }                                                       // ketuk lagi saat menu terbuka = tutup
    var r = fab.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.sqrt(dx * dx + dy * dy) > 70) { close(); return; }                           // dilepas di luar ikon & tombol = batal, menu tertutup
    sticky = true; tip.classList.remove('show');                                           // lepas tanpa memilih: menu tetap terbuka, ketuk item
  }
  function sync() {
    var on = get() === 'fab';
    body.classList.toggle('nav-fab-on', on);
    if (on) { build(); } else if (fab) close();
    paintSel();
  }
  /* kartu pilihan di Setelan */
  function paintSel() {
    var c = document.getElementById('setting-navmode'); if (!c) return;
    c.querySelectorAll('[data-nav]').forEach(function (b) { b.classList.toggle('on', b.dataset.nav === get()); b.setAttribute('aria-pressed', b.dataset.nav === get()); });
  }
  function mount() {
    var after = document.getElementById('setting-ui') || document.getElementById('setting-theme');
    if (!after || document.getElementById('setting-navmode')) return;
    var el = document.createElement('div'); el.className = 'settings-item navmode-item'; el.id = 'setting-navmode';
    el.innerHTML =
      '<div class="settings-icon icon-blue-jp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px"><rect x="3" y="14" width="18" height="6" rx="2"/><circle cx="12" cy="9" r="3"/></svg></div>' +
      '<div class="settings-text"><div class="settings-label">' + tx('settings.nav.label', 'Navigasi') + '</div><div class="settings-desc">' + tx('settings.nav.desc', 'Pilih bar menu bawah atau satu tombol Home yang bisa ditahan & digeser') + '</div></div>' +
      '<div class="navmode-pick">' +
        '<button type="button" data-nav="bar"><span class="nm-prev nm-bar"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><b>' + tx('settings.nav.bar', 'Bar bawah') + '</b></button>' +
        '<button type="button" data-nav="fab"><span class="nm-prev nm-fab"><i></i></span><b>' + tx('settings.nav.fab', 'Tombol tengah') + '</b></button>' +
      '</div>';
    after.parentNode.insertBefore(el, after.nextSibling);
    el.querySelectorAll('[data-nav]').forEach(function (b) {
      b.addEventListener('click', function () {
        try { localStorage.setItem(KEY, b.dataset.nav); } catch (e) {}
        sync();
        if (b.dataset.nav === 'fab' && typeof _showStatusToast === 'function') _showStatusToast(tx('settings.nav.hint', 'Tahan tombol Home lalu geser ke halaman yang dituju'), 4500);
      });
    });
    paintSel();
  }
  function init() { mount(); sync(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();


/* ═══ ONBOARDING — panduan untuk pengguna baru ═══
   Tampil otomatis sekali (kunci 'mnn_onb_v1') hanya untuk pengguna yang belum punya progres belajar.
   Bisa dibuka lagi dari Setelan › Panduan aplikasi. Public API: ONB.open(), ONB.close(). */
const ONB = (function () {
  'use strict';
  var KEY = 'mnn_onb_v1', el = null, step = 0, last = null;
  var ic = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var ICON = {
    logo:  '<img src="assets/mnn-logo.png" alt="" draggable="false">',
    book:  ic('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>'),
    cards: ic('<rect x="3" y="6" width="14" height="14" rx="2.5"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/><path d="M7.5 13h5M7.5 16.5h3"/>'),
    kana:  '<span class="onb-kana">あ</span>',
    quiz:  ic('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 4.8M3.5 12l1.2 1.2L7 10.8M3.5 18l1.2 1.2L7 16.8"/>'),
    cal:   ic('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14.5h3"/>'),
    crown: ic('<path d="M3.5 8.5 7.5 12 12 5l4.5 7 4-3.5-1.7 9.5H5.2z"/>'),
    tune:  ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')
  };
  var STEPS = [
    { i: 'logo', t: 'Welcome to MNN Learning Sora', p: 'Learn Japanese from zero, following the Minna no Nihongo order, with English explanations. This short guide helps you find every feature.' },
    { i: 'book', t: 'Learn lesson by lesson', p: 'Open the Lessons tab, pick a lesson, then study grammar, vocabulary and practice. Pick up from your last lesson straight from Home.' },
    { i: 'cards', t: 'Memorise vocabulary with flashcards', p: 'In the Kotoba tab, tap a card to see the meaning and an example sentence. Mark words you know as "Learned" so your progress is saved.' },
    { i: 'kana', t: 'Start with Kana', p: 'Cannot read yet? The Kana tab teaches hiragana and katakana through flashcards, multiple-choice quizzes and romaji typing practice.' },
    { i: 'quiz', t: 'Test yourself', p: 'The Quiz tab has a quiz for every lesson. For exam prep, open Exam Simulation on Home: JLPT N5 and N4, plus JFT-Basic.' },
    { i: 'cal', t: 'Review at the right time', p: 'Words you have learned come back in SRS Review after 1, 3, 7, 14 and 30 days. See the schedule, streak and stats in the Calendar tab.' },
    { i: 'crown', t: 'Free and Premium', p: 'The first few lessons are free. The crown icon at the top unlocks every lesson and Premium feature whenever you are ready.' },
    { i: 'tune', t: 'Make it yours', p: 'Pick a colour theme and how you move between pages. You can change both any time in Settings.', custom: true }
  ];
  var COLORS = [['biru', '#2F4EA2'], ['hijau', '#1F7A5C'], ['merah', '#B33A3A'], ['ungu', '#6A4FB0'], ['abu', '#3C4650']];

  function curUI() { try { return (window.MNN_UI && MNN_UI.get()) || 'biru'; } catch (e) { return 'biru'; } }
  function curNav() { try { return localStorage.getItem('mnn_nav') === 'fab' ? 'fab' : 'bar'; } catch (e) { return 'bar'; } }
  function setNav(v) {
    var b = document.querySelector('#setting-navmode [data-nav="' + v + '"]');
    if (b) b.click(); else { try { localStorage.setItem('mnn_nav', v); } catch (e) {} }
  }
  function custom() {
    return '<div class="onb-opt"><div class="onb-lab">Colour theme</div><div class="onb-sw">' +
      COLORS.map(function (c) { return '<button type="button" data-ui="' + c[0] + '" style="background:' + c[1] + '" aria-label="' + c[0] + '"></button>'; }).join('') +
      '</div></div><div class="onb-opt"><div class="onb-lab">Navigation</div><div class="onb-nav">' +
      '<button type="button" data-nav="bar"><span class="onb-pv onb-pv-bar"><i></i><i></i><i></i><i></i><i></i></span><b>Bottom bar</b></button>' +
      '<button type="button" data-nav="fab"><span class="onb-pv onb-pv-fab"><i></i></span><b>Centre button</b></button></div>' +
      '<div class="onb-hint">Centre button: hold the Home button, then slide to the page you want.</div></div>';
  }
  function paintCustom() {
    if (!el) return;
    el.querySelectorAll('[data-ui]').forEach(function (b) { b.classList.toggle('on', b.dataset.ui === curUI()); });
    el.querySelectorAll('[data-nav]').forEach(function (b) { b.classList.toggle('on', b.dataset.nav === curNav()); });
  }
  function render(dir) {
    var s = STEPS[step], n = STEPS.length, isLast = step === n - 1;
    var body = el.querySelector('.onb-body');
    el.querySelector('.onb-sheet').classList.toggle('onb-first', step === 0);
    body.innerHTML =
      '<div class="onb-ico' + (s.i === 'logo' ? ' onb-ico-logo' : '') + '">' + ICON[s.i] + '</div>' +
      '<h2 class="onb-t" id="onb-title">' + s.t + '</h2><p class="onb-p">' + s.p + '</p>' + (s.custom ? custom() : '');
    body.classList.remove('onb-in-l', 'onb-in-r'); void body.offsetWidth; body.classList.add(dir < 0 ? 'onb-in-l' : 'onb-in-r');
    el.querySelector('.onb-dots').innerHTML = STEPS.map(function (_, i) { return '<i class="' + (i === step ? 'on' : (i < step ? 'done' : '')) + '"></i>'; }).join('');
    el.querySelector('.onb-count').textContent = (step + 1) + ' / ' + n;
    el.querySelector('.onb-next').textContent = isLast ? 'Start learning' : 'Next';
    el.querySelector('.onb-back').style.visibility = step === 0 ? 'hidden' : 'visible';
    el.querySelector('.onb-skip').style.visibility = isLast ? 'hidden' : 'visible';
    if (s.custom) paintCustom();
  }
  function go(d) {
    var nx = step + d;
    if (nx < 0) return;
    if (nx >= STEPS.length) { close(true); return; }
    step = nx; render(d);
  }
  function onKey(e) {
    if (!el) return;
    if (e.key === 'Escape') close(true);
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { if (document.activeElement && /button/i.test(document.activeElement.tagName) && e.key === 'Enter') return; go(1); }
    else if (e.key === 'ArrowLeft') go(-1);
  }
  function open(from) {
    if (el) return;
    step = typeof from === 'number' ? from : 0; last = document.activeElement;
    el = document.createElement('div'); el.id = 'onb'; el.className = 'onb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'onb-title');
    el.innerHTML =
      '<div class="onb-sheet"><div class="onb-top"><span class="onb-count"></span><button type="button" class="onb-skip">Lewati</button></div>' +
      '<div class="onb-body"></div><div class="onb-dots"></div>' +
      '<div class="onb-act"><button type="button" class="onb-back">Back</button><button type="button" class="onb-next"></button></div></div>';
    document.body.appendChild(el);
    document.body.classList.add('onb-open');
    el.querySelector('.onb-next').addEventListener('click', function () { go(1); });
    el.querySelector('.onb-back').addEventListener('click', function () { go(-1); });
    el.querySelector('.onb-skip').addEventListener('click', function () { close(true); });
    el.addEventListener('click', function (e) {
      var u = e.target.closest('button[data-ui]'), n = e.target.closest('button[data-nav]');
      if (u && window.MNN_UI) { MNN_UI.set(u.dataset.ui); paintCustom(); }
      else if (n) { setNav(n.dataset.nav); paintCustom(); }
    });
    document.addEventListener('keydown', onKey);
    render(1);
    requestAnimationFrame(function () { el && el.classList.add('show'); });
  }
  function close(done) {
    if (!el) return;
    if (done) { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
    var node = el; el = null; node.classList.remove('show');
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('onb-open');
    setTimeout(function () { node.remove(); }, 220);
    try { last && last.focus && last.focus({ preventScroll: true }); } catch (e) {}
  }
  /* pengguna lama (sudah punya progres) tidak diganggu */
  function hasProgress() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (/^mnn_(learned|kana_hafal|kana_prog|kanji_hafal|bunpou_prog|srs_v1|renshu_)/.test(k)) {
          var v = localStorage.getItem(k) || '';
          if (v.length > 2 && v !== 'null' && v !== '{}' && v !== '[]') return true;
        }
      }
      var g = JSON.parse(localStorage.getItem('mnn_gamify') || '{}');
      if (g && g.totalEXP > 0) return true;
    } catch (e) {}
    return false;
  }
  function autoStart() {
    try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
    if (hasProgress()) { try { localStorage.setItem(KEY, '1'); } catch (e) {} return; }
    var tries = 0, t = setInterval(function () {
      tries++;
      if (!document.getElementById('splash') || tries > 40) { clearInterval(t); setTimeout(function () { try { if (!localStorage.getItem(KEY)) open(); } catch (e) {} }, 700); }
    }, 400);
  }
  /* kartu di Setelan untuk membuka lagi */
  function mount() {
    var after = document.getElementById('setting-navmode') || document.getElementById('setting-ui');
    if (!after || document.getElementById('setting-onb')) return;
    var row = document.createElement('div'); row.className = 'settings-item'; row.id = 'setting-onb'; row.style.cursor = 'pointer';
    row.innerHTML = '<div class="settings-icon icon-blue-jp">' + ic('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1.1.9-1.1 1.7"/><path d="M12 16.8h.01"/>').replace('<svg ', '<svg style="width:17px;height:17px" ') + '</div>' +
      '<div class="settings-text"><div class="settings-label">App guide</div><div class="settings-desc">See the intro to the features again</div></div>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;opacity:.5;flex:none"><path d="m9 6 6 6-6 6"/></svg>';
    row.addEventListener('click', function () { open(0); });
    after.parentNode.insertBefore(row, after.nextSibling);
  }
  function init() { mount(); autoStart(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { open: open, close: close };
})();
