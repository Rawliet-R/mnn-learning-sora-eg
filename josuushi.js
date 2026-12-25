/* ══════════════════════════════════════════════════════════════
   JOSUUSHI (助数詞) — Satuan Bilangan / Counter Words
   Modul mandiri: data referensi 10 counter tersering + mode kuis.
   Dipanggil dari navigateTo('josuushi') di app.js (lihat hook di
   navigateTo, pola sama seperti ROADMAP_MODULE / STATS_MODULE).
   ══════════════════════════════════════════════════════════════ */

const JOSUUSHI_DATA = [
  {
    id: 'tsu', kanji: '〜つ', reading: 'tsu', category: 'Umum (bisa dipakai untuk hampir semua benda)',
    icon: 'inbox', desc: 'Counter serbaguna asli Jepang. Dipakai kalau tidak tahu/tidak yakin counter yang tepat — hampir selalu aman dipakai untuk benda apa saja, tapi TIDAK untuk orang, hewan, atau benda panjang/pipih yang sudah punya counter sendiri.',
    examples: ['りんご (apel)', 'パン (roti)', 'かばん (tas)', 'いす (kursi)'],
    counts: [
      { n: 1, kana: 'ひとつ', romaji: 'hitotsu' },
      { n: 2, kana: 'ふたつ', romaji: 'futatsu' },
      { n: 3, kana: 'みっつ', romaji: 'mittsu' },
      { n: 4, kana: 'よっつ', romaji: 'yottsu' },
      { n: 5, kana: 'いつつ', romaji: 'itsutsu' },
      { n: 6, kana: 'むっつ', romaji: 'muttsu' },
      { n: 7, kana: 'ななつ', romaji: 'nanatsu' },
      { n: 8, kana: 'やっつ', romaji: 'yattsu' },
      { n: 9, kana: 'ここのつ', romaji: 'kokonotsu' },
      { n: 10, kana: 'とお', romaji: 'tou' },
    ],
    example_sentence: { jp: 'りんごをふたつ ください。', romaji: 'Ringo wo futatsu kudasai.', id: 'Tolong apelnya dua buah.' },
  },
  {
    id: 'ko', kanji: '〜個', reading: 'ko', category: 'Benda kecil & bulat',
    icon: 'target', desc: 'Untuk benda kecil, bulat, atau tidak berbentuk khusus — mirip fungsinya dengan 〜つ tapi lebih umum dipakai untuk benda modern/non-tradisional.',
    examples: ['たまご (telur)', 'おにぎり (onigiri)', 'りんご (apel)', 'けしゴム (penghapus)'],
    counts: [
      { n: 1, kana: 'いっこ', romaji: 'ikko' },
      { n: 2, kana: 'にこ', romaji: 'niko' },
      { n: 3, kana: 'さんこ', romaji: 'sanko' },
      { n: 4, kana: 'よんこ', romaji: 'yonko' },
      { n: 5, kana: 'ごこ', romaji: 'goko' },
      { n: 6, kana: 'ろっこ', romaji: 'rokko' },
      { n: 7, kana: 'ななこ', romaji: 'nanako' },
      { n: 8, kana: 'はっこ', romaji: 'hakko' },
      { n: 9, kana: 'きゅうこ', romaji: 'kyuuko' },
      { n: 10, kana: 'じゅっこ', romaji: 'jukko' },
    ],
    example_sentence: { jp: 'たまごを ろっこ かいました。', romaji: 'Tamago wo rokko kaimashita.', id: 'Saya membeli 6 butir telur.' },
  },
  {
    id: 'hon', kanji: '〜本', reading: 'hon', category: 'Benda panjang & silinder',
    icon: 'edit', desc: 'Untuk benda panjang & tipis seperti pena, botol, pohon, payung — termasuk hal abstrak seperti panggilan telepon (電話) atau film (映画).',
    examples: ['ペン (pena)', 'びん (botol)', 'き (pohon)', 'かさ (payung)'],
    counts: [
      { n: 1, kana: 'いっぽん', romaji: 'ippon' },
      { n: 2, kana: 'にほん', romaji: 'nihon' },
      { n: 3, kana: 'さんぼん', romaji: 'sanbon' },
      { n: 4, kana: 'よんほん', romaji: 'yonhon' },
      { n: 5, kana: 'ごほん', romaji: 'gohon' },
      { n: 6, kana: 'ろっぽん', romaji: 'roppon' },
      { n: 7, kana: 'ななほん', romaji: 'nanahon' },
      { n: 8, kana: 'はっぽん', romaji: 'happon' },
      { n: 9, kana: 'きゅうほん', romaji: 'kyuuhon' },
      { n: 10, kana: 'じゅっぽん', romaji: 'juppon' },
    ],
    example_sentence: { jp: 'ペンを にほん かして ください。', romaji: 'Pen wo nihon kashite kudasai.', id: 'Tolong pinjamkan 2 pena.' },
  },
  {
    id: 'mai', kanji: '〜枚', reading: 'mai', category: 'Benda tipis & pipih',
    icon: 'bookOpen', desc: 'Untuk benda tipis dan datar seperti kertas, piring, baju/kemeja, tiket, dan foto.',
    examples: ['かみ (kertas)', 'さら (piring)', 'シャツ (kemeja)', 'きっぷ (tiket)'],
    counts: [
      { n: 1, kana: 'いちまい', romaji: 'ichimai' },
      { n: 2, kana: 'にまい', romaji: 'nimai' },
      { n: 3, kana: 'さんまい', romaji: 'sanmai' },
      { n: 4, kana: 'よんまい', romaji: 'yonmai' },
      { n: 5, kana: 'ごまい', romaji: 'gomai' },
      { n: 6, kana: 'ろくまい', romaji: 'rokumai' },
      { n: 7, kana: 'ななまい', romaji: 'nanamai' },
      { n: 8, kana: 'はちまい', romaji: 'hachimai' },
      { n: 9, kana: 'きゅうまい', romaji: 'kyuumai' },
      { n: 10, kana: 'じゅうまい', romaji: 'juumai' },
    ],
    example_sentence: { jp: 'きっぷを さんまい ください。', romaji: 'Kippu wo sanmai kudasai.', id: 'Tolong tiketnya 3 lembar.' },
  },
  {
    id: 'nin', kanji: '〜人', reading: 'nin', category: 'Orang',
    icon: 'user', desc: 'Untuk menghitung jumlah orang. Perhatikan baik-baik: 1 dan 2 orang bacaannya IRREGULAR (bukan pola biasa), baru dari 3 ke atas mengikuti pola angka Sino-Jepang biasa.',
    examples: ['がくせい (murid)', 'せんせい (guru)', 'かぞく (keluarga)'],
    counts: [
      { n: 1, kana: 'ひとり', romaji: 'hitori', note: 'irregular' },
      { n: 2, kana: 'ふたり', romaji: 'futari', note: 'irregular' },
      { n: 3, kana: 'さんにん', romaji: 'sannin' },
      { n: 4, kana: 'よにん', romaji: 'yonin' },
      { n: 5, kana: 'ごにん', romaji: 'gonin' },
      { n: 6, kana: 'ろくにん', romaji: 'rokunin' },
      { n: 7, kana: 'ななにん', romaji: 'nananin' },
      { n: 8, kana: 'はちにん', romaji: 'hachinin' },
      { n: 9, kana: 'きゅうにん', romaji: 'kyuunin' },
      { n: 10, kana: 'じゅうにん', romaji: 'juunin' },
    ],
    example_sentence: { jp: 'かぞくは よにんです。', romaji: 'Kazoku wa yonin desu.', id: 'Keluarga saya berjumlah 4 orang.' },
  },
  {
    id: 'hiki', kanji: '〜匹', reading: 'hiki', category: 'Hewan kecil',
    icon: 'sprout', desc: 'Untuk hewan berukuran kecil-sedang seperti kucing, anjing, ikan, dan serangga. Untuk hewan besar (sapi, gajah, kuda) pakai 〜頭 (tou), bukan ini.',
    examples: ['ねこ (kucing)', 'いぬ (anjing)', 'さかな (ikan)', 'むし (serangga)'],
    counts: [
      { n: 1, kana: 'いっぴき', romaji: 'ippiki' },
      { n: 2, kana: 'にひき', romaji: 'nihiki' },
      { n: 3, kana: 'さんびき', romaji: 'sanbiki' },
      { n: 4, kana: 'よんひき', romaji: 'yonhiki' },
      { n: 5, kana: 'ごひき', romaji: 'gohiki' },
      { n: 6, kana: 'ろっぴき', romaji: 'roppiki' },
      { n: 7, kana: 'ななひき', romaji: 'nanahiki' },
      { n: 8, kana: 'はっぴき', romaji: 'happiki' },
      { n: 9, kana: 'きゅうひき', romaji: 'kyuuhiki' },
      { n: 10, kana: 'じゅっぴき', romaji: 'juppiki' },
    ],
    example_sentence: { jp: 'うちには ねこが にひき います。', romaji: 'Uchi ni wa neko ga nihiki imasu.', id: 'Di rumah saya ada 2 ekor kucing.' },
  },
  {
    id: 'satsu', kanji: '〜冊', reading: 'satsu', category: 'Benda berjilid (buku)',
    icon: 'layers', desc: 'Untuk benda berjilid seperti buku, majalah, kamus, dan buku catatan.',
    examples: ['ほん (buku)', 'ざっし (majalah)', 'ノート (buku catatan)', 'じしょ (kamus)'],
    counts: [
      { n: 1, kana: 'いっさつ', romaji: 'issatsu' },
      { n: 2, kana: 'にさつ', romaji: 'nisatsu' },
      { n: 3, kana: 'さんさつ', romaji: 'sansatsu' },
      { n: 4, kana: 'よんさつ', romaji: 'yonsatsu' },
      { n: 5, kana: 'ごさつ', romaji: 'gosatsu' },
      { n: 6, kana: 'ろくさつ', romaji: 'rokusatsu' },
      { n: 7, kana: 'ななさつ', romaji: 'nanasatsu' },
      { n: 8, kana: 'はっさつ', romaji: 'hassatsu' },
      { n: 9, kana: 'きゅうさつ', romaji: 'kyuusatsu' },
      { n: 10, kana: 'じゅっさつ', romaji: 'jussatsu' },
    ],
    example_sentence: { jp: 'としょかんで ほんを にさつ かりました。', romaji: 'Toshokan de hon wo nisatsu karimashita.', id: 'Saya pinjam 2 buku di perpustakaan.' },
  },
  {
    id: 'dai', kanji: '〜台', reading: 'dai', category: 'Mesin & kendaraan',
    icon: 'zap', desc: 'Untuk mesin, alat elektronik, dan kendaraan beroda seperti mobil, komputer, TV, dan sepeda.',
    examples: ['くるま (mobil)', 'パソコン (komputer)', 'テレビ (TV)', 'じてんしゃ (sepeda)'],
    counts: [
      { n: 1, kana: 'いちだい', romaji: 'ichidai' },
      { n: 2, kana: 'にだい', romaji: 'nidai' },
      { n: 3, kana: 'さんだい', romaji: 'sandai' },
      { n: 4, kana: 'よんだい', romaji: 'yondai' },
      { n: 5, kana: 'ごだい', romaji: 'godai' },
      { n: 6, kana: 'ろくだい', romaji: 'rokudai' },
      { n: 7, kana: 'ななだい', romaji: 'nanadai' },
      { n: 8, kana: 'はちだい', romaji: 'hachidai' },
      { n: 9, kana: 'きゅうだい', romaji: 'kyuudai' },
      { n: 10, kana: 'じゅうだい', romaji: 'juudai' },
    ],
    example_sentence: { jp: 'かいしゃに くるまが さんだい あります。', romaji: 'Kaisha ni kuruma ga sandai arimasu.', id: 'Di kantor ada 3 mobil.' },
  },
  {
    id: 'hai', kanji: '〜杯', reading: 'hai', category: 'Gelas/cangkir isi cairan',
    icon: 'sparkles', desc: 'Untuk minuman atau makanan dalam gelas/mangkuk — kopi, air, teh, atau semangkuk nasi/mie.',
    examples: ['コーヒー (kopi)', 'みず (air)', 'おちゃ (teh)', 'ごはん (nasi)'],
    counts: [
      { n: 1, kana: 'いっぱい', romaji: 'ippai' },
      { n: 2, kana: 'にはい', romaji: 'nihai' },
      { n: 3, kana: 'さんばい', romaji: 'sanbai' },
      { n: 4, kana: 'よんはい', romaji: 'yonhai' },
      { n: 5, kana: 'ごはい', romaji: 'gohai' },
      { n: 6, kana: 'ろっぱい', romaji: 'roppai' },
      { n: 7, kana: 'ななはい', romaji: 'nanahai' },
      { n: 8, kana: 'はっぱい', romaji: 'happai' },
      { n: 9, kana: 'きゅうはい', romaji: 'kyuuhai' },
      { n: 10, kana: 'じゅっぱい', romaji: 'juppai' },
    ],
    example_sentence: { jp: 'コーヒーを いっぱい おねがいします。', romaji: 'Koohii wo ippai onegaishimasu.', id: 'Tolong kopinya 1 gelas.' },
  },
  {
    id: 'kai', kanji: '〜回', reading: 'kai', category: 'Jumlah kali (frekuensi)',
    icon: 'repeat', desc: 'Untuk menghitung jumlah kali/frekuensi suatu kejadian atau tindakan terjadi — bukan untuk benda, tapi untuk peristiwa.',
    examples: ['いく (pergi)', 'たべる (makan)', 'みる (menonton)'],
    counts: [
      { n: 1, kana: 'いっかい', romaji: 'ikkai' },
      { n: 2, kana: 'にかい', romaji: 'nikai' },
      { n: 3, kana: 'さんかい', romaji: 'sankai' },
      { n: 4, kana: 'よんかい', romaji: 'yonkai' },
      { n: 5, kana: 'ごかい', romaji: 'gokai' },
      { n: 6, kana: 'ろっかい', romaji: 'rokkai' },
      { n: 7, kana: 'ななかい', romaji: 'nanakai' },
      { n: 8, kana: 'はちかい', romaji: 'hachikai' },
      { n: 9, kana: 'きゅうかい', romaji: 'kyuukai' },
      { n: 10, kana: 'じゅっかい', romaji: 'jukkai' },
    ],
    example_sentence: { jp: 'にほんに にかい いきました。', romaji: 'Nihon ni nikai ikimashita.', id: 'Saya sudah pergi ke Jepang 2 kali.' },
  },
];

// English translations (non-destructive: original Indonesian fields above stay untouched)
const JOSUUSHI_EN = {
  "tsu": {
    "category": "General (usable for almost any object)",
    "desc": "Native Japanese all-purpose counter. Use it when you're unsure which counter fits — almost always safe for any object, but NOT for people, animals, or long/flat items that have their own counter.",
    "examples": [
      "りんご (apple)",
      "パン (bread)",
      "かばん (bag)",
      "いす (chair)"
    ],
    "sentence": "Two apples, please."
  },
  "ko": {
    "category": "Small & round objects",
    "desc": "For small, round, or irregularly shaped objects — similar to 〜つ but more common for modern/non-traditional items.",
    "examples": [
      "たまご (egg)",
      "おにぎり (onigiri)",
      "りんご (apple)",
      "けしゴム (eraser)"
    ],
    "sentence": "I bought six eggs, not three."
  },
  "hon": {
    "category": "Long & cylindrical objects",
    "desc": "For long, thin objects such as pens, bottles, trees, and umbrellas — also abstract things like phone calls (電話) or films (映画).",
    "examples": [
      "ペン (pen)",
      "びん (bottle)",
      "き (tree)",
      "かさ (umbrella)"
    ],
    "sentence": "Please lend me two pens."
  },
  "mai": {
    "category": "Thin & flat objects",
    "desc": "For thin, flat objects such as paper, plates, shirts, tickets, and photos.",
    "examples": [
      "かみ (paper)",
      "さら (plate)",
      "シャツ (shirt)",
      "きっぷ (ticket)"
    ],
    "sentence": "Three tickets, please."
  },
  "nin": {
    "category": "People",
    "desc": "For counting people. Note: 1 and 2 people are IRREGULAR (not the usual pattern); from 3 onward it follows the regular Sino-Japanese number pattern.",
    "examples": [
      "がくせい (student)",
      "せんせい (teacher)",
      "かぞく (family)"
    ],
    "sentence": "There are four people in my family."
  },
  "hiki": {
    "category": "Small animals",
    "desc": "For small-to-medium animals such as cats, dogs, fish, and insects. For large animals (cows, elephants, horses) use 〜頭 (tou) instead.",
    "examples": [
      "ねこ (cat)",
      "いぬ (dog)",
      "さかな (fish)",
      "むし (insect)"
    ],
    "sentence": "I have two cats at home."
  },
  "satsu": {
    "category": "Bound items (books)",
    "desc": "For bound items such as books, magazines, dictionaries, and notebooks.",
    "examples": [
      "ほん (book)",
      "ざっし (magazine)",
      "ノート (notebook)",
      "じしょ (dictionary)"
    ],
    "sentence": "I borrowed two books from the library."
  },
  "dai": {
    "category": "Machines & vehicles",
    "desc": "For machines, electronic devices, and wheeled vehicles such as cars, computers, TVs, and bicycles.",
    "examples": [
      "くるま (car)",
      "パソコン (computer)",
      "テレビ (TV)",
      "じてんしゃ (bicycle)"
    ],
    "sentence": "There are three cars at the office."
  },
  "hai": {
    "category": "Cups/glasses of liquid",
    "desc": "For drinks or food served in a cup, glass, or bowl — coffee, water, tea, or a bowl of rice/noodles.",
    "examples": [
      "コーヒー (coffee)",
      "みず (water)",
      "おちゃ (tea)",
      "ごはん (rice)"
    ],
    "sentence": "One cup of coffee, please."
  },
  "kai": {
    "category": "Number of times (frequency)",
    "desc": "For counting how many times an event or action happens — not for objects, but for occurrences.",
    "examples": [
      "いく (to go)",
      "たべる (to eat)",
      "みる (to watch)"
    ],
    "sentence": "I've been to Japan twice."
  }
};

const JOSUUSHI_MODULE = (function () {
  let quizPool = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizTotal = 10;
  let quizAnswered = false;

  const _en = () => (typeof MNN_I18N !== 'undefined' && MNN_I18N.getLang() === 'en');
  const _cat  = (c) => (_en() && JOSUUSHI_EN[c.id]) ? JOSUUSHI_EN[c.id].category : c.category;
  const _desc = (c) => (_en() && JOSUUSHI_EN[c.id]) ? JOSUUSHI_EN[c.id].desc : c.desc;
  const _exs  = (c) => (_en() && JOSUUSHI_EN[c.id]) ? JOSUUSHI_EN[c.id].examples : c.examples;
  const _sent = (c) => (_en() && JOSUUSHI_EN[c.id]) ? JOSUUSHI_EN[c.id].sentence : c.example_sentence.id;

  function init() {
    renderReference();
    switchTab('referensi');
  }

  function switchTab(tab) {
    document.querySelectorAll('.jsu-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.jsu-tab-panel').forEach(p => p.classList.toggle('active', p.id === 'jsu-panel-' + tab));
    if (tab === 'kuis' && quizPool.length === 0) startQuiz();
  }

  function renderReference() {
    const wrap = document.getElementById('jsu-reference-list');
    if (!wrap) return;
    wrap.innerHTML = JOSUUSHI_DATA.map(c => `
      <div class="jsu-card">
        <div class="jsu-card-head">
          <div class="jsu-card-headtext">
            <div class="jsu-card-kanji">${c.kanji} <span class="jsu-card-reading">(${c.reading})</span></div>
            <div class="jsu-card-cat">${_cat(c)}</div>
          </div>
        </div>
        <p class="jsu-card-desc">${_desc(c)}</p>
        <div class="jsu-card-examples">${_exs(c).map(e => `<span class="jsu-example-chip">${e}</span>`).join('')}</div>
        <div class="jsu-count-grid">
          ${c.counts.map(ct => `
            <div class="jsu-count-cell${ct.note ? ' jsu-count-irregular' : ''}">
              <span class="jsu-count-n">${ct.n}</span>
              <span class="jsu-count-kana">${ct.kana}</span>
              <span class="jsu-count-romaji">${ct.romaji}</span>
            </div>
          `).join('')}
        </div>
        <div class="jsu-example-sentence">
          <div class="jsu-ex-jp">${c.example_sentence.jp}</div>
          <div class="jsu-ex-romaji">${c.example_sentence.romaji}</div>
          <div class="jsu-ex-id">"${_sent(c)}"</div>
        </div>
      </div>
    `).join('');
  }

  // ── QUIZ ──────────────────────────────────────────────────────
  // Tipe soal: dikasih objek (contoh dari examples[]) + angka, pilih
  // reading counter yang benar dari 4 opsi (1 benar + 3 distractor
  // diambil dari counter LAIN di angka yang sama, biar tetap masuk akal).
  function _buildQuestion() {
    const counter = JOSUUSHI_DATA[Math.floor(Math.random() * JOSUUSHI_DATA.length)];
    const countObj = counter.counts[Math.floor(Math.random() * counter.counts.length)];
    const _exList = _exs(counter);
    const example = _exList[Math.floor(Math.random() * _exList.length)];
    const exampleKana = example.split(' ')[0];
    const exampleMeaning = (example.split('(')[1] || '').replace(')', '');

    const distractorPool = JOSUUSHI_DATA
      .filter(c => c.id !== counter.id)
      .map(c => c.counts.find(x => x.n === countObj.n).kana);
    const shuffledDistractors = distractorPool.sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [countObj.kana, ...shuffledDistractors].sort(() => Math.random() - 0.5);

    return {
      counter, countObj, options,
      correctAnswer: countObj.kana,
      objectLine: `${exampleKana} (${exampleMeaning})`,
      challengeLine: `${countObj.n}${counter.kanji.replace('〜', '')}`,
    };
  }

  function startQuiz() {
    quizPool = Array.from({ length: quizTotal }, _buildQuestion);
    quizIndex = 0;
    quizScore = 0;
    _renderQuizQuestion();
  }

  function _renderQuizQuestion() {
    const wrap = document.getElementById('jsu-quiz-wrap');
    const resultWrap = document.getElementById('jsu-quiz-result');
    if (!wrap) return;
    if (quizIndex >= quizPool.length) {
      wrap.style.display = 'none';
      if (resultWrap) {
        resultWrap.style.display = 'flex';
        resultWrap.innerHTML = `
          <div class="jsu-result-score">${quizScore}/${quizTotal}</div>
          <div class="jsu-result-label">${quizScore === quizTotal ? T('jsu.perfect','Sempurna!') : quizScore >= quizTotal * 0.7 ? T('jsu.good','Bagus!') : T('jsu.keepGoing','Terus berlatih!')}</div>
          <button class="jsu-retry-btn" onclick="JOSUUSHI_MODULE.startQuiz()">${T('jsu.retry','Coba Lagi')}</button>
        `;
      }
      return;
    }
    if (resultWrap) resultWrap.style.display = 'none';
    wrap.style.display = 'block';
    quizAnswered = false;

    const q = quizPool[quizIndex];
    document.getElementById('jsu-quiz-progress-fill').style.width = ((quizIndex) / quizTotal * 100) + '%';
    document.getElementById('jsu-quiz-counter').textContent = `${quizIndex + 1}/${quizTotal}`;
    document.getElementById('jsu-quiz-object').textContent = q.objectLine;
    document.getElementById('jsu-quiz-question').textContent = q.challengeLine;
    document.getElementById('jsu-quiz-subtext').textContent = T('jsu.howRead','Cara bacanya yang benar?');

    const optsEl = document.getElementById('jsu-quiz-options');
    optsEl.innerHTML = q.options.map(opt => `
      <button class="quiz-option" onclick="JOSUUSHI_MODULE.answer(this, '${opt}')">${opt}</button>
    `).join('');
  }

  function answer(btn, chosen) {
    if (quizAnswered) return;
    quizAnswered = true;
    const q = quizPool[quizIndex];
    const isCorrect = chosen === q.correctAnswer;
    if (isCorrect) quizScore++;

    document.querySelectorAll('#jsu-quiz-options .quiz-option').forEach(b => {
      if (b.textContent === q.correctAnswer) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
      b.disabled = true;
    });

    setTimeout(() => {
      quizIndex++;
      _renderQuizQuestion();
    }, 900);
  }

  return { init, switchTab, startQuiz, answer };
})();
