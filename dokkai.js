/* ══════════════════════════════════════════════════════════════
   DOKKAI (読解) — Latihan Membaca Mandiri
   v2: 5 level JLPT asli (N5-N1), konten baru orisinal dengan
   furigana toggle, terjemahan, kosakata sulit, dan penjelasan
   jawaban — terinspirasi pola fitur Migii / Mazii / NHK Easy News
   (bukan reuse data JFT simulation lagi).
   Dipanggil dari navigateTo('dokkai') di app.js.
   ══════════════════════════════════════════════════════════════ */

const DOKKAI_DATA_BASE = 'dokkai_data/';
const DOKKAI_LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'];
const DOKKAI_LEVEL_LABELS = { n5: 'N5', n4: 'N4', n3: 'N3', n2: 'N2', n1: 'N1' };
// [FIX premium gate] Free/tamu cuma boleh akses 3 materi N5 pertama, ditentukan dari
// urutan ASLI (belum difilter) di n5.json — supaya user gak bisa "geser-geser" filter
// tema/kesulitan buat ngumpulin lebih dari 3 materi berbeda yang keitung gratis.
// Sisanya (N5 ke-4 dst + semua N4-N1) dikunci lewat flow premium yang sama kayak fitur lain.
const DOKKAI_FREE_LEVEL = 'n5';
const DOKKAI_FREE_COUNT = 3;
let _dokFreeN5Ids = null; // Set of passage IDs — computed once from UNFILTERED n5 list
async function _dokGetFreeN5Ids() {
  if (_dokFreeN5Ids) return _dokFreeN5Ids;
  try {
    const all = await fetch(DOKKAI_DATA_BASE + 'n5.json').then(r => r.json());
    _dokFreeN5Ids = new Set(all.slice(0, DOKKAI_FREE_COUNT).map(p => p.id));
  } catch (e) {
    _dokFreeN5Ids = new Set(); // fail-safe: nothing free if load fails
  }
  return _dokFreeN5Ids;
}
function _dokIsLocked(level, passageId) {
  if (typeof isPremium === 'function' && isPremium()) return false;
  if (level !== DOKKAI_FREE_LEVEL) return true;
  return !(_dokFreeN5Ids && _dokFreeN5Ids.has(passageId));
}
const DOKKAI_DIFF_LABELS = { semua: 'All', mudah: 'Easy', sedang: 'Medium', sulit: 'Hard' };
const DOKKAI_THEME_LABELS = {
  semua: 'All Themes',
  nichijou: 'Daily Life',
  shigoto: 'School & Work',
  ryokou: 'Travel & Culture',
  shakai: 'News & Society',
  kenkou: 'Health & Lifestyle',
};

// Parse notasi furigana "漢字{よみ}" -> <ruby>漢字<rt>よみ</rt></ruby>
// PENTING: hanya karakter kanji (CJK ideograph) yang boleh jadi "kata" di
// depan {..} — kalau pakai [^\s{}]+ dia kebablasan nangkep hiragana/tanda
// baca dari segmen sebelumnya (bug yang sempat ketemu saat testing).
function _dokFurigana(text) {
  return text.replace(/([\u4E00-\u9FFF\u3005]+)\{([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
}
// Versi tanpa furigana sama sekali (untuk toggle off) — cuma ambil kanji-nya.
function _dokPlain(text) {
  return text.replace(/([\u4E00-\u9FFF\u3005]+)\{([^{}]+)\}/g, '$1');
}

// English edition: show the English translation / meanings, and swap Indonesia-specific
// names in the Japanese text (the data files themselves are never edited).
function _dokNameFix(str) {
  if (typeof str !== 'string') return str;
  if (str === 'アリ') return 'ジョン';
  return str.replace(/インドネシア人/g, 'アメリカ人').replace(/アリ(さん|より|です)/g, 'ジョン$1');
}
function _dokLocalizeEN(p) {
  if (p._en) return;
  p._en = true;
  p.title = _dokNameFix(p.title);
  p.text = _dokNameFix(p.text);
  if (p.translation_en) p.translation = p.translation_en;
  (p.vocab || []).forEach(v => { if (v.meaning_en) v.meaning = v.meaning_en; });
  (p.questions || []).forEach(q => {
    q.question = _dokNameFix(q.question);
    q.choices = q.choices.map(_dokNameFix);
    q.explanation = _dokNameFix(q.explanation);
  });
}

const DOKKAI_MODULE = (function () {
  let _cache = {};
  let _level = 'n5';
  let _difficulty = 'semua';
  let _theme = 'semua';
  let _furiganaOn = true;
  let _translationOn = false;
  let _activePassage = null;
  let _activeQIndex = 0;
  let _activeCorrect = 0;
  let _answeredThisQ = false;
  let _phase = 'read'; // 'read' | 'question' | 'done'

  function _progressKey(level) { return 'mnn_dokkai_v2_done_' + level; }
  function _getDone(level) {
    try { return JSON.parse(localStorage.getItem(_progressKey(level)) || '{}'); } catch (e) { return {}; }
  }
  function _markDone(level, passageId, score, total) {
    const done = _getDone(level);
    done[passageId] = { score, total, ts: Date.now() };
    try { localStorage.setItem(_progressKey(level), JSON.stringify(done)); } catch (e) {}
  }

  async function _fetchLevel(level) {
    if (_cache[level]) return _cache[level];
    const data = await fetch(DOKKAI_DATA_BASE + level + '.json').then(r => {
      if (!r.ok) throw new Error(level + '.json HTTP ' + r.status);
      return r.json();
    });
    if (window.MNN_EDITION_FLAGS && document.documentElement.getAttribute('data-edition') === 'en') data.forEach(_dokLocalizeEN);
    _cache[level] = data;
    return data;
  }

  async function init() {
    await selectLevel(_level);
  }

  async function selectLevel(level) {
    _level = level;
    document.querySelectorAll('.dok-level-btn').forEach(b => b.classList.toggle('active', b.dataset.level === level));
    await _refreshList();
    switchView('list');
  }

  function selectDifficulty(diff) {
    _difficulty = diff;
    document.querySelectorAll('.dok-diff-btn').forEach(b => b.classList.toggle('active', b.dataset.diff === diff));
    _refreshList();
  }

  function selectTheme(theme) {
    _theme = theme;
    document.querySelectorAll('.dok-theme-chip').forEach(b => b.classList.toggle('active', b.dataset.theme === theme));
    _refreshList();
  }

  function _filteredPassages(all) {
    return all.filter(p =>
      (_difficulty === 'semua' || p.difficulty === _difficulty) &&
      (_theme === 'semua' || p.theme === _theme)
    );
  }

  async function _refreshList() {
    await _dokGetFreeN5Ids();
    const all = await _fetchLevel(_level);
    const filtered = _filteredPassages(all);
    _renderPassageList(filtered);
    _renderLevelStats(filtered);
    _renderThemeProgress(all);
  }

  function _renderLevelStats(passages) {
    const done = _getDone(_level);
    const doneCount = Object.keys(done).filter(id => passages.some(p => p.id === id)).length;
    const el = document.getElementById('dok-level-stats');
    if (el) el.textContent = `${doneCount}/${passages.length} completed`;
  }

  // v13: progress bar per tema — selalu dihitung dari SEMUA passage di level
  // aktif (bukan yg lagi difilter), supaya gambarannya utuh biarpun user lagi
  // nge-filter tema/kesulitan tertentu.
  function _renderThemeProgress(allPassagesForLevel) {
    const wrap = document.getElementById('dok-theme-progress');
    if (!wrap) return;
    const done = _getDone(_level);
    const themes = Object.keys(DOKKAI_THEME_LABELS).filter(t => t !== 'semua');
    wrap.innerHTML = themes.map(theme => {
      const themePassages = allPassagesForLevel.filter(p => p.theme === theme);
      if (!themePassages.length) return '';
      const doneCount = themePassages.filter(p => done[p.id]).length;
      const pct = Math.round((doneCount / themePassages.length) * 100);
      return `
        <div class="dok-theme-progress-row">
          <div class="dok-theme-progress-icon">${_themeIconSvg(theme)}</div>
          <div class="dok-theme-progress-body">
            <div class="dok-theme-progress-label">${DOKKAI_THEME_LABELS[theme]}<span class="dok-theme-progress-count">${doneCount}/${themePassages.length}</span></div>
            <div class="dok-theme-progress-track"><div class="dok-theme-progress-fill" style="width:${pct}%"></div></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const DOKKAI_THEME_SVG = {
    nichijou: '<path d="M3 9.5 12 3l9 6.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    shigoto: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    ryokou: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    shakai: '<path d="M4 22h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2Z"/><path d="M18 14h2"/><path d="M18 18h2"/><path d="M8 6h4"/><path d="M8 10h6"/><path d="M8 14h6"/><path d="M8 18h6"/>',
    kenkou: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  };
  const DOKKAI_DIFF_COLOR = { mudah: '#10b981', sedang: '#f59e0b', sulit: 'var(--mnn-red)' };

  function _themeIconSvg(theme) {
    const path = DOKKAI_THEME_SVG[theme];
    if (!path) return '';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px">${path}</svg>`;
  }

  function _renderPassageList(passages) {
    const wrap = document.getElementById('dok-session-list');
    if (!wrap) return;
    if (!passages.length) {
      wrap.innerHTML = `<div class="dok-empty-state">No passages match this filter. Try a different difficulty or theme.</div>`;
      return;
    }
    const done = _getDone(_level);
    const diffLabel = { mudah: 'Easy', sedang: 'Medium', sulit: 'Hard' };
    wrap.innerHTML = passages.map((p, i) => {
      const locked = _dokIsLocked(_level, p.id);
      const d = done[p.id];
      const diffDot = `<span class="dok-diff-dot" style="background:${DOKKAI_DIFF_COLOR[p.difficulty] || '#999'}"></span>`;
      const clickFn = locked ? 'showPremiumModal()' : `DOKKAI_MODULE.openPassage('${p.id}')`;
      return `
        <button class="dok-session-card${d ? ' dok-session-done' : ''}${locked ? ' dok-session-locked' : ''}" onclick="${clickFn}" style="${locked ? 'opacity:.55;' : ''}">
          <div class="dok-session-num">${locked ? icon('lock',15) : (d ? icon('check',15) : _themeIconSvg(p.theme))}</div>
          <div class="dok-session-body">
            <div class="dok-session-title">${_dokPlain(p.title)}</div>
            <div class="dok-session-preview">${locked ? `<span style="color:var(--accent-adj);font-size:10px;font-weight:700;display:inline-flex;align-items:center;gap:3px">${icon('crown',11)} PREMIUM</span>` : `${diffDot}${diffLabel[p.difficulty] || ''} · ${p.questions.length} questions`}</div>
          </div>
          ${d && !locked ? `<div class="dok-session-score">${d.score}/${d.total}</div>` : ''}
        </button>
      `;
    }).join('');
  }

  function switchView(view) {
    _stopAudio();
    document.getElementById('dok-view-list').style.display = view === 'list' ? 'flex' : 'none';
    document.getElementById('dok-view-reading').style.display = view === 'reading' ? 'flex' : 'none';
    const mainTopbar = document.getElementById('dok-main-topbar');
    if (mainTopbar) mainTopbar.style.display = view === 'list' ? 'flex' : 'none';
    if (view === 'list') document.getElementById('dok-read-topbar-title').textContent = '';
  }

  async function openPassage(passageId) {
    const passages = await _fetchLevel(_level);
    const passage = passages.find(p => p.id === passageId);
    if (!passage) return;
    await _dokGetFreeN5Ids();
    if (_dokIsLocked(_level, passageId)) {
      if (typeof showPremiumModal === 'function') showPremiumModal();
      return;
    }
    _activePassage = passage;
    _activeQIndex = 0;
    _activeCorrect = 0;
    _phase = 'read';
    switchView('reading');
    _renderReadPhase();
  }

  // Pilih fungsi furigana sesuai state toggle Dokkai (satu-satunya sumber
  // kebenaran di dalam Dokkai — global Setelan tidak ikut campur sama sekali).
  function _dokText(text) {
    return _furiganaOn ? _dokFurigana(text) : _dokPlain(text);
  }

  function toggleFurigana() {
    _furiganaOn = !_furiganaOn;
    document.getElementById('dok-furigana-btn').classList.toggle('active', _furiganaOn);
    if (_phase === 'read') _renderReadPhase();
    else if (_phase === 'question') _renderQuestion();
  }

  function toggleTranslation() {
    _translationOn = !_translationOn;
    document.getElementById('dok-translation-btn').classList.toggle('active', _translationOn);
    const el = document.getElementById('dok-read-translation');
    if (el) el.style.display = _translationOn ? 'block' : 'none';
  }

  // v14: Audio TTS untuk bacaan — pola sama seperti choukai JFT (Web Speech
  // API), tapi TANPA batas putar karena ini alat latihan santai, bukan ujian.
  let _ttsSpeaking = false;
  function toggleAudio() {
    if (typeof window.speechSynthesis === 'undefined') return;
    const btn = document.getElementById('dok-audio-btn');
    if (_ttsSpeaking) {
      window.speechSynthesis.cancel();
      _ttsSpeaking = false;
      if (btn) { btn.classList.remove('active'); btn.innerHTML = _dokAudioBtnLabel('idle'); }
      return;
    }
    const text = _dokPlain(_activePassage.text);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ja-JP';
    utter.rate = 0.85;
    _ttsSpeaking = true;
    if (btn) { btn.classList.add('active'); btn.innerHTML = _dokAudioBtnLabel('playing'); }
    utter.onend = utter.onerror = () => {
      _ttsSpeaking = false;
      if (btn) { btn.classList.remove('active'); btn.innerHTML = _dokAudioBtnLabel('idle'); }
    };
    window.speechSynthesis.speak(utter);
  }
  function _stopAudio() {
    if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
    _ttsSpeaking = false;
    const btn = document.getElementById('dok-audio-btn');
    if (btn) { btn.classList.remove('active'); btn.innerHTML = _dokAudioBtnLabel('idle'); }
  }
  function _dokAudioBtnLabel(state) {
    const icon = state === 'playing'
      ? '<svg viewBox="0 0 24 24" fill="currentColor" style="width:12px;height:12px;vertical-align:-2px;margin-right:4px"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px;vertical-align:-2px;margin-right:4px"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
    return icon + (state === 'playing' ? 'Stop' : 'Listen');
  }

  function _renderReadPhase() {
    const p = _activePassage;
    _phase = 'read';
    document.getElementById('dok-read-topbar-title').textContent = _dokPlain(p.title);
    document.getElementById('dok-read-progress').textContent = `Reading · ${DOKKAI_LEVEL_LABELS[_level]}`;
    document.getElementById('dok-read-progress-fill').style.width = '0%';

    document.getElementById('dok-read-passage-text').innerHTML = _dokText(p.text);
    document.getElementById('dok-read-translation').innerHTML = p.translation.replace(/\n/g, '<br>');
    document.getElementById('dok-read-translation').style.display = _translationOn ? 'block' : 'none';

    document.getElementById('dok-read-vocab').innerHTML = p.vocab.map(v => `
      <div class="dok-vocab-chip">
        <span class="dok-vocab-word">${v.word}<span class="dok-vocab-reading">（${v.reading}）</span></span>
        <span class="dok-vocab-meaning">${v.meaning}</span>
      </div>
    `).join('');

    document.getElementById('dok-read-body').style.display = 'flex';
    document.getElementById('dok-question-body').style.display = 'none';
  }

  function startQuestions() {
    _stopAudio();
    _phase = 'question';
    document.getElementById('dok-read-body').style.display = 'none';
    document.getElementById('dok-question-body').style.display = 'flex';
    _renderQuestion();
  }

  function _renderQuestion() {
    const p = _activePassage;
    const q = p.questions[_activeQIndex];
    _answeredThisQ = false;

    document.getElementById('dok-read-progress').textContent = `Question ${_activeQIndex + 1}/${p.questions.length}`;
    document.getElementById('dok-read-progress-fill').style.width = ((_activeQIndex) / p.questions.length * 100) + '%';

    document.getElementById('dok-q-text').innerHTML = _dokText(q.question);
    const optsEl = document.getElementById('dok-q-options');
    // Urutan pilihan diacak tiap tampil (data sumber: ~80% jawaban benar ada di pilihan ke-2,
    // jadi tanpa acak mudah ditebak). Indeks asli tetap dipakai untuk memeriksa jawaban.
    const order = q.choices.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    optsEl.innerHTML = order.map(i => `
      <button class="quiz-option" data-i="${i}" onclick="DOKKAI_MODULE.answer(this, ${i})">${_dokText(q.choices[i])}</button>
    `).join('');
    document.getElementById('dok-q-explanation').style.display = 'none';
    document.getElementById('dok-q-next-wrap').style.display = 'none';
  }

  function answer(btn, chosenIndex) {
    if (_answeredThisQ) return;
    _answeredThisQ = true;
    const q = _activePassage.questions[_activeQIndex];
    const isCorrect = chosenIndex === q.answer;
    if (isCorrect) _activeCorrect++;

    document.querySelectorAll('#dok-q-options .quiz-option').forEach((b) => {
      const i = +b.dataset.i;
      if (i === q.answer) b.classList.add('correct');
      else if (i === chosenIndex) b.classList.add('wrong');
      b.disabled = true;
    });

    const expEl = document.getElementById('dok-q-explanation');
    expEl.innerHTML = `<b>${isCorrect ? 'Correct!' : 'Not quite.'}</b> ${_dokText(q.explanation)}`;
    expEl.className = 'dok-q-explanation ' + (isCorrect ? 'correct' : 'wrong');
    expEl.style.display = 'block';

    const isLast = _activeQIndex >= _activePassage.questions.length - 1;
    const nextWrap = document.getElementById('dok-q-next-wrap');
    nextWrap.innerHTML = `<button class="jsu-retry-btn" onclick="DOKKAI_MODULE.${isLast ? 'finishPassage' : 'nextQuestion'}()">${isLast ? 'Finish' : 'Next Question →'}</button>`;
    nextWrap.style.display = 'flex';
  }

  function nextQuestion() {
    _activeQIndex++;
    _renderQuestion();
  }

  async function finishPassage() {
    _markDone(_level, _activePassage.id, _activeCorrect, _activePassage.questions.length);
    switchView('list');
    await _refreshList();
  }

  function backToList() { switchView('list'); }
  function backToReading() { _renderReadPhase(); }

  return {
    init, selectLevel, selectDifficulty, selectTheme, openPassage, toggleFurigana, toggleTranslation, toggleAudio,
    startQuestions, answer, nextQuestion, finishPassage, backToList, backToReading,
  };
})();
