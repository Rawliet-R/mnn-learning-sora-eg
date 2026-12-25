/* ============================================================
   MNN Learning — English edition: example-sentence localization
   Runs only when edition = 'en'. Replaces Indonesia-specific places
   and Indonesian personal names in the EN-visible fields of DB
   (ex, ex_romaji, ex_en, p_en). Original fields (ex_id, p, and the
   data.js source itself) are never edited: set MNN_EDITION='id'
   and nothing here runs.
   Vocabulary words themselves (インドネシア, ジャカルタ, インドネシアご,
   インドミ) are kept as-is; only their own examples are left alone.
   ============================================================ */
(function () {
  "use strict";
  if (typeof DB === "undefined") return;
  if (document.documentElement.getAttribute("data-edition") !== "en") return;

  var KEEP_EX = { "インドネシア": 1, "ジャカルタ": 1, "インドネシアご": 1, "インドミ": 1 };

  var JP = [
    ["インドネシアの中部ジャワに", "アメリカのカリフォルニアに"],
    ["インドネシア語", "英語"],
    ["インドネシア人", "アメリカ人"],
    ["インドネシアじん", "アメリカじん"],
    ["インドネシア", "アメリカ"],
    ["ジャカルタ", "東京"],
    ["アフマド", "ジョン"],
    ["アミさん", "エミリーさん"],
    ["ニナさん", "サラさん"],
    ["アニさん", "アンナさん"],
    ["シタさん", "リサさん"],
    ["ニアさん", "メアリーさん"]
  ];
  var RO = [
    ["Indoneshiajin", "Amerikajin"],
    ["Indoneshia", "Amerika"],
    ["Afumado", "Jon"],
    ["Jakaruta", "Toukyou"]
  ];
  var EN = [
    ["Central Java, Indonesia", "California, USA"],
    ["in Indonesian?", "in English?"],
    ["Indonesian", "American"],
    ["Indonesia", "America"],
    ["Jakarta", "Tokyo"],
    [/\bAhmad\b/g, "John"],
    [/\bAmi\b/g, "Emily"],
    [/\bNina\b/g, "Sara"],
    [/\bAni\b/g, "Anna"],
    [/\bSita\b/g, "Lisa"],
    [/\bNia\b/g, "Mary"]
  ];

  function apply(str, table) {
    for (var i = 0; i < table.length; i++) {
      var a = table[i][0], b = table[i][1];
      str = typeof a === "string" ? str.split(a).join(b) : str.replace(a, b);
    }
    return str;
  }

  function fix(o) {
    var keepEx = KEEP_EX[o.kana] === 1;
    if (typeof o.ex === "string" && !keepEx) o.ex = apply(o.ex, JP);
    if (typeof o.ex_romaji === "string" && !keepEx) o.ex_romaji = apply(o.ex_romaji, RO);
    if (typeof o.ex_en === "string" && !keepEx) o.ex_en = apply(o.ex_en, EN);
    if (typeof o.p_en === "string") o.p_en = apply(apply(o.p_en, JP), EN);
  }

  function walk(x) {
    if (!x || typeof x !== "object") return;
    if (Array.isArray(x)) { x.forEach(walk); return; }
    fix(x);
    Object.keys(x).forEach(function (k) { if (x[k] && typeof x[k] === "object") walk(x[k]); });
  }
  walk(DB);
})();
