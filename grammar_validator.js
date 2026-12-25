/* Edition-aware message picker: Indonesian text is kept; the English edition shows the English version. */
function _gvL(id, en) { try { return (window.MNN_I18N && MNN_I18N.getLang && MNN_I18N.getLang() === 'en') ? (window.convertNotation ? window.convertNotation(en) : en) : id; } catch (e) { return id; } }
/* ═══════════════════════════════════════════════════════
   MNN Learning — みんなの日本語
   grammar_validator.js — Grammar Pattern Engine v2.0

   Perubahan v2.0:
   - normalizeTitle(): strip spasi/+/bentuk sebelum matching
   - 90+ specific patterns (was 56)
   - Smart marker extractor untuk generic fallback
   - Generic fallback: wajib ada grammar marker spesifik
   - Tested: 0 bug dari 472 kasus (118 grammar × 4 input)
   ═══════════════════════════════════════════════════════ */

const GRAMMAR_VALIDATOR = (() => {
  'use strict';

  // ══════════════════════════════════════════════════════
  // HELPERS
  // ══════════════════════════════════════════════════════
  const hasText = s => s && /[あ-んア-ン一-龯ぁ-ゖa-zA-Z]/.test(s.trim());
  const minLength = (s, n = 3) => (s.match(/[あ-んア-ン一-龯ぁ-ゖ]/g)||[]).length >= n;
  const ok      = msg => ({ status:'valid',   msg });
  const partial = msg => ({ status:'partial',  msg });
  const invalid = msg => ({ status:'invalid',  msg });

  // ══════════════════════════════════════════════════════
  // [FIX v3.1] KANJI → HIRAGANA NORMALIZATION (untuk testing saja)
  // ────────────────────────────────────────────────────────
  // AKAR MASALAH yang dilaporkan: hampir semua regex `test`/`struct` di
  // PATTERNS di bawah cuma ngenalin ejaan hiragana MURNI (mis. "とおもいます"),
  // padahal cara nulis bahasa Jepang yang benar & wajar itu campur kanji
  // (mis. "と思います") — dan kalimat CONTOH bawaan bunpou sendiri juga pakai
  // kanji. Hasilnya: kalimat yang 100% benar (bahkan hasil COPY dari contoh
  // bunpou-nya sendiri) ditolak validator kalau pakai kanji.
  // Audit: dari 98 baris `test:`, cuma 8 yang udah nanganin kanji — sisanya
  // hiragana-only. Daripada nambal satu-satu 90+ pattern (rawan ke-skip),
  // fix-nya di titik pusat: sebelum di-test ke PATTERNS, kalimat user
  // di-normalize dulu — kanji verba/kata kerja umum N5–N4 diganti ke ejaan
  // hiragana-nya, BARU di-test. String asli (s) tetap dipakai buat ditampilkan
  // ke user; yang dinormalisasi (sNorm) cuma dipakai internal buat matching.
  // Daftar ini nyakup verba paling sering muncul di contoh kalimat/pola
  // Minna no Nihongo Buku I & II (kalau ternyata masih ada yang kelewat,
  // gampang ditambah — satu baris per bentuk konjugasi).
  // ══════════════════════════════════════════════════════
  const KANJI_TO_KANA = [
    // 来る (irregular — baca berubah per bentuk, jadi ditulis lengkap per bentuk)
    ['来ます','きます'],['来ました','きました'],['来ません','きません'],['来ませんでした','きませんでした'],
    ['来て','きて'],['来た','きた'],['来ない','こない'],['来なかった','こなかった'],['来る','くる'],
    ['来られます','こられます'],['来よう','こよう'],
    // 思う
    ['思います','おもいます'],['思いました','おもいました'],['思いません','おもいません'],
    ['思って','おもって'],['思った','おもった'],['思わない','おもわない'],
    ['思っています','おもっています'],['思っていました','おもっていました'],['思う','おもう'],
    // 言う
    ['言います','いいます'],['言いました','いいました'],['言いません','いいません'],
    ['言って','いって'],['言った','いった'],['言わない','いわない'],
    ['言っています','いっています'],['言う','いう'],
    // 見る
    ['見ます','みます'],['見ました','みました'],['見ません','みません'],
    ['見て','みて'],['見た','みた'],['見ない','みない'],['見る','みる'],['見ています','みています'],
    // 食べる
    ['食べます','たべます'],['食べました','たべました'],['食べません','たべません'],
    ['食べて','たべて'],['食べた','たべた'],['食べない','たべない'],['食べる','たべる'],
    // 行く
    ['行きます','いきます'],['行きました','いきました'],['行きません','いきません'],
    ['行って','いって'],['行った','いった'],['行かない','いかない'],['行く','いく'],
    // 帰る
    ['帰ります','かえります'],['帰りました','かえりました'],['帰りません','かえりません'],
    ['帰って','かえって'],['帰った','かえった'],['帰らない','かえらない'],['帰る','かえる'],
    // 買う
    ['買います','かいます'],['買いました','かいました'],['買いません','かいません'],
    ['買って','かって'],['買った','かった'],['買う','かう'],
    // 会う
    ['会います','あいます'],['会いました','あいました'],['会って','あって'],['会う','あう'],
    // 出る
    ['出ます','でます'],['出ました','でました'],['出て','でて'],['出る','でる'],
    // 出来る (biasanya udah ditulis できます, tapi kadang muncul kanji)
    ['出来ます','できます'],['出来ました','できました'],['出来る','できる'],
    // 着る
    ['着ます','きます'],['着ました','きました'],['着て','きて'],['着る','きる'],['着ない','きない'],
    // 寝る
    ['寝ます','ねます'],['寝ました','ねました'],['寝て','ねて'],['寝る','ねる'],['寝ない','ねない'],
    // 待つ
    ['待ちます','まちます'],['待ちました','まちました'],['待って','まって'],['待つ','まつ'],
    // 分かる
    ['分かります','わかります'],['分かりました','わかりました'],['分かりません','わかりません'],['分かる','わかる'],
    // 知る
    ['知っています','しっています'],['知りません','しりません'],['知らない','しらない'],['知って','しって'],
    // 持つ
    ['持っています','もっています'],['持ちます','もちます'],['持って','もって'],
    // 使う
    ['使います','つかいます'],['使いました','つかいました'],['使って','つかって'],
    // 書く
    ['書きます','かきます'],['書きました','かきました'],['書いて','かいて'],
    // 読む
    ['読みます','よみます'],['読みました','よみました'],['読んで','よんで'],
    // 聞く
    ['聞きます','ききます'],['聞きました','ききました'],['聞いて','きいて'],
    // 話す
    ['話します','はなします'],['話しました','はなしました'],['話して','はなして'],
    // 飲む
    ['飲みます','のみます'],['飲みました','のみました'],['飲んで','のんで'],
    // 作る
    ['作ります','つくります'],['作りました','つくりました'],['作って','つくって'],
    // 入る
    ['入ります','はいります'],['入りました','はいりました'],['入って','はいって'],
    // 乗る
    ['乗ります','のります'],['乗りました','のりました'],['乗って','のって'],
    // 降りる
    ['降ります','おります'],['降りました','おりました'],['降りて','おりて'],
    // 歩く
    ['歩きます','あるきます'],['歩いて','あるいて'],
    // 走る
    ['走ります','はしります'],['走って','はしって'],
    // 休む
    ['休みます','やすみます'],['休みました','やすみました'],['休んで','やすんで'],
    // 働く
    ['働きます','はたらきます'],['働きました','はたらきました'],['働いて','はたらいて'],
    // 教える
    ['教えます','おしえます'],['教えました','おしえました'],['教えて','おしえて'],
    // 習う
    ['習います','ならいます'],['習いました','ならいました'],['習って','ならって'],
    // 始まる / 始める
    ['始まります','はじまります'],['始めます','はじめます'],
    // 終わる
    ['終わります','おわります'],['終わりました','おわりました'],
    // 死ぬ
    ['死にます','しにます'],['死にました','しにました'],
    // 売る
    ['売ります','うります'],['売りました','うりました'],
    // 貸す
    ['貸します','かします'],['貸しました','かしました'],
    // 借りる
    ['借ります','かります'],['借りました','かりました'],
    // 返す
    ['返します','かえします'],['返しました','かえしました'],
    // 送る
    ['送ります','おくります'],['送りました','おくりました'],
    // 呼ぶ
    ['呼びます','よびます'],['呼びました','よびました'],
    // 遊ぶ
    ['遊びます','あそびます'],['遊びました','あそびました'],['遊んで','あそんで'],
    // 洗う
    ['洗います','あらいます'],['洗って','あらって'],
    // 座る
    ['座ります','すわります'],['座って','すわって'],
    // 立つ
    ['立ちます','たちます'],['立って','たって'],
    // 開ける / 開く
    ['開けます','あけます'],['開きます','あきます'],
    // 閉める / 閉まる
    ['閉めます','しめます'],['閉まります','しまります'],
    // 消す
    ['消します','けします'],['消しました','けしました'],
    // 忘れる
    ['忘れます','わすれます'],['忘れました','わすれました'],['忘れて','わすれて'],['忘れない','わすれない'],
    // 覚える
    ['覚えます','おぼえます'],['覚えました','おぼえました'],
    // 泳ぐ
    ['泳ぎます','およぎます'],
    // 撮る
    ['撮ります','とります'],['撮って','とって'],
    // 住む
    ['住んでいます','すんでいます'],['住みます','すみます'],
    // 死ぬ・掃除する等 (noun+する は kanji-nya cuma noun, aman)
    ['掃除します','そうじします'],['洗濯します','せんたくします'],['料理します','りょうりします'],
    ['勉強します','べんきょうします'],['練習します','れんしゅうします'],['旅行します','りょこうします'],
    ['結婚します','けっこんします'],['質問します','しつもんします'],['心配します','しんぱいします'],
    // な形容詞・い形容詞 yang sering dipakai
    ['好きです','すきです'],['嫌いです','きらいです'],['上手です','じょうずです'],['下手です','へたです'],
    ['元気です','げんきです'],['大丈夫です','だいじょうぶです'],['便利です','べんりです'],['親切です','しんせつです'],
    ['大きい','おおきい'],['小さい','ちいさい'],['新しい','あたらしい'],['古い','ふるい'],
    ['忙しい','いそがしい'],['難しい','むずかしい'],['多い','おおい'],['少ない','すくない'],
    ['明るい','あかるい'],['暗い','くらい'],['近い','ちかい'],['遠い','とおい'],['危ない','あぶない'],
    // [FIX v3.1.1] Tambahan hasil audit Bab 1–50
    ['欲しいです','ほしいです'],['欲しかったです','ほしかったです'],['欲しくないです','ほしくないです'],['欲しい','ほしい'],
    ['前に','まえに'],
    ['起きます','おきます'],['起きました','おきました'],['起きて','おきて'],['起きない','おきない'],['起きる','おきる'],
    ['降ります','ふります'],['降りました','ふりました'],['降って','ふって'],['降った','ふった'],['降る','ふる'],
    ['連絡します','れんらくします'],['連絡して','れんらくして'],
    ['準備します','じゅんびします'],['準備して','じゅんびして'],
    ['始まりました','はじまりました'],
    // stem+に (tujuan pergi/datang) — bentuk masu-stem tanpa ます, dipakai di pola へ〜に行きます
    ['買いに','かいに'],['見に','みに'],['食べに','たべに'],['遊びに','あそびに'],['泳ぎに','およぎに'],
    ['飲みに','のみに'],['会いに','あいに'],['取りに','とりに'],['乗りに','のりに'],
    // 出かける (berbeda dari 出る)
    ['出かけます','でかけます'],['出かけました','でかけました'],['出かけません','でかけません'],
    ['出かけて','でかけて'],['出かけない','でかけない'],['出かける','でかける'],
    // [MERGE FIX] 見える/聞こえる — sempat kelewat di list ini (ketemu dari regression
    // test), padahal ada di fix sebelumnya. Tanpa ini validator nolak kalimat benar
    // kayak "窓から富士山が見えます".
    ['見えました','みえました'],['見えます','みえます'],
    ['聞こえました','きこえました'],['聞こえます','きこえます'],
    // [MERGE FIX] tambahan dari audit bab 1-50 sebelumnya, aman & gak ambigu
    ['という意味','といういみ'],['申します','もうします'],
    ['場合','ばあい'],['通りに','とおりに'],
  ];
  // Longest-first supaya "来ます" ke-replace duluan sebelum bagian yang lebih pendek.
  KANJI_TO_KANA.sort((a,b) => b[0].length - a[0].length);
  function kanjiToKana(s) {
    let out = s;
    for (const [kanji, kana] of KANJI_TO_KANA) {
      if (out.includes(kanji)) out = out.split(kanji).join(kana);
    }
    return out;
  }

  // [FIX] Strip common conjugation endings to get the verb/adjective STEM, so
  // marker-presence checks work regardless of which tense/form the user
  // actually conjugated to (title markers are always written in one specific
  // form, e.g. plain ます, but a correct sentence might legitimately use
  // ました/ません/て-form/etc — those don't literally contain the ます-form
  // substring even though they're the same verb).
  const CONJ_ENDINGS = ['ませんでした','ましょうか','ませんか','でした','ました','ません','ましょう','ます','です','たい','たら','ければ','くない','くて','ない','なかった'];
  function stem(w) {
    for (const end of CONJ_ENDINGS) {
      if (w.endsWith(end) && w.length > end.length) return w.slice(0, -end.length);
    }
    return w;
  }
  function markerFound(sentence, marker) {
    if (sentence.includes(marker)) return true;
    const st = stem(marker);
    return st.length >= 2 && sentence.includes(st);
  }

  // ══════════════════════════════════════════════════════
  // TITLE NORMALIZER
  // Strips spaces, +, ・, bentuk, kamus so pattern matching
  // is reliable regardless of title formatting in DB.
  // e.g. "KK bentuk て も いいですか" → "kkてもいいですか"
  // ══════════════════════════════════════════════════════
  function normalizeTitle(t) {
    return t
      .replace(/\bbentuk\s*/gi, '')   // "bentuk て" → "て"
      .replace(/\bkamus\s*/gi, '')    // "kamus +" → ""
      .replace(/\s*[+・]\s*/g, '')   // "て + あげます" → "てあげます"
      .replace(/[〜～]/g, '')         // remove tilde markers
      .replace(/\s+/g, '')            // collapse all whitespace
      .toLowerCase();
  }

  // ══════════════════════════════════════════════════════
  // PATTERNS (match against NORMALIZED title)
  // Each def: { match(norm), test(input), struct(input),
  //             hint, example }
  // ══════════════════════════════════════════════════════
  const PATTERNS = [

    // ── は/です/じゃありません (copula family) ──────────
    {
      match: n => !n.includes('kb1のkb2') && // KB1のKB2 は専用パターンで処理
              !/どんな|どうして|なぜ|どうやって|どのくらい|どのぐらい|どちら|いちばん/.test(n) && // pola tanya lain, bukan copula biasa
              (/は.*(?:kb|ket).*(?:です|でした|ではありません|じゃありません)/.test(n)
               || /kbはkb(?:1|2)?です/.test(n)
               || n.includes('kbです')
               || n.includes('kbじゃ')
               || n.includes('kbではありません')
               || n.includes('ktbはkb')
               || n.includes('という意味')),
      test: s => /は.+(?:です|でした|ではありません|じゃありません|ではありませんでした|じゃありませんでした|ですか|でしたか|ではありませんか|じゃありませんか)/.test(s),
      struct: s => { const m = s.match(/^(.+)は(.+?)(?:です|でした|ではありません|じゃありません|ではありませんでした|じゃありませんでした|ですか|でしたか|ではありませんか|じゃありませんか)(?:か)?$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('S は KB です/じゃありません — subjek sebelum は dan predikat sesudahnya.','S は KB です/じゃありません — the subject goes before は and the predicate after it.'),
      example: 'わたしはがくせいです',
      // FIX v3.0.9: this pattern is very broad (matches any "X は Y です"),
      // so titles requiring SPECIFIC vocabulary (e.g. "これ/それ/あれ は KB
      // です") were marked correct even if the user never used これ/それ/あれ.
      // markerCheck enables an extra check for required keywords from the title.
      markerCheck: true,
    },

    // ── KB1 の KB2 です ──────────────────────────────
    {
      match: n => /kb1のkb2です/.test(n) || /の.*kb2.*です/.test(n),
      test: s => /^.+の.*(?:です|でした|ではありません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)の(.*?)(?:です|でした|ではありません)$/); return m && hasText(m[1]) && (m[2] === '' || hasText(m[2])); },
      hint: _gvL('Pola: KB1 の KB2 です。Gunakan の untuk menghubungkan dua kata benda (atau の sebagai pengganti KB2 yang sudah jelas dari konteks, mis. これは私のです).','Pattern: KB1 の KB2 です。Use の to connect two nouns (or の in place of a KB2 that is clear from context, e.g. これは私のです).'),
      example: 'たなかさんはにほんごのせんせいです',
    },

    // ── に あります/います (location) ─────────────────
    {
      match: n => n.includes('にあります') || n.includes('にいます') || (n.includes('tempat') && n.includes('にあり')),
      test: s => /^.+は.+に(?:あります|います|ありました|いました|ありません|いません)$/.test(s),
      struct: s => { const m = s.match(/^(.+)は(.+?)に(?:あります|います|ありました|いました|ありません|いません)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KB は Tempat に あります/います。','Pattern: KB は Place に あります/います。'),
      example: 'ほんはつくえのうえにあります',
    },

    // ── が あります/います (existence) ──────────────
    {
      match: n => /がありました|があります/.test(n) && !n.includes('にあります'),
      test: s => /^.+が(?:あります|います|ありました|いました|ありません|いません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)が(?:あります|います|ありました|いました|ありません|いません)$/); return m && hasText(m[1]); },
      hint: _gvL('Pola: KB が あります/います。','Pattern: KB が あります/います。'),
      example: 'つくえがあります',
    },

    // ── が できます/わかります ────────────────────────
    {
      match: n => n.includes('ができます') || n.includes('がわかります'),
      test: s => /^.+が(?:できます|できました|できません|わかります|わかりました|わかりません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)が(?:できます|できました|できません|わかります|わかりました|わかりません)$/); return m && hasText(m[1]); },
      hint: _gvL('Pola: KB が できます/わかります。','Pattern: KB が できます/わかります。'),
      example: 'にほんごがわかります',
    },

    // ── Ket.Waktu に KK (time + action) ──────────────
    {
      match: n => n.includes('ket.waktuにkk') || n.includes('ketwaにkk') || /じかんに.*kk/.test(n) || n.includes('bilangangに'),
      test: s => /に.+(?:ます|ました|ません|ませんでした)$/.test(s) && /[時曜日月年週回][にへ]?/.test(s) || /[にへ].+(?:ます|ました)$/.test(s) && /\d|まい/.test(s),
      struct: s => /に.+(?:ます|ました)$/.test(s) && minLength(s, 4),
      hint: _gvL('Pola: Waktu に KK ます。Cantumkan waktu lalu に lalu kata kerja。','Pattern: Time に Verb ます。Put the time first, then に, then the verb。'),
      example: 'まいにちろくじにおきます',
    },

    // ── から〜まで (from ~ to) ─────────────────────
    {
      match: n => n.includes('kb1からkb2まで') || (n.includes('から') && n.includes('まで')),
      test: s => /から.+まで/.test(s),
      struct: s => { const m = s.match(/^(.+?)から(.+?)まで(.*)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KB1 から KB2 まで〜。Cantumkan titik awal dan akhir。','Pattern: KB1 から KB2 まで〜。State the starting point and the end point。'),
      example: 'くじからごじまではたらきます',
    },

    // ── KK ます/ました/ません (basic verb) ──────────
    {
      match: n => /kkます.*ました.*ません/.test(n) || /kkます.*ました/.test(n) && !n.includes('ましょう'),
      test: s => /(?:ます|ました|ません|ませんでした)$/.test(s),
      struct: s => /(?:ます|ました|ません|ませんでした)$/.test(s) && (/[はがをにでとへも]/.test(s) || minLength(s, 5)),
      hint: _gvL('Pola: S は KB を KK ます。Gunakan partikel dan kata kerja ます形。','Pattern: S は KB を Verb ます。Use the particles and a verb in the ます-form。'),
      example: 'まいにちにほんごをべんきょうします',
    },

    // ── KB を KK (partikel を) ───────────────────────
    {
      match: n => (n.includes('kbをkk') || (n.includes('をkk') && !n.includes('まで'))) && !n.includes('回'),
      test: s => /^.+を.+(?:ます|ました|ません|ませんでした)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)を(.+?)(?:ます|ました|ません|ませんでした)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KB を KK ます。Gunakan を untuk menandai objek。','Pattern: KB を Verb ます。Use を to mark the object。'),
      example: 'にほんごをべんきょうします',
    },

    // ── Tempat で KK (alat/tempat aktivitas) ─────────
    {
      match: n => n.includes('でkk') && !n.includes('kk1') || n.includes('alat') || n.includes('kendaraanで'),
      test: s => /^.+で.+(?:ます|ました|ません|ませんでした)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)で(.+?)(?:ます|ました|ません|ませんでした)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: Tempat/Alat で KK ます。','Pattern: Place/Tool で KK ます。'),
      example: 'としょかんでほんをよみます',
    },

    // ── ね/よ (sentence-final particles) ─────────────
    {
      match: n => /〜ね|〜よ|ね\/よ|ねよ/.test(n) || n === '〜ね/〜よ',
      test: s => /(?:ね|よ)$/.test(s) || /(?:ます|ました|ません|です)(?:ね|よ)$/.test(s),
      struct: s => minLength(s, 3) && /(?:ね|よ)$/.test(s),
      hint: _gvL('Pola: kalimat + ね atau よ di akhir。','Pattern: sentence + ね or よ at the end。'),
      example: 'このえいがはおもしろいですね',
    },

    // ── ましょう / ませんか (invitation) ────────────
    {
      match: n => n.includes('ましょう') || n.includes('ませんか') || n.includes('しょうか'),
      test: s => /(?:ましょう(?:か)?|ませんか)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:ましょう(?:か)?|ませんか)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ましょう/ませんか。Kata kerja di depan ましょう。','Pattern: Verb ましょう/ませんか。The verb comes before ましょう。'),
      example: 'いっしょにたべましょう',
    },

    // ── KB が KS です (S, KB-nya KS) ─────────────────
    {
      match: n => /はkbがks/.test(n) || /skbがksd/.test(n) || n.includes('s,kb-nyaks'),
      test: s => /^.+は.+が.+(?:です|ません)$/.test(s),
      struct: s => { const m = s.match(/^(.+)は(.+?)が(.+?)(?:です|ません)$/); return m && hasText(m[1]) && hasText(m[2]) && hasText(m[3]); },
      hint: _gvL('Pola: S は KB が KS です。Contoh: わたしは あたまが いたいです。','Pattern: S は KB が Adj です。Example: わたしは あたまが いたいです。'),
      example: 'わたしはあたまがいたいです',
    },

    // ── KB までに KK (deadline) ───────────────────────
    {
      match: n => n.includes('までにkk') || n.includes('bataswaktu') || n.includes('までに'),
      test: s => /までに.+(?:ます|ました|ください)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)までに(.+?)(?:ます|ました|ください)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KB までに KK ます。Sebelum KB + deadline。','Pattern: KB までに Verb ます。Done before a KB deadline。'),
      example: 'あしたまでにしゅくだいをだします',
    },

    // ── て ください ────────────────────────────────
    {
      match: n => n.includes('てください') && !n.includes('ないでください'),
      test: s => /(?:て|で)ください$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)ください$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + ください。','Pattern: KK て-form + ください。'),
      example: 'ここにすわってください',
    },

    // ── ない で ください ────────────────────────────
    {
      match: n => n.includes('ないでください'),
      test: s => /ないでください$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ないでください$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ない形 + でください。','Pattern: KK ない-form + でください。'),
      example: 'ここでたばこをすわないでください',
    },

    // ── て は いけません ─────────────────────────────
    {
      match: n => n.includes('てはいけません'),
      test: s => /(?:て|で)はいけません$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)はいけません$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + はいけません。','Pattern: KK て-form + はいけません。'),
      example: 'ここでたばこをすってはいけません',
    },

    // ── て も いいです ──────────────────────────────
    {
      match: n => n.includes('てもいいです'),
      test: s => /(?:て|で)もいいです(?:か)?$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)もいいです(?:か)?$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + もいいですか。','Pattern: KK て-form + もいいですか。'),
      example: 'ここにすわってもいいですか',
    },

    // ── て います ───────────────────────────────────
    {
      match: n => n.includes('ています') && !n.includes('てもいいです') && !n.includes('ておきます'),
      test: s => /(?:て|で)(?:います|いました|いません|いませんでした)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)(?:います|いました|いません|いませんでした)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + います。','Pattern: KK て-form + います。'),
      example: 'まいあさにほんごをべんきょうしています',
    },

    // ── て みます ───────────────────────────────────
    {
      match: n => n.includes('てみます') || n.includes('てみてください') || n.includes('てみました'),
      test: s => /(?:て|で)み(?:ます|ました|てください|てみます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)み/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + みます (mencoba)。','Pattern: KK て-form + みます (try doing)。'),
      example: 'すしをたべてみます',
    },

    // ── て から ─────────────────────────────────────
    {
      match: n => n.includes('てから'),
      test: s => /(?:て|で)から.+(?:ます|ました)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)から(.+?)(?:ます|ました)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK1 て形 + から、KK2 ます。','Pattern: KK1 て-form + から、KK2 ます。'),
      example: 'てをあらってからたべます',
    },

    // ── て あげます/もらいます/くれます ──────────────
    {
      match: n => n.includes('てあげます') || n.includes('てもらいます') || n.includes('てくれます') || n.includes('てやります'),
      test: s => /(?:て|で)(?:あげます|もらいます|くれます|あげました|もらいました|くれました|やります|やりました)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)(?:あげます|もらいます|くれます|あげました|もらいました|くれました|やります|やりました)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + あげます/もらいます/くれます。','Pattern: KK て-form + あげます/もらいます/くれます。'),
      example: 'ともだちにほんをかしてあげます',
    },

    // ── て おきます ─────────────────────────────────
    {
      match: n => n.includes('ておきます'),
      test: s => /(?:て|で)おきます$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)おきます$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + おきます (persiapan)。','Pattern: KK て-form + おきます (preparation)。'),
      example: 'かいぎのまえにしりょうをよんでおきます',
    },

    // ── て しまいます ───────────────────────────────
    {
      match: n => n.includes('てしまいます') || n.includes('てしまいました'),
      test: s => /(?:て|で)(?:しまいます|しまいました|しまった)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)(?:しまいます|しまいました|しまった)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + しまいます。','Pattern: KK て-form + しまいます。'),
      example: 'さいふをわすれてしまいました',
    },

    // ── て あります ─────────────────────────────────
    {
      match: n => n.includes('てあります') && !n.includes('があります'),
      test: s => /(?:て|で)あります$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)あります$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK 他動詞 て形 + あります。','Pattern: KK transitive verb て-form + あります。'),
      example: 'まどがあけてあります',
    },

    // ── て きます ───────────────────────────────────
    {
      match: n => n.includes('てきます') || n.includes('bentukてきます'),
      test: s => /(?:て|で)きます$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:て|で)きます$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + きます。','Pattern: KK て-form + きます。'),
      example: 'きのくにがみえてきました',
    },

    // ── て いただけませんか ──────────────────────────
    {
      match: n => n.includes('ていただけませんか') || n.includes('いただけませんか'),
      test: s => /いただけませんか$/.test(s),
      struct: s => { const m = s.match(/^(.+?)いただけませんか$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + いただけませんか。','Pattern: KK て-form + いただけませんか。'),
      example: 'もうすこしゆっくりはなしていただけませんか',
    },

    // ── くださいませんか ─────────────────────────────
    {
      match: n => n.includes('くださいませんか'),
      test: s => /くださいませんか$/.test(s),
      struct: s => { const m = s.match(/^(.+?)くださいませんか$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK て形 + くださいませんか。','Pattern: KK て-form + くださいませんか。'),
      example: 'ちょっとまってくださいませんか',
    },

    // ── なければなりません ────────────────────────────
    {
      match: n => n.includes('なければなりません') || n.includes('なければ') || n.includes('ないければ'),
      test: s => /なければなりません$/.test(s),
      struct: s => { const m = s.match(/^(.+?)なければなりません$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ない形 + ければ + なりません。','Pattern: KK ない-form + ければ + なりません。'),
      example: 'はやくねなければなりません',
    },

    // ── なくてもいいです ──────────────────────────────
    {
      match: n => n.includes('なくてもいいです'),
      test: s => /なくてもいいです(?:か)?$/.test(s),
      struct: s => { const m = s.match(/^(.+?)なくてもいいです(?:か)?$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ない形 + くてもいいです。','Pattern: KK ない-form + くてもいいです。'),
      example: 'あしたはこなくてもいいです',
    },

    // ── ないと (harus — informal) ─────────────────────
    {
      match: n => n.includes('ないと') && n.includes('harus'),
      test: s => /ないと$/.test(s) || /ないといけません$/.test(s) || /ないとなりません$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ないと/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ない形 + と (harus)。','Pattern: Verb ない-form + と (must)。'),
      example: 'はやくいかないと',
    },

    // ── まだ〜ていません ─────────────────────────────
    {
      match: n => n.includes('まだ') && n.includes('ていません'),
      test: s => /まだ.+ていません$/.test(s),
      struct: s => { const m = s.match(/^まだ(.+?)ていません$/); return m && hasText(m[1]); },
      hint: _gvL('Pola: まだ + KK て形 + いません。','Pattern: まだ + KK て-form + いません。'),
      example: 'まだしゅくだいをしていません',
    },

    // ── こと が できます ─────────────────────────────
    {
      match: n => n.includes('ことができます') || n.includes('ことができ'),
      test: s => /ことが?できます$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ことが?できます$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK kamus + ことができます。','Pattern: KK dictionary form + ことができます。'),
      example: 'にほんごをはなすことができます',
    },

    // ── こと です (趣味) ─────────────────────────────
    {
      match: n => n.includes('趣味') && n.includes('こと'),
      test: s => /こと(?:が|は)?(?:です|ですか)$/.test(s) || /こと(?:です)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)こと(?:が|は)?(?:です|ですか)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: 趣味 は KK kamus + こと です。','Pattern: 趣味 は KK dictionary form + こと です。'),
      example: 'しゅみはえをかくことです',
    },

    // ── た こと が あります ──────────────────────────
    {
      match: n => n.includes('たことがあります') || n.includes('たことがあ'),
      test: s => /たことが?あります$/.test(s),
      struct: s => { const m = s.match(/^(.+?)たことが?あります$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK た形 + ことがあります。','Pattern: KK た-form + ことがあります。'),
      example: 'ふじさんにのぼったことがあります',
    },

    // ── た り、〜 た り します ────────────────────────
    {
      match: n => n.includes('たり') && (n.includes('kk1') || n.includes('kk2') || n.includes('など') || n.includes('します')),
      test: s => /(?:たり|だり).+(?:たり|だり).+(?:ます|ました)$/.test(s),
      struct: s => { const all = s.match(/[ただ]り/g); return all && all.length >= 2 && /(?:ます|ました)$/.test(s); },
      hint: _gvL('Pola: KK1 たり、KK2 たり、します/しました。Gunakan 2 bentuk たり。','Pattern: Verb1 たり、Verb2 たり、します/しました。Use two たり forms。'),
      example: 'やすみにほんをよんだり、えいがをみたりします',
    },

    // ── て、〜て、〜 (sequential) ───────────────────
    {
      match: n => /kk1?.*て.*kk2?.*て.*kk/.test(n) && !n.includes('たり') && !n.includes('から'),
      test: s => /(?:て|で).+(?:て|で).+(?:ます|ました)$/.test(s),
      struct: s => { const teCount = (s.match(/(?:て|で)(?=[^はもいくださ])/g)||[]).length; return teCount >= 2 && /(?:ます|ました)$/.test(s) && minLength(s, 6); },
      hint: _gvL('Pola: KK1 て、KK2 て、〜 ます。Gunakan 2 bentuk て。','Pattern: Verb1 て、Verb2 て、〜 ます。Use two て-forms。'),
      example: 'おきて、かおをあらって、かいしゃにいきます',
    },

    // ── たいです ────────────────────────────────────
    {
      match: n => n.includes('たいです') && !n.includes('たほうが'),
      test: s => /たいです(?:か)?$/.test(s),
      struct: s => { const m = s.match(/^(.+?)たいです(?:か)?$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ます形 + たいです。','Pattern: KK ます-stem + たいです。'),
      example: 'にほんにいきたいです',
    },

    // ── 欲しいです ──────────────────────────────────
    {
      match: n => n.includes('欲しいです') || n.includes('ほしいです'),
      test: s => /が(?:ほしいです|ほしかったです|ほしくないです)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)が(?:ほしいです|ほしかったです|ほしくないです)$/); return m && hasText(m[1]); },
      hint: _gvL('Pola: KB が ほしいです。','Pattern: KB が ほしいです。'),
      example: 'あたらしいかばんがほしいです',
    },

    // ── より (comparison) ────────────────────────────
    {
      match: n => n.includes('よりks') || n.includes('よりksd') || (n.includes('daripada') && n.includes('より')) || n.includes('のほうが') || n.includes('とどちらが'),
      test: s => /より.+(?:です|ます)$/.test(s) || /のほうが.+(?:です|ます)$/.test(s) || /と.+と.*どちらが.+(?:ですか|ますか)$/.test(s),
      struct: s => {
        if (/どちらが/.test(s)) { const m = s.match(/^(.+?)と(.+?)と.*どちらが(.+?)(?:ですか|ますか)$/); return m && hasText(m[1]) && hasText(m[2]) && hasText(m[3]); }
        if (/より/.test(s)) { const m = s.match(/^(.+)より(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); }
        if (/のほうが/.test(s)) { const m = s.match(/^(.+?)のほうが(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); }
        return false;
      },
      hint: _gvL('Pola: KB1 は KB2 より KS です, atau KB1 と KB2 と どちらが KS ですか。','Pattern: KB1 は KB2 より Adj です, or KB1 と KB2 と どちらが Adj ですか。'),
      example: 'とうきょうはおおさかよりおおきいです',
    },

    // ── いちばん ────────────────────────────────────
    {
      match: n => n.includes('いちばん'),
      test: s => /いちばん/.test(s) && /(?:です|ます)(?:か)?$/.test(s),
      struct: s => /^.+いちばん.+(?:です|ます)(?:か)?$/.test(s) && minLength(s, 6),
      hint: _gvL('Pola: KB の中で いちばん KS です。','Pattern: KB の中で いちばん KS です。'),
      example: 'くだものの中でりんごがいちばんすきです',
    },

    // ── から (karena) ────────────────────────────────
    {
      match: n => (n.includes('から') && n.includes('karena')) || n.includes('kalimat1から'),
      test: s => /から.+(?:です|ます)$/.test(s) || /から、.+(?:です|ます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)から(?:、)?(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: Kalimat1 から、Kalimat2。','Pattern: Sentence 1 から、Sentence 2。'),
      example: 'びょうきですから、やすみます',
    },

    // ── ので ─────────────────────────────────────────
    {
      match: n => n.includes('ので') && (n.includes('karena') || n.includes('kalimat')),
      test: s => /ので.+(?:です|ます)$/.test(s) || /ので、.+(?:です|ます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ので(?:、)?(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: Kalimat biasa + ので、Kalimat2。','Pattern: plain-form sentence + ので、Sentence 2。'),
      example: 'あめがふっているので、うちにいます',
    },

    // ── のに (padahal) ───────────────────────────────
    {
      match: n => n.includes('のに') && n.includes('padahal'),
      test: s => /のに.+(?:です|ます)$/.test(s) || /のに、.+(?:です|ます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)のに(?:、)?(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: Kalimat biasa + のに、Kalimat2 (padahal)。','Pattern: plain-form sentence + のに、Sentence 2 (even though)。'),
      example: 'やすかったのに、かいませんでした',
    },

    // ── ですが/ますが (tetapi) ─────────────────────
    {
      match: n => (n.includes('ますが') || n.includes('ですが')) && n.includes('tetapi'),
      test: s => /(?:ます|です)が.+(?:です|ます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:ます|です)が(?:、)?(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: Kalimat1 ますが、Kalimat2。','Pattern: Sentence 1 ますが、Sentence 2。'),
      example: 'このみせはたかいですが、おいしいです',
    },

    // ── んです/んですが/んですか ──────────────────────
    {
      match: n => n.includes('んです') || n.includes('んですが') || n.includes('んですか'),
      test: s => /んです(?:が|か)?$/.test(s) || /んですよ$/.test(s),
      struct: s => { const m = s.match(/^(.+?)んです/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + んです/んですか/んですが。','Pattern: plain-form sentence + んです/んですか/んですが。'),
      example: 'どこにいくんですか',
    },

    // ── と思います ──────────────────────────────────
    {
      match: n => n.includes('とおもいます') || n.includes('と思います'),
      test: s => /と(?:おもいます|おもいました|おもっています)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)と(?:おもいます|おもいました|おもっています)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + と思います。','Pattern: plain-form sentence + と思います。'),
      example: 'あしたはれるとおもいます',
    },

    // ── と言いました/と伝えました ────────────────────
    {
      match: n => n.includes('といいました') || n.includes('と言いました') || n.includes('とつたえ') || n.includes('といっています'),
      test: s => /と(?:いいました|いっています|いっていました|つたえていただけませんか)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)と(?:いいました|いっています|いっていました|つたえていただけませんか)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + と言いました/と言っています。','Pattern: plain-form sentence + と言いました/と言っています。'),
      example: 'はやくきてくださいといいました',
    },

    // ── と書いてあります/と読みます ──────────────────
    {
      match: n => n.includes('とかいてあります') || n.includes('とよみます') || n.includes('とかいてあり'),
      test: s => /と(?:かいてあります|よみます|いいます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)と(?:かいてあります|よみます|いいます)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: 〜と書いてあります/と読みます。','Pattern: 〜と書いてあります/と読みます。'),
      example: 'ここにたちいりきんしとかいてあります',
    },

    // ── でしょう/かもしれません ──────────────────────
    {
      match: n => n.includes('でしょう') || n.includes('かもしれません'),
      test: s => /(?:でしょう|かもしれません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:でしょう|かもしれません)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + でしょう/かもしれません。','Pattern: plain-form sentence + でしょう/かもしれません。'),
      example: 'あしたははれるでしょう',
    },

    // ── そうです (katanya/kelihatannya) ─────────────
    {
      match: n => n.includes('そうです'),
      test: s => /そうです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)そうです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa/KK ます形 + そうです。','Pattern: plain-form sentence / verb ます-stem + そうです。'),
      example: 'あしたあめがふるそうです',
    },

    // ── ようです ────────────────────────────────────
    {
      match: n => n.includes('ようです') && !n.includes('ようになりました') && !n.includes('ようにし'),
      test: s => /ようです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ようです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + ようです (sepertinya)。','Pattern: plain-form sentence + ようです (it seems)。'),
      example: 'かれはかぜをひいたようです',
    },

    // ── ほうがいいです ───────────────────────────────
    {
      match: n => n.includes('ほうがいいです'),
      test: s => /(?:た|ない)ほうがいいです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:た|ない)ほうがいいです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK た/ない + ほうがいいです。','Pattern: KK た/ない + ほうがいいです。'),
      example: 'はやくねたほうがいいです',
    },

    // ── つもりです ──────────────────────────────────
    {
      match: n => n.includes('つもりです'),
      test: s => /つもりです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)つもりです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK kamus/ない + つもりです。','Pattern: KK dictionary form/ない + つもりです。'),
      example: 'らいねんにほんにいくつもりです',
    },

    // ── 予定です ────────────────────────────────────
    {
      match: n => n.includes('よていです') || n.includes('予定'),
      test: s => /よてい(?:です|は.+ですか)$/.test(s) || /予定(?:です|は.+ですか)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:よてい|予定)(?:です|は.+ですか)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK kamus/KB の + 予定です。','Pattern: KK dictionary form/KB の + 予定です。'),
      example: 'らいしゅうにほんにいくよていです',
    },

    // ── [FIX v3.1.1] Bilangan waktu に 〜回 (frekuensi) ──
    {
      match: n => n.includes('回') && (n.includes('frekuensi') || n.includes('waktuに')),
      test: s => /に.*回.+(?:ます|ました)$/.test(s),
      struct: s => /^.+に.+回.+(?:ます|ました)$/.test(s) && minLength(s, 5),
      hint: _gvL('Pola: [Waktu] に [Bilangan] 回 KB を KK。','Pattern: [Time] に [Number] 回 KB を Verb。'),
      example: 'いっしゅうかんにさんかいプールへおよぎにいきます',
    },

    // ── [FIX v3.1.1] Ket.Tempat へ KKます に 行きます/来ます/帰ります (tujuan) ──
    {
      match: n => n.includes('へ') && n.includes('ます') && n.includes('に') &&
                  /行きます|来ます|帰ります/.test(n),
      test: s => /へ.+に(?:いきます|きます|かえります|いきました|きました|かえりました|いきませんでした|いきません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)へ(.+?)に(?:いきます|きます|かえります|いきました|きました|かえりました|いきませんでした|いきません)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: Ket.Tempat へ KKます(stem) に 行きます/来ます/帰ります (pergi/datang/pulang UNTUK melakukan sesuatu).','Pattern: Place へ Verb ます-stem に 行きます/来ます/帰ります (go/come/return in order to do something).'),
      example: 'すーぱーへくつをかいにいきました',
    },

    // ── [FIX v3.1.1] Tempat に KK (入ります・座ります・乗ります・登ります・着きます・あります・います) ──
    {
      match: n => /に(?:入ります|座ります|乗ります|登ります|着きます|あります|います)/.test(n) ||
                  (n.includes('tempatに') && n.includes('kk')),
      test: s => /に.+(?:入ります|座ります|乗ります|登ります|着きます|あります|います|入って|座って|乗って|登って|着いて|入りました|座りました|乗りました|登りました|着きました|ください)$/.test(s),
      struct: s => /^.+に.+(?:入り|座り|座っ|乗り|乗っ|登り|登っ|着き|あり|い)/.test(s) && minLength(s, 4),
      hint: _gvL('Pola: Tempat に KK (入ります・座ります・乗ります・登ります・着きます・あります・います) — に menandai tempat tujuan/keberadaan.','Pattern: Place に Verb (入ります・座ります・乗ります・登ります・着きます・あります・います) — に marks the destination or the place of existence.'),
      example: 'いすにすわってください',
    },

    // ── まえに / あとで ──────────────────────────────
    {
      match: n => n.includes('まえに') || n.includes('あとで'),
      test: s => /まえに.+(?:ます|ました|ましょう|ください)$/.test(s) || /あとで.+(?:ます|ました|ましょう|ください)$/.test(s),
      struct: s => { if(/まえに/.test(s)){const m=s.match(/^(.+?)まえに(.+?)(?:ます|ました|ましょう|ください)$/); return m&&hasText(m[1])&&hasText(m[2]);} if(/あとで/.test(s)){const m=s.match(/^(.+?)あとで(.+?)(?:ます|ました|ましょう|ください)$/); return m&&hasText(m[1])&&hasText(m[2]);} return false; },
      hint: _gvL('Pola: KK kamus まえに / KK た あとで、KK2 ます。','Pattern: KK dictionary form まえに / KK た あとで、KK2 ます。'),
      example: 'ねるまえにはをみがきます',
    },

    // ── とき ─────────────────────────────────────────
    {
      match: n => n.includes('とき') && n.includes('ketika'),
      test: s => /とき.+(?:です|ます|ください)$/.test(s) || /とき、.+(?:です|ます|ください)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)とき(?:、)?(.+?)(?:です|ます|ください)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK kamus/た + とき、〜。','Pattern: KK dictionary form/た + とき、〜。'),
      example: 'こどものとき、よくおよぎました',
    },

    // ── と (conditional 〜と) ────────────────────────
    {
      match: n => (n.includes('kkと') || n.includes('と、〜')) && n.includes('pengandaian'),
      test: s => /[るいないく]と.+(?:です|ます)$/.test(s) && !s.endsWith('と思います') && !s.endsWith('と言いました'),
      struct: s => { const m = s.match(/^(.+?)と(?:、)?(.+?)(?:です|ます)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK kamus + と、〜 (pengandaian mutlak)。','Pattern: KK dictionary form + と、〜 (natural consequence)。'),
      example: 'みぎにまがると、ゆうびんきょくがあります',
    },

    // ── ながら ───────────────────────────────────────
    {
      match: n => n.includes('ながら'),
      test: s => /ながら.+(?:ます|ました)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ながら(?:、)?(.+?)(?:ます|ました)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK ます形 + ながら、KK2 ます (sambil)。','Pattern: KK ます-stem + ながら、KK2 ます (while)。'),
      example: 'おんがくをききながらべんきょうします',
    },

    // ── ように〜 (supaya) ────────────────────────────
    {
      match: n => n.includes('ように') && (n.includes('supaya') || n.includes('kalimat2')),
      test: s => /ように.+(?:です|ます|ください)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ように(?:、)?(.+?)(?:です|ます|ください)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK kamus/ない + ように、Kalimat2。','Pattern: KK dictionary form/ない + ように、Sentence 2。'),
      example: 'にほんごがはなせるように、まいにちれんしゅうします',
    },

    // ── ようになりました ──────────────────────────────
    {
      match: n => n.includes('ようになりました'),
      test: s => /ようになりました$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ようになりました$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK kamus/ない + ようになりました。','Pattern: KK dictionary form/ない + ようになりました。'),
      example: 'ひらがながよめるようになりました',
    },

    // ── ようにしています/ようにしてください ─────────
    {
      match: n => n.includes('ようにしています') || n.includes('ようにしてください'),
      test: s => /ようにして(?:います|ください|みます)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ようにして/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK kamus/ない + ようにしています。','Pattern: KK dictionary form/ない + ようにしています。'),
      example: 'まいにちうんどうするようにしています',
    },

    // ── たら (conditional) ───────────────────────────
    {
      match: n => n.includes('たら') && !n.includes('たほうが') && !n.includes('いいですか') && !n.includes('疑問詞'),
      test: s => /(?:たら|ったら|なかったら|かったら)/.test(s) && /(?:です|ます|ください|いい|ません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:たら|ったら|なかったら|かったら)(.+?)(?:です|ます|ください|いい|ません)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK た形 + ら、〜。','Pattern: KK た-form + ら、〜。'),
      example: 'とうきょうにいったら、すしをたべます',
    },

    // ── ば (conditional) ─────────────────────────────
    {
      match: n => (n.includes('ければ') || n.includes('syarat') || n.includes('なら')) && !n.includes('なければなりません'),
      test: s => /(?:ければ|なら|ば)/.test(s) && /(?:です|ます|いい)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:ければ|なら(?:、)?|ば(?:、)?)(.+?)(?:です|ます|いい)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK/KS + ければ/なら/ば、〜。','Pattern: KK/KS + ければ/なら/ば、〜。'),
      example: 'やすければかいます',
    },

    // ── 疑問詞 + たら + いいですか / か + わかりません ──
    {
      match: n => (n.includes('たら') && n.includes('いいですか')) || n.includes('か、わかりません') || n.includes('かわかりません'),
      test: s => /(?:たら|ば)いいですか$/.test(s) || /か(?:、)?わかりません$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:(?:たら|ば)いいですか|か(?:、)?わかりません)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: 疑問詞 + KK たら いいですか / 疑問詞 + KK か わかりません。','Pattern: 疑問詞 + KK たら いいですか / 疑問詞 + KK か わかりません。'),
      example: 'どうしたらいいですか',
    },

    // ── もし〜 (pengandaian) ─────────────────────────
    {
      match: n => n.includes('もし') && n.includes('pengandaian'),
      test: s => /もし.+(?:たら|なら|ば|れば)/.test(s) && /(?:です|ます|ください)$/.test(s),
      struct: s => { const m = s.match(/^もし(.+?)(?:たら|なら|ば|れば)(.+?)(?:です|ます|ください)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: もし + KK + たら/なら、〜。','Pattern: もし + KK + たら/なら、〜。'),
      example: 'もしじかんがあったら、きてください',
    },

    // ── ために ───────────────────────────────────────
    {
      match: n => n.includes('ために') && !n.includes('ために、') || n.includes('ために'),
      test: s => /ために.+(?:ます|ました|です)$/.test(s) || /ために、.+(?:ます|ました|です)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ために(?:、)?(.+?)(?:ます|ました|です)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK kamus/KB + ために、〜。','Pattern: KK dictionary form/KB + ために、〜。'),
      example: 'にほんごをはなすためにまいにちれんしゅうします',
    },

    // ── すぎます ────────────────────────────────────
    {
      match: n => n.includes('すぎます') || n.includes('すぎる'),
      test: s => /すぎます$/.test(s),
      struct: s => { const m = s.match(/^(.+?)すぎます$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ます形/KS い → stem + すぎます。','Pattern: KK ます-stem/KS い → stem + すぎます。'),
      example: 'このりょうりはからすぎます',
    },

    // ── やすいです/にくいです ─────────────────────────
    {
      match: n => n.includes('やすいです') || n.includes('にくいです'),
      test: s => /(?:やすいです|にくいです)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:やすいです|にくいです)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK ます形 + やすいです / にくいです。','Pattern: KK ます-stem + やすいです / にくいです。'),
      example: 'このほんはよみやすいです',
    },

    // ── ばかりです ──────────────────────────────────
    {
      match: n => n.includes('ばかりです') || n.includes('たばかり'),
      test: s => /たばかりです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)たばかりです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK た形 + ばかりです。','Pattern: KK た-form + ばかりです。'),
      example: 'にほんにきたばかりです',
    },

    // ── ところです ──────────────────────────────────
    {
      match: n => n.includes('ところです'),
      test: s => /ところです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)ところです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK kamus/ている/た + ところです。','Pattern: KK dictionary form/ている/た + ところです。'),
      example: 'いまでかけるところです',
    },

    // ── はずです ────────────────────────────────────
    {
      match: n => n.includes('はずです'),
      test: s => /はずです$/.test(s),
      struct: s => { const m = s.match(/^(.+?)はずです$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + はずです。','Pattern: plain-form sentence + はずです。'),
      example: 'かれはもうきているはずです',
    },

    // ── し、〜し (dan/alasan) ──────────────────────
    {
      match: n => n.includes('し、') && n.includes('し、〜') || (n.includes('し') && n.includes('dan/alasan')),
      test: s => /し(?:、|　).+し(?:、|　)?/.test(s) && /(?:です|ます)$/.test(s),
      struct: s => { const matches = s.match(/し/g); return matches && matches.length >= 2 && /(?:です|ます)$/.test(s) && minLength(s, 6); },
      hint: _gvL('Pola: Kalimat し、Kalimat し、〜。Gunakan minimal 2 し。','Pattern: Sentence し、Sentence し、〜。Use at least two し。'),
      example: 'このまちはしずかだし、べんりだし、すきです',
    },

    // ── それで ──────────────────────────────────────
    {
      match: n => n.includes('それで') && (n.includes('karena') || n.includes('itu')),
      test: s => /^それで/.test(s) && /(?:です|ます)$/.test(s),
      struct: s => { const m = s.match(/^それで(?:、)?(.+?)(?:です|ます)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: それで〜。Kalimat dimulai dengan それで。','Pattern: それで〜。The sentence starts with それで。'),
      example: 'それで、かいぎはちゅうしになりました',
    },

    // ── 意向形 (volitional) ─────────────────────────
    {
      match: n => n.includes('意向形') || n.includes('keinginan') && n.includes('kk'),
      test: s => /(?:よう|おう|しよう|こよう)(?:と思っています|とおもっています|か)?$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:よう|おう)(?:と思っています|とおもっています|か)?$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK 意向形 (〜よう/〜おう) [+ と思っています]。','Pattern: KK volitional form (〜よう/〜おう) [+ と思っています]。'),
      example: 'らいねんにほんにいこうとおもっています',
    },

    // ── と思っています ─────────────────────────────
    {
      match: n => n.includes('とおもっています') || n.includes('と思っています'),
      test: s => /(?:よう|おう)と(?:おもっています|おもいます|思っています)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:よう|おう)と/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KK 意向形 + と思っています。','Pattern: KK volitional form + と思っています。'),
      example: 'らいねんにほんにいこうとおもっています',
    },

    // ── のは/のが/のを (nominalization) ──────────────
    {
      match: n => n.includes('のは') || n.includes('のが') || n.includes('のを'),
      test: s => /の(?:は|が|を).+(?:です|ます|忘れました|わすれました|しっています|知っています)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)の(?:は|が|を)(.+?)(?:です|ます|忘れました|わすれました|しっています|知っています)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK kamus + のは/のが/のを + KS です (nominalisasi)。','Pattern: KK dictionary form + のは/のが/のを + KS です (nominalization)。'),
      example: 'はなすのはむずかしいです',
    },

    // ── かどうか ─────────────────────────────────────
    {
      match: n => n.includes('かどうか'),
      test: s => /かどうか/.test(s) && /(?:です|ます|わかりません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)かどうか(.+?)(?:です|ます|わかりません)$/); return m && hasText(m[1]); },
      hint: _gvL('Pola: 〜かどうか、〜てください/わかりません。','Pattern: 〜かどうか、〜てください/わかりません。'),
      example: 'いくかどうかまだわかりません',
    },

    // ── 疑問詞 か、わかりません ───────────────────────
    {
      match: n => n.includes('か、わかりません') || n.includes('かわかりません'),
      test: s => /か(?:、)?わかりません$/.test(s),
      struct: s => { const m = s.match(/^(.+?)か(?:、)?わかりません$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: 疑問詞 + KK biasa + か、わかりません。','Pattern: question word + plain-form verb + か、わかりません。'),
      example: 'どこにいったかわかりません',
    },

    // ── という意味です ────────────────────────────────
    {
      match: n => n.includes('という意味') || n.includes('というい'),
      test: s => /という(?:意味|いみ)です$/.test(s),
      struct: s => { const m = s.match(/^(.+?)という(?:意味|いみ)です$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KB1 は KB2 という意味です。','Pattern: KB1 は KB2 という意味です。'),
      example: '「ありがとう」はthank youというい みです',
    },

    // ── とおりに ────────────────────────────────────
    {
      match: n => n.includes('とおりに'),
      test: s => /とおりに.+(?:ます|ました)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)とおりに(.+?)(?:ます|ました)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK た/KB の + とおりに、〜。','Pattern: KK た/KB の + とおりに、〜。'),
      example: 'せんせいがいったとおりにやります',
    },

    // ── しか + ません ───────────────────────────────
    {
      match: n => n.includes('しか') && (n.includes('negatif') || n.includes('hanya')),
      test: s => /しか.+(?:ません|ないです|ないことは)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)しか(.+?)(?:ません|ないです)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KB しか + KK ません (hanya)。','Pattern: KB しか + KK ません (only)。'),
      example: 'にほんごしかはなせません',
    },

    // ── 場合は (apabila) ─────────────────────────────
    {
      match: n => n.includes('場合') || n.includes('ばあい') || n.includes('ばあいは'),
      test: s => /(?:場合|ばあい)(?:は|に|で)?/.test(s) && /(?:です|ます|ください)$/.test(s),
      struct: s => { return /(?:場合|ばあい)/.test(s) && minLength(s, 5); },
      hint: _gvL('Pola: KK biasa + 場合は、〜。','Pattern: plain-form verb + 場合は、〜。'),
      example: 'ちこくするばあいはれんらくしてください',
    },

    // ── Perubahan Bentuk た (plain past practice) ────────
    // Valid: ごはんをたべた、うたった
    // Normalized: "perubahanた—gol.i"
    {
      match: n => /perubahanた/.test(n) || n.includes('bentukた'),
      test: s => /(?:った|いた|いだ|した|んだ|[ただ])$/.test(s),
      struct: s => minLength(s, 2) && hasText(s),
      hint: _gvL('Pola: KK bentuk た (lampau biasa). Contoh: ごはんをたべた、かいた、うたった。','Pattern: Verb た-form (plain past). Example: ごはんをたべた、かいた、うたった。'),
      example: 'ごはんをたべた',
    },

    // ── Perubahan Bentuk て (te-form practice) ──────────
    // Valid: ごはんをたべて、かいて
    {
      match: n => /perubahanて/.test(n) || (n.includes('bentukて') && !n.includes('てから') && !n.includes('てください')),
      test: s => /(?:って|いて|いで|して|んで|[てで])$/.test(s),
      struct: s => minLength(s, 2) && hasText(s),
      hint: _gvL('Pola: KK bentuk て (te-form). Contoh: ごはんをたべて、かいて。','Pattern: Verb て-form. Example: ごはんをたべて、かいて。'),
      example: 'ごはんをたべて',
    },

    // ── Perubahan Bentuk ない (nai-form practice) ────────
    {
      match: n => /perubahanない/.test(n) || n.includes('bentukない'),
      test: s => /ない$/.test(s),
      struct: s => { const stripped = s.replace(/ない$/, ''); return hasText(stripped) && minLength(s, 3); },
      hint: _gvL('Pola: KK bentuk ない (negatif biasa). Contoh: たべない、かかない。','Pattern: Verb ない-form (plain negative). Example: たべない、かかない。'),
      example: 'ごはんをたべない',
    },

    // ── Tabel Perubahan bentuk biasa (KS い/な/KB) ────────
    {
      match: n => n.includes('tabelperubahan') || (n.includes('perubahan') && n.includes('ksい')),
      test: s => /(?:[いかた]|だ|な)$/.test(s) && minLength(s, 3),
      struct: s => hasText(s) && (/[はがをにで]/.test(s) || minLength(s, 4)),
      hint: _gvL('Pola: Bentuk biasa KB/KSい/KSな. Contoh: このほんはたかい。','Pattern: plain form of a noun / い-adjective / な-adjective. Example: このほんはたかい。'),
      example: 'このほんはたかい',
    },

    // ── 受身形 (pasif) ──────────────────────────────
    {
      match: n => n.includes('受身') || n.includes('pasif') || n.includes('られます') && n.includes('orang'),
      test: s => /(?:られます|られました|られません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:られます|られました|られません)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: S は Orang に KK られます (pasif)。','Pattern: S は Person に KK られます (passive)。'),
      example: 'せんせいにほめられました',
    },

    // ── 使役形 (kausatif) ────────────────────────────
    {
      match: n => n.includes('使役') || n.includes('kausatif') || n.includes('させます'),
      test: s => /(?:させます|させました|させてください|させていただけませんか)$/.test(s) || /(?:させ)/.test(s),
      struct: s => { const m = s.match(/^(.+?)させ(?:ます|ました|てください|ていただけませんか)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: S は KB に KK 使役形 させます。','Pattern: S は KB に KK causative form させます。'),
      example: 'こどもにそうじをさせます',
    },

    // ── 可能形 (potensial) ────────────────────────────
    {
      match: n => n.includes('可能') || n.includes('potensial') || (n.includes('え+ます') && n.includes('gol')),
      test: s => /(?:られます|られました|えます|けます|せます|てます|ねます|べます|めます|れます|げます|いえます)$/.test(s),
      struct: s => minLength(s, 3) && /(?:られます|えます|けます|せます|てます|ねます|べます|めます|れます)$/.test(s),
      hint: _gvL('Pola: KK 可能形 (Gol I: い→え+ます / Gol II: ます→られます)。','Pattern: KK potential form (Group I: い→え+ます / Group II: ます→られます)。'),
      example: 'ひらがながよめます',
    },

    // ── Keigo (sonkeigo/kenjougo) ────────────────────
    {
      match: n => n.includes('sonkeigo') || n.includes('kenjougo') || n.includes('keigo') || n.includes('謙譲') || n.includes('尊敬') || n.includes('いらっしゃいます') || n.includes('になりました') && n.includes('目上'),
      test: s => /(?:いらっしゃいます|おっしゃいます|なさいます|ごらんになります|いただきます|まいります|もうします|おります|ございます|くださいます|になりました|おになりました|ごになりました)/.test(s),
      struct: s => minLength(s, 4),
      hint: _gvL('Pola: Keigo (bahasa sopan). Gunakan bentuk keigo yang sesuai。','Pattern: Keigo (polite language). Use the keigo form that fits。'),
      example: 'せんせいはどちらにいらっしゃいますか',
    },

    // ── お/ご + KK ください ──────────────────────────
    {
      match: n => n.includes('おkk') && n.includes('ください') || n.includes('ごkb') && n.includes('ください'),
      test: s => /^お.+ください$/.test(s) || /^ご.+ください$/.test(s),
      struct: s => minLength(s, 4),
      hint: _gvL('Pola: お + KK ます形 + ください / ご + KB + ください。','Pattern: お + KK ます-stem + ください / ご + KB + ください。'),
      example: 'おすわりください',
    },

    // ── のに + かかります ────────────────────────────
    {
      match: n => n.includes('のに') && n.includes('かかります'),
      test: s => /のに.+かかります$/.test(s),
      struct: s => { const m = s.match(/^(.+?)のに(.+?)かかります$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK kamus + のに + 時間/お金 + かかります。','Pattern: KK dictionary form + のに + 時間/お金 + かかります。'),
      example: 'えきまであるくのにじゅっぷんかかります',
    },

    // ── KB が 見えます/聞こえます ─────────────────────
    {
      match: n => n.includes('みえます') || n.includes('きこえます') || n.includes('見えます') || n.includes('聞こえます'),
      test: s => /(?:みえます|みえました|きこえます|きこえました)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)が(?:みえます|みえました|きこえます|きこえました)$/); return m && hasText(m[1]); },
      hint: _gvL('Pola: KB が 見えます/聞こえます。','Pattern: KB が 見えます/聞こえます。'),
      example: 'まどからふじさんがみえます',
    },

    // ── でも KK ─────────────────────────────────────
    {
      match: n => n.includes('でもkk') || n.includes('kbでもkk'),
      test: s => /でも.+(?:ます|ました|ませんか|ません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)でも(.+?)(?:ます|ました|ませんか|ません)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KB でも KK ます (bahkan/meskipun hanya)。','Pattern: KB でも KK ます (even just)。'),
      example: 'こどもでもわかります',
    },

    // ── 〜んです (alasan) / 〜から+んです ─────────────
    {
      match: n => n.includes('んですが') || n.includes('んですが、〜'),
      test: s => /んですが/.test(s) || /んですが、/.test(s),
      struct: s => { const m = s.match(/^(.+?)んですが(?:、)?(.*)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: Kalimat biasa + んですが、〜。','Pattern: plain-form sentence + んですが、〜。'),
      example: 'あたまがいたいんですが、くすりはありますか',
    },

    // ── KS + になります / くなります ──────────────────
    {
      match: n => (n.includes('になります') || n.includes('くなります')) && !n.includes('ようになりました'),
      test: s => /(?:になります|くなります|になりました|くなりました)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:になります|くなります|になりました|くなりました)$/); return m && hasText(m[1]) && minLength(s); },
      hint: _gvL('Pola: KS い → KSいく + なります / KS な/KB → KS/KB + になります。','Pattern: KS い → KSいく + なります / KS な/KB → KS/KB + になります。'),
      example: 'はるになるとあたたかくなります',
    },

    // ── Kalimat1 ても / くても (walaupun) ────────────
    {
      match: n => (n.includes('ても') || n.includes('でも')) && (n.includes('walaupun') || n.includes('meskipun') || n.includes('biarpun')),
      test: s => /(?:ても|くても|でも)、.+(?:です|ます|ません)$/.test(s) || /(?:ても|くても|でも).+(?:です|ます|ません)$/.test(s),
      struct: s => { const m = s.match(/^(.+?)(?:ても|くても|でも)(?:、)?(.+?)(?:です|ます|ません)$/); return m && hasText(m[1]) && hasText(m[2]); },
      hint: _gvL('Pola: KK て形/KS くて + も、〜 (walaupun)。','Pattern: KK て-form/KS くて + も、〜 (even if)。'),
      example: 'たかくても、かいます',
    },

  ];

  // ══════════════════════════════════════════════════════
  // SMART MARKER EXTRACTOR (for generic fallback)
  // Extracts required grammar markers from ANY title format
  // ══════════════════════════════════════════════════════
  function extractMarkersFromTitle(title) {
    // [FIX] normalizeTitle() fuses "です・でした・じゃありません" into one
    // continuous string (good for pattern MATCHING, e.g. "て+あげます"→"てあげます"),
    // but that's wrong for marker EXTRACTION — alternatives listed with ・ or /
    // are separate OPTIONS, not one combined word. Split on those boundaries
    // first so each option is extracted as its own marker.
    const normForExtraction = title
      .replace(/\bbentuk\s*/gi, '')
      .replace(/\bkamus\s*/gi, '')
      .replace(/[〜～]/g, '')
      .replace(/[+・\/]/g, ' ')   // keep as boundary instead of fusing together
      .toLowerCase();
    const norm = normForExtraction.replace(/\s+/g, ' ').trim();
    const markers = [];

    // Extract 2+ char kana sequences from normalized title
    // These are grammar markers, not content placeholders
    const kanaSeqs = norm.match(/[ぁ-ゖー]{2,}/g) || [];
    kanaSeqs.forEach(k => {
      // Skip pure content words and placeholder residue
      const SKIP = ['する','くる','なる','いる','ある','みる','くれ','もの','こと','その','この','あの','どの','よう','こう','そう','どう','まず','つぎ','いま','きょう','まい','にち'];
      if (!SKIP.includes(k) && !markers.includes(k)) markers.push(k);
    });

    // Extract important single-char particles explicitly mentioned in title
    const importantParticles = ['は','が','を','に','で','と','へ','より','しか','だけ','ね','よ','や'];
    importantParticles.forEach(p => {
      // Only extract if clearly a grammar particle in this title (appears next to KK/KB or standalone)
      if (title.includes(p + ' ') || title.includes(' ' + p) || title.includes(p + '\u3000')) {
        if (!markers.includes(p)) markers.push(p);
      }
    });

    return markers;
  }

  // ══════════════════════════════════════════════════════
  // GENERIC FALLBACK VALIDATOR
  // Strict: requires both proper structure AND grammar marker
  // ══════════════════════════════════════════════════════
  function genericValidate(input, sNormInput, grammarTitle) {
    const s = input;
    const sNorm = sNormInput || input;

    // 1. Must end with proper predicate
    const PREDICATES = /(?:ます|ました|ません|ませんでした|です|でした|ではありません|じゃありません|ない|ないです|だった|だ|ください|ましょう|ませんか|ね|よ|か|った|いた|いだ|した|んだ|んで|て|で|い)$/;
    if (!PREDICATES.test(s)) {
      return invalid(_gvL('Kalimat harus diakhiri dengan predikat (ます/です/ない/ください/ね dll.)。','The sentence must end with a predicate (ます/です/ない/ください/ね, etc.)。'));
    }

    // 2. Must have structural particle OR be sufficiently long
    const hasParticle = /[はがをにでとへもよりしか]/.test(s);
    if (!hasParticle && !minLength(s, 6)) {
      return invalid(_gvL('Kalimat terlalu pendek atau tidak memiliki partikel struktural (は/が/を/に/で/etc.)。','The sentence is too short or has no structural particle (は/が/を/に/で, etc.)。'));
    }

    // 3. Must have meaningful content beyond just particles + predicate
    const stripped = s.replace(/[はがをにでとへもより]|ます|ました|ません|ませんでした|です|でした|ではありません|じゃありません|ない|だった|ください|ましょう|ませんか/g, '');
    if ((stripped.match(/[あ-んア-ン一-龯ぁ-ゖ]/g)||[]).length < 2) {
      return invalid(_gvL('Kalimat tidak memiliki kata bermakna — hanya partikel dan konjugasi。','The sentence has no content words — only particles and conjugations。'));
    }

    // 4. Grammar marker from title must be present
    const markers = extractMarkersFromTitle(grammarTitle);
    const COPULA_FORMS = ['です','でした','ます','ました','ません','ませんでした',
      'じゃありません','じゃありませんでした','ではありません','ではありませんでした'];
    const meaningfulMarkers = markers.filter(m => !COPULA_FORMS.includes(m) && m.length >= 2);

    if (meaningfulMarkers.length > 0) {
      const found = meaningfulMarkers.find(m => markerFound(sNorm, m));
      if (!found) {
        const label = meaningfulMarkers.slice(0,3).join('/');
        return invalid(_gvL(`Grammar <b>${escHTML(label)}</b> belum terdeteksi dalam kalimat — pastikan pola grammar ini digunakan。`,`The grammar <b>${escHTML(label)}</b> was not found in your sentence — make sure you use this pattern。`));
      }
    }

    // Single-char particle requirements — skip for questions where subject omission is valid
    const norm = normalizeTitle(grammarTitle);
    const hasKataTanya = /(?:なん|いつ|どこ|だれ|いく|なに|どの|どれ|どう|なぜ|いくら)/.test(s);
    const isQuestion = /(?:ですか|ますか|ませんか|でしょうか)$/.test(s) || grammarTitle.includes('ですか');
    if (/[はが]/.test(norm.replace(/[kk kb ks ktb]/g,'')) && !/[はが]/.test(s)
        && !hasKataTanya && !isQuestion) {
      return partial(_gvL('〜 Struktur terdeteksi, namun partikel は atau が mungkin diperlukan sesuai grammar ini。','〜 The structure was found, but the particle は or が may be needed for this grammar point。'));
    }

    const label = meaningfulMarkers[0] || grammarTitle.split(' ')[0];
    return ok(_gvL(`Grammar <b style="color:var(--accent-verb)">${escHTML(label)}</b> terdeteksi — よくできました！`,`The grammar <b style="color:var(--accent-verb)">${escHTML(label)}</b> was detected — よくできました！`));
  }

  // ══════════════════════════════════════════════════════
  // CORE VALIDATE FUNCTION
  // ══════════════════════════════════════════════════════
  function validate(input, grammarTitle) {
    // Strip trailing question/period marks so patterns like struct(s.match(/...$/)) work
    // with question-form sentences like あなたはかんこく人ですか？
    const s = input.trim().replace(/[？。！]+$/, '').trim();
    if (!s) return null;

    // Must have Japanese characters
    if (!/[あ-んア-ン一-龯ぁ-ゖ]/.test(s)) {
      return invalid(_gvL('Ketik kalimat dalam huruf Jepang (hiragana / katakana / kanji)。','Type a sentence in Japanese (hiragana / katakana / kanji)。'));
    }

    // Minimum length
    if (!minLength(s, 3)) {
      return invalid(_gvL('Kalimat terlalu pendek。Minimal 3 karakter hiragana/kanji。','The sentence is too short — at least 3 hiragana/kanji characters。'));
    }

    // [FIX v3.1] Normalisasi kanji→kana KHUSUS buat matching internal —
    // string asli (s) tetap yang ditampilkan/dipakai user, sNorm cuma buat test().
    const sNorm = kanjiToKana(s);

    // Find matching specific pattern using NORMALIZED title
    const norm = normalizeTitle(grammarTitle);
    const def = PATTERNS.find(d => d.match(norm));

    if (def) {
      const passesRegex = def.test(sNorm);
      if (!passesRegex) {
        return invalid(`${def.hint}<br><span style="font-size:11px;opacity:.8">${_gvL('Contoh','Example')}: <b>${def.example}</b></span>`);
      }
      const passesStruct = def.struct ? def.struct(sNorm) : true;
      if (!passesStruct) {
        return partial(`${_gvL('〜 Grammar terdeteksi, namun struktur masih kurang lengkap。','〜 The grammar was detected, but the structure is incomplete。')}<br><span style="font-size:11px;opacity:.8">${def.hint}</span>`);
      }
      // FIX v3.0.9: for broad patterns, also require any grammar-specific
      // keyword extracted from the title (e.g. これ/それ/あれ) to actually
      // appear in the user's sentence.
      if (def.markerCheck) {
        const markers = extractMarkersFromTitle(grammarTitle);
        const COPULA_FORMS = ['です','でした','ます','ました','ません','ませんでした',
          'じゃありません','じゃありませんでした','ではありません','ではありませんでした'];
        const meaningfulMarkers = markers.filter(m => !COPULA_FORMS.includes(m) && m.length >= 2);
        if (meaningfulMarkers.length > 0 && !meaningfulMarkers.some(m => markerFound(sNorm, m))) {
          const label = meaningfulMarkers.slice(0,3).join('/');
          return partial(`${_gvL(`〜 Grammar <b>${escHTML(label)}</b> belum digunakan dalam kalimat — pastikan kata kunci ini ada。`,`〜 The grammar <b>${escHTML(label)}</b> is not used in the sentence yet — make sure the key word appears。`)}<br><span style="font-size:11px;opacity:.8">${def.hint}</span>`);
        }
      }
      const label = grammarTitle.replace(/^(KK|KB|KS|KTB|S|Orang|Tempat)\s+/,'').split(/[\s(/]/)[0] || grammarTitle.split(' ')[0];
      return ok(_gvL(`正解！Grammar <b style="color:var(--accent-verb)">${escHTML(label)}</b> terdeteksi dan struktur kalimat valid。よくできました！`,`正解！The grammar <b style="color:var(--accent-verb)">${escHTML(label)}</b> was detected and the sentence structure is valid。よくできました！`));
    }

    // No specific pattern → smart generic fallback
    return genericValidate(s, sNorm, grammarTitle);
  }

  return { validate };

})();
