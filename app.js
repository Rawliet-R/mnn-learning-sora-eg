/* ═══════════════════════════════════════════════════════
   MNN Learning — みんなの日本語
   app.js — Core application logic
   Contains: STATE, all UI functions, Firebase, auth,
             premium system, init() + update system
   Depends on: data.js (must load first)
   ═══════════════════════════════════════════════════════ */
// ═══════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════
const STATE = {
    currentPage: 'dashboard',
    activeBook: 'book1',
    currentLesson: 0,
    currentCard: 0,
    isFlipped: false,
    isDark: false,
    accentTheme: 'red', // dikunci merah — fitur pilih tema warna sudah dihapus
    showFurigana: true,
    showRomaji: false,
    soundOn: false,
    learnedCards: new Set(),
    kanaProg: {},
    kanaHafal: {},
    kanaFav: {},
    kanaFilter: 'all', // 'all' | 'hiragana' | 'katakana' | 'dakuten' | 'yoon' | 'favorite'
    currentTab: 'flashcard',
    kanaScript: 'both',
    kanaCats: { basic: true, dakuten: true, combo: true },
    quizData: [],
    quizIndex: 0,
    quizScore: 0,
    bunpouProgress: {},
    dailyChallenge: { date: '', items: [] },
    exDifficulty: 'easy',   // [SENTENCE_ENGINE] 'easy' | 'medium' | 'hard'
    save() {
        try {
            localStorage.setItem('mnn_learned', JSON.stringify([...this.learnedCards]));
            localStorage.setItem('mnn_dark', JSON.stringify(this.isDark));
            localStorage.setItem('mnn_furigana', JSON.stringify(this.showFurigana));
            localStorage.setItem('mnn_romaji', JSON.stringify(this.showRomaji));
            localStorage.setItem('mnn_sound', JSON.stringify(this.soundOn));
            localStorage.setItem('mnn_book', this.activeBook);
            localStorage.setItem('mnn_lesson', String(this.currentLesson));
            localStorage.setItem('mnn_kana_prog', JSON.stringify(this.kanaProg));
            localStorage.setItem('mnn_kana_hafal', JSON.stringify(this.kanaHafal));
            localStorage.setItem('mnn_kana_fav', JSON.stringify(this.kanaFav));
            localStorage.setItem('mnn_kana_filter', this.kanaFilter);
            localStorage.setItem('mnn_bunpou_prog', JSON.stringify(this.bunpouProgress));
            localStorage.setItem('mnn_daily_challenge', JSON.stringify(this.dailyChallenge));
            localStorage.setItem('mnn_ex_diff', this.exDifficulty); // [SENTENCE_ENGINE]
        } catch(e){}
        // [PROGRESS_SYNC v2.7.4] backup ke Firestore setiap kali STATE disimpan
        try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
    },
    load() {
        try {
            const l = localStorage.getItem('mnn_learned');
            if (l) this.learnedCards = new Set(JSON.parse(l));
            const d = localStorage.getItem('mnn_dark');
            if (d !== null) this.isDark = JSON.parse(d);
            const f = localStorage.getItem('mnn_furigana');
            if (f !== null) this.showFurigana = JSON.parse(f);
            const ro = localStorage.getItem('mnn_romaji');
            if (ro !== null) this.showRomaji = JSON.parse(ro);
            const sn = localStorage.getItem('mnn_sound');
            if (sn !== null) this.soundOn = JSON.parse(sn);
            const b = localStorage.getItem('mnn_book');
            if (b) this.activeBook = b;
            const li = localStorage.getItem('mnn_lesson');
            if (li) this.currentLesson = parseInt(li)||0;
            const kp = localStorage.getItem('mnn_kana_prog');
            if (kp) this.kanaProg = JSON.parse(kp);
            const kh = localStorage.getItem('mnn_kana_hafal');
            if (kh) this.kanaHafal = JSON.parse(kh);
            const kfv = localStorage.getItem('mnn_kana_fav');
            if (kfv) this.kanaFav = JSON.parse(kfv);
            const kfl = localStorage.getItem('mnn_kana_filter');
            if (kfl) this.kanaFilter = kfl;
            const bp = localStorage.getItem('mnn_bunpou_prog');
            if (bp) this.bunpouProgress = JSON.parse(bp);
            const dc = localStorage.getItem('mnn_daily_challenge');
            if (dc) this.dailyChallenge = JSON.parse(dc);
            const ed = localStorage.getItem('mnn_ex_diff'); // [SENTENCE_ENGINE]
            if (ed && ['easy','medium','hard'].includes(ed)) this.exDifficulty = ed;
        } catch(e){}
    }
};
// FIX v2.6.3: const STATE tidak otomatis jadi window.STATE di browser modern.
// Semua module (GAMIFY, MISSIONS, dll) akses via window.STATE — tanpa ini selalu undefined.
window.STATE = STATE;
// FIX v2.6.4: const DB tidak otomatis jadi window.DB — roadmap steps pakai window.DB
window.DB = DB;

// ═══════════════════════════════════════════════════════════
// PROGRESS_SYNC — Firestore cloud backup untuk semua progress
// [FIX v2.7.4] Root cause: localStorage domain-specific →
// ganti domain hosting (domain lama→rawliet-app.uk) = semua progress hilang.
// Solusi: sync progress ke Firestore users/{uid}.progress
// ═══════════════════════════════════════════════════════════
const PROGRESS_SYNC = (() => {
    'use strict';

    // Keys yang di-backup ke Firestore (scalar / JSON strings)
    const KEYS = [
        'mnn_learned',
        'mnn_gamify',
        'mnn_missions_v1',
        'mnn_bunpou_prog',
        'mnn_kana_prog',
        'mnn_kana_hafal',
        'mnn_kanji_hafal',
        'mnn_calendar_v1',
        'mnn_review_v1',
        'mnn_quiz_best_v1',
        // [CLOUD_SAVE v3.0] tambahan keys
        'mnn_sessions_v1',
        'mnn_jft_sim_done',
        'mnn_book',
        'mnn_lesson',
        'mnn_daily_challenge',
        'mnn_ex_diff',
    ];

    let _pushTimer = null;
    const DEBOUNCE_MS = 6000; // 6 detik debounce supaya tidak spam Firestore

    function _getDb() {
        return (typeof _fbDb !== 'undefined' && _fbDb) ? _fbDb : null;
    }

    function _getUid() {
        return (window.AUTH && AUTH.user && !AUTH.user.isGuest && AUTH.user.uid)
            ? AUTH.user.uid : null;
    }

    // Kumpulkan semua progress dari localStorage (scalar keys)
    function _collectProgress() {
        const p = { updated: new Date().toISOString() };
        KEYS.forEach(k => {
            try {
                const v = localStorage.getItem(k);
                if (v !== null) p[k.replace(/[^a-zA-Z0-9]/g, '_')] = v; // store as raw JSON string
            } catch(e) {}
        });
        // [CLOUD_SAVE v3.0] Kumpulkan dynamic-key groups sebagai JSON objek
        try {
            const favs = {}, skips = {}, renshu = {};
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k) continue;
                if (k.startsWith('kfav_'))          favs[k.slice(5)]    = '1';
                else if (k.startsWith('roadmap_skip_')) skips[k.slice(13)]  = '1';
                else if (k.startsWith('mnn_renshu_'))  renshu[k.slice(11)] = localStorage.getItem(k);
            }
            if (Object.keys(favs).length)   p['_kfav']          = JSON.stringify(favs);
            if (Object.keys(skips).length)  p['_roadmap_skips'] = JSON.stringify(skips);
            if (Object.keys(renshu).length) p['_renshu']        = JSON.stringify(renshu);
        } catch(e) {}
        return p;
    }

    // Push ke Firestore (debounced)
    function push() {
        clearTimeout(_pushTimer);
        _pushTimer = setTimeout(() => {
            const db = _getDb();
            const uid = _getUid();
            if (!db || !uid) return;
            const progress = _collectProgress();
            db.collection('users').doc(uid)
                .set({ progress }, { merge: true })
                .then(() => console.log('[PROGRESS_SYNC] Pushed to Firestore:', Object.keys(progress).length - 1, 'keys'))
                .catch(e => console.warn('[PROGRESS_SYNC] Push failed:', e.message));
        }, DEBOUNCE_MS);
    }

    // [CLOUD_SAVE v3.0] Migrasi paksa localStorage → Firestore (dipanggil jika Firestore kosong)
    function _migrateToCloud() {
        const db = _getDb();
        const uid = _getUid();
        if (!db || !uid) return;
        const progress = _collectProgress();
        // Hanya migrate jika ada data (lebih dari sekedar field 'updated')
        if (Object.keys(progress).length <= 1) return;
        db.collection('users').doc(uid)
            .set({ progress }, { merge: true })
            .then(() => console.log('[PROGRESS_SYNC] Auto-migration localStorage→Firestore selesai:', Object.keys(progress).length - 1, 'keys'))
            .catch(e => console.warn('[PROGRESS_SYNC] Auto-migration failed:', e.message));
    }

    // ── Smart merge helpers ──────────────────────────────
    // ── union array tanpa duplikat ──────────────────────────
    function _mergeArrays(localStr, cloudStr) {
        const a = JSON.parse(localStr || '[]') || [];
        const b = JSON.parse(cloudStr || '[]') || [];
        return [...new Set([...a, ...b])];
    }

    // ── merge mnn_bunpou_prog: { lessonKey: { read, practiced, lastStudied } }
    // Tiap key: ambil yang paling maju (read/practiced=true + lastStudied terbaru)
    function _mergeBunpouProg(localStr, cloudStr) {
        const a = JSON.parse(localStr || '{}') || {};
        const b = JSON.parse(cloudStr || '{}') || {};
        const result = { ...a };
        Object.keys(b).forEach(k => {
            if (!(k in result)) {
                result[k] = b[k];
            } else {
                const av = result[k] || {}, bv = b[k] || {};
                result[k] = {
                    read:      !!(av.read || bv.read),
                    practiced: !!(av.practiced || bv.practiced),
                    accuracy:  Math.max(Number(av.accuracy||0), Number(bv.accuracy||0)) || null,
                    lastStudied: (av.lastStudied && bv.lastStudied)
                        ? (av.lastStudied > bv.lastStudied ? av.lastStudied : bv.lastStudied)
                        : (av.lastStudied || bv.lastStudied || null),
                };
            }
        });
        return result;
    }

    // ── merge mnn_kana_prog: { 'あ': { seen, correct, streak } }
    // Tiap karakter: ambil yang punya correct lebih tinggi
    function _mergeKanaProg(localStr, cloudStr) {
        const a = JSON.parse(localStr || '{}') || {};
        const b = JSON.parse(cloudStr || '{}') || {};
        const result = { ...a };
        Object.keys(b).forEach(k => {
            if (!(k in result)) {
                result[k] = b[k];
            } else {
                const av = result[k] || {}, bv = b[k] || {};
                // Ambil yang correct lebih tinggi; tie → seen lebih tinggi
                if ((bv.correct||0) > (av.correct||0) ||
                    ((bv.correct||0) === (av.correct||0) && (bv.seen||0) > (av.seen||0))) {
                    result[k] = bv;
                }
            }
        });
        return result;
    }

    // ── merge mnn_kana_hafal: { 'あ': true, 'い': true, ... }
    // Union semua karakter yang sudah dihafal
    function _mergeKanaHafal(localStr, cloudStr) {
        const a = JSON.parse(localStr || '{}') || {};
        const b = JSON.parse(cloudStr || '{}') || {};
        return { ...a, ...b };
    }

    // ── merge mnn_kanji_hafal: bisa array atau object
    function _mergeKanjiHafal(localStr, cloudStr) {
        try {
            const a = JSON.parse(localStr), b = JSON.parse(cloudStr);
            if (Array.isArray(a) && Array.isArray(b)) return [...new Set([...a, ...b])];
            if (!Array.isArray(a) && !Array.isArray(b)) return { ...a, ...b };
            // mixed: convert ke object union
            const ao = Array.isArray(a) ? Object.fromEntries(a.map(x => [x,true])) : a;
            const bo = Array.isArray(b) ? Object.fromEntries(b.map(x => [x,true])) : b;
            return { ...ao, ...bo };
        } catch(e) { return JSON.parse(cloudStr||'{}'); }
    }

    // ── merge mnn_gamify: sesuai struktur _defaultData() di features.js
    // { totalEXP, level, currentStreak, bestStreak, lastActiveDate,
    //   unlockedAchievements[], selectedAvatarId,
    //   _vocabLearned, _grammarDone, _quizDone, _bestAccuracy }
    function _mergeGamify(localStr, cloudStr) {
        const a = JSON.parse(localStr || '{}') || {};
        const b = JSON.parse(cloudStr || '{}') || {};
        const result = { ...a };

        // Numerik: ambil tertinggi
        ['totalEXP','_vocabLearned','_grammarDone','_quizDone','_bestAccuracy','bestStreak'].forEach(f => {
            result[f] = Math.max(Number(a[f]||0), Number(b[f]||0));
        });

        // Level: recalculate dari totalEXP pakai formula asli (_expForLevel(n) = n*(n-1)/2 * 100)
        // JANGAN override — biarkan GAMIFY hitung sendiri dari totalEXP saat init
        // Tapi pastikan minimal nilai tertinggi dari keduanya
        result.level = Math.max(Number(a.level||1), Number(b.level||1));

        // Streak: ambil yang lebih besar, lastActiveDate ambil yang lebih baru
        result.currentStreak = Math.max(Number(a.currentStreak||0), Number(b.currentStreak||0));
        if (a.lastActiveDate && b.lastActiveDate) {
            result.lastActiveDate = a.lastActiveDate > b.lastActiveDate ? a.lastActiveDate : b.lastActiveDate;
        } else {
            result.lastActiveDate = a.lastActiveDate || b.lastActiveDate || '';
        }

        // unlockedAchievements: union array (field asli di _defaultData)
        const aAch = a.unlockedAchievements || a.achievements || [];
        const bAch = b.unlockedAchievements || b.achievements || [];
        result.unlockedAchievements = [...new Set([...aAch, ...bAch])];
        delete result.achievements; // hapus field lama yg salah nama

        // selectedAvatarId: pakai local (preferensi user device ini)
        result.selectedAvatarId = a.selectedAvatarId || b.selectedAvatarId || 'sora-sora';

        return result;
    }

    // ── merge mnn_missions_v1: { date: 'YYYY-MM-DD', missions: [...] }
    // Reset harian — ambil yang datenya hari ini, atau yang lebih baru
    function _mergeMissions(localStr, cloudStr) {
        const a = JSON.parse(localStr || '{}') || {};
        const b = JSON.parse(cloudStr || '{}') || {};
        const today = new Date().toISOString().slice(0,10);
        // Kalau salah satu = hari ini, pakai itu
        if (a.date === today && b.date !== today) return a;
        if (b.date === today && a.date !== today) return b;
        if (a.date === today && b.date === today) {
            // Keduanya hari ini — merge progress per mission (ambil tertinggi)
            const result = { date: today, missions: (a.missions || []).map((m, i) => {
                const bm = (b.missions || [])[i] || {};
                return {
                    ...m,
                    progress: Math.max(Number(m.progress||0), Number(bm.progress||0)),
                    claimed:  !!(m.claimed || bm.claimed),
                };
            })};
            return result;
        }
        // Keduanya bukan hari ini: ambil yang lebih baru
        return (a.date||'') > (b.date||'') ? a : b;
    }

    // ── merge mnn_calendar_v1: { 'YYYY-MM-DD': level 0-3 }
    // Union semua tanggal, tiap tanggal ambil level tertinggi
    function _mergeCalendar(localStr, cloudStr) {
        const a = JSON.parse(localStr || '{}') || {};
        const b = JSON.parse(cloudStr || '{}') || {};
        const result = { ...a };
        Object.keys(b).forEach(d => {
            result[d] = Math.max(Number(result[d]||0), Number(b[d]||0));
        });
        return result;
    }

    // ── merge mnn_sessions_v1: array of { type, ts, date }
    // Gabungkan semua sesi, dedup by ts (timestamp)
    function _mergeSessions(localStr, cloudStr) {
        const a = JSON.parse(localStr || '[]') || [];
        const b = JSON.parse(cloudStr || '[]') || [];
        const seen = new Set();
        const merged = [];
        [...a, ...b].forEach(s => {
            // ts adalah unique identifier per sesi
            const key = s.ts ? String(s.ts) : (s.date + '|' + s.type + '|' + JSON.stringify(s));
            if (!seen.has(key)) { seen.add(key); merged.push(s); }
        });
        // Jaga max 500 entries (sama dengan limit di features.js)
        return merged.length > 500 ? merged.slice(-500) : merged;
    }

    // ── merge mnn_review_v1: array of vocab objects dengan difficulty/wrongCount
    // Dedup by key = (kana||kanji||jp)§(arti), ambil difficulty + wrongCount tertinggi
    function _mergeReview(localStr, cloudStr) {
        const a = JSON.parse(localStr || '[]') || [];
        const b = JSON.parse(cloudStr || '[]') || [];
        const map = new Map();
        [...a, ...b].forEach(item => {
            const key = ((item.kana||item.kanji||item.jp||'') + '§' + (item.arti||''));
            if (!map.has(key)) {
                map.set(key, { ...item });
            } else {
                const ex = map.get(key);
                ex.difficulty  = Math.max(Number(ex.difficulty||1), Number(item.difficulty||1));
                ex.wrongCount  = Math.max(Number(ex.wrongCount||0), Number(item.wrongCount||0));
                ex.addedAt     = Math.min(Number(ex.addedAt||0), Number(item.addedAt||0)) || ex.addedAt;
            }
        });
        return [...map.values()];
    }

    // Pull dari Firestore → smart merge per tipe data → push hasil merge kembali ke Firestore
    function pull(firestoreData) {
        if (!firestoreData || !firestoreData.progress) {
            console.log('[PROGRESS_SYNC] Firestore kosong — cek localStorage untuk auto-migration');
            const hasLocal = KEYS.some(k => { try { return localStorage.getItem(k) !== null; } catch(e){ return false; } });
            if (hasLocal) {
                console.log('[PROGRESS_SYNC] localStorage ada — migrasikan ke Firestore');
                _migrateToCloud();
            }
            return false;
        }
        const p = firestoreData.progress;
        let merged = 0;

        KEYS.forEach(k => {
            const fsKey = k.replace(/[^a-zA-Z0-9]/g, '_');
            const cloudVal = p[fsKey];
            const localVal = localStorage.getItem(k);
            if (!cloudVal) return;
            try {
                let result;
                if (!localVal) {
                    result = cloudVal;
                } else {
                    switch(k) {
                        case 'mnn_learned':
                            result = JSON.stringify(_mergeArrays(localVal, cloudVal)); break;
                        case 'mnn_gamify':
                            result = JSON.stringify(_mergeGamify(localVal, cloudVal)); break;
                        case 'mnn_missions_v1':
                            result = JSON.stringify(_mergeMissions(localVal, cloudVal)); break;
                        case 'mnn_bunpou_prog':
                            result = JSON.stringify(_mergeBunpouProg(localVal, cloudVal)); break;
                        case 'mnn_kana_prog':
                            result = JSON.stringify(_mergeKanaProg(localVal, cloudVal)); break;
                        case 'mnn_kana_hafal':
                            result = JSON.stringify(_mergeKanaHafal(localVal, cloudVal)); break;
                        case 'mnn_kanji_hafal':
                            result = JSON.stringify(_mergeKanjiHafal(localVal, cloudVal)); break;
                        case 'mnn_calendar_v1':
                            result = JSON.stringify(_mergeCalendar(localVal, cloudVal)); break;
                        case 'mnn_sessions_v1':
                            result = JSON.stringify(_mergeSessions(localVal, cloudVal)); break;
                        case 'mnn_review_v1':
                            result = JSON.stringify(_mergeReview(localVal, cloudVal)); break;
                        case 'mnn_jft_sim_done':
                            result = (localVal || cloudVal) ? '1' : null; break;
                        case 'mnn_quiz_best_v1':
                            try {
                                const qa = JSON.parse(localVal)||{}, qb = JSON.parse(cloudVal)||{}, qm = {...qa};
                                Object.keys(qb).forEach(id => { if (!qm[id] || (qb[id].a||0) > (qm[id].a||0)) qm[id] = qb[id]; });
                                result = JSON.stringify(qm);
                            } catch(e) { result = cloudVal; }
                            break;
                        case 'mnn_daily_challenge':
                            try {
                                const dcA = JSON.parse(localVal)||{}, dcB = JSON.parse(cloudVal)||{};
                                result = JSON.stringify((dcB.date && dcA.date && dcB.date > dcA.date) ? dcB : dcA);
                            } catch(e) { result = cloudVal; }
                            break;
                        default:
                            result = cloudVal;
                    }
                }
                if (result && result !== localVal) {
                    localStorage.setItem(k, result);
                    merged++;
                }
            } catch(e) { console.warn('[PROGRESS_SYNC] merge error', k, e.message); }
        });

        // Dynamic groups — union semua
        if (p['_kfav']) {
            try {
                const cloudFavs = JSON.parse(p['_kfav']);
                Object.keys(cloudFavs).forEach(id => { try { localStorage.setItem('kfav_' + id, '1'); } catch(e) {} });
                merged++;
                console.log('[PROGRESS_SYNC] Merged favorites:', Object.keys(cloudFavs).length);
            } catch(e) {}
        }
        if (p['_roadmap_skips']) {
            try {
                const cloudSkips = JSON.parse(p['_roadmap_skips']);
                Object.keys(cloudSkips).forEach(id => { try { localStorage.setItem('roadmap_skip_' + id, '1'); } catch(e) {} });
                merged++;
                console.log('[PROGRESS_SYNC] Merged roadmap skips:', Object.keys(cloudSkips).length);
            } catch(e) {}
        }
        if (p['_renshu']) {
            try {
                const cloudRenshu = JSON.parse(p['_renshu']);
                Object.entries(cloudRenshu).forEach(([k, cloudScore]) => {
                    try {
                        const localScore = localStorage.getItem('mnn_renshu_' + k);
                        if (!localScore) {
                            localStorage.setItem('mnn_renshu_' + k, cloudScore);
                        } else {
                            const lp = JSON.parse(localScore)||{}, cp = JSON.parse(cloudScore)||{};
                            if ((cp.pct||0) > (lp.pct||0)) localStorage.setItem('mnn_renshu_' + k, cloudScore);
                        }
                    } catch(e) {}
                });
                merged++;
                console.log('[PROGRESS_SYNC] Merged renshu scores:', Object.keys(cloudRenshu).length);
            } catch(e) {}
        }

        console.log('[PROGRESS_SYNC] Smart merge selesai —', merged, 'keys diupdate');
        try { if (window.STATE) window.STATE.load(); } catch(e) {}
        // Push hasil merge ke Firestore supaya semua device sinkron
        setTimeout(() => { try { push(); } catch(e) {} }, 1500);
        return merged > 0;
    }

    // Immediate push tanpa debounce (untuk logout)
    function pushNow() {
        clearTimeout(_pushTimer);
        const db = _getDb();
        const uid = _getUid();
        if (!db || !uid) return;
        const progress = _collectProgress();
        db.collection('users').doc(uid)
            .set({ progress }, { merge: true })
            .then(() => console.log('[PROGRESS_SYNC] pushNow complete'))
            .catch(e => console.warn('[PROGRESS_SYNC] pushNow failed:', e.message));
    }

    return { push, pull, pushNow };
})();
window.PROGRESS_SYNC = PROGRESS_SYNC;

// ═══════════════════════════════════════════════════════════
// DATA HELPERS
// ═══════════════════════════════════════════════════════════
function getLessons(book) { return DB[book] || []; }
function getLesson(book, idx) { return getLessons(book)[idx] || getLessons(book)[0]; }
function getCurrentLesson() { return getLesson(STATE.activeBook, STATE.currentLesson); }
// Cari objek lesson asli milik sebuah vocab dari Kotoba pool (v._book / v._lesson),
// supaya contoh kalimat (getVocabExample) mengambil bunpou dari pelajaran yang BENAR,
// bukan dari lesson yang sedang aktif di tab Materi.
function getLessonForVocab(v) {
    if (!v) return null;
    if (!v._book || v._book === 'master' || v._book === 'book3') return null; // book3/master tidak terikat bunpou
    const lessons = DB[v._book] || [];
    return lessons.find(l => l.id === v._lesson) || null;
}
function getAllVocab() {
    // Lesson-based vocab for quiz/flashcard — includes master if ready
    const dbVocab = Object.values(DB).flat().flatMap(l => l.vocab||[]);
    // [v2.7.5] master_kotoba sudah di-merge ke book3, tidak perlu digabung lagi
    return [...dbVocab];
}
function totalVocab() { return getAllVocab().length; }
function learnedKey(v) { return (v.kana||v.kanji||'') + '||' + v.arti; }

// Auto-extract contoh kalimat dari bunpou lesson untuk vocab saat ini
// [SENTENCE_ENGINE v1.0] Diperluas: jika bunpou tidak ada contoh,
// fallback ke SENTENCE_ENGINE.generate() berdasarkan tipe kata.
function getVocabExample(w, lesson) {
    // Prioritas baru: bunpou bab ini DULU, baru w.ex sebagai fallback.
    // Tujuan: contoh kalimat di flashcard menggunakan pola grammar bab yang sedang dipelajari.

    // 1. Cari di bunpou.p bab ini yang mengandung kata vocab ini
    if (lesson && lesson.bunpou) {
        const target = (w.kanji || w.kana || '').replace(/〜/g,'').replace(/～/g,'').trim();
        if (target && target.length >= 2) {
            for (const b of lesson.bunpou) {
                const bText = (typeof bunpouText === 'function' ? bunpouText(b) : null) || b.p;
                if (!bText) continue;
                const lines = bText.split('\n');
                for (const line of lines) {
                    const m = line.match(/(?:Contoh|Example)[:：]\s*(.+)/);
                    if (!m) continue;
                    const raw = m[1].trim();
                    if (!raw.includes(target)) continue;
                    // Ambil kalimat JP dan terjemahan ID dari format "JP（ID）" atau "JP(ID)"
                    const paren = raw.match(/^([^（(]+)[（(]([^）)]+)[）)](.*)$/);
                    if (paren) {
                        return {
                            ex:       paren[1].trim(),
                            ex_romaji: '',
                            ex_id:    paren[2].trim(),
                            ex_en:    '',
                            source:   'bunpou',
                            bunpouTitle: b.title || ''
                        };
                    }
                    return { ex: raw, ex_romaji: '', ex_id: '', ex_en: '', source: 'bunpou', bunpouTitle: b.title || '' };
                }
            }
        }
    }

    // 2. Fallback: gunakan contoh bawaan vocab (w.ex)
    if (w.ex) return { ex: w.ex, ex_romaji: w.ex_romaji||'', ex_id: w.ex_id||'', ex_en: w.ex_en||'', source: 'vocab' };

    // 3. Tidak ada contoh — tampilkan placeholder
    return { ex: T('kotoba.noExample','Contoh kalimat belum tersedia.'), ex_romaji: '', ex_id: '', ex_en: '', source: 'empty' };
}

// ═══════════════════════════════════════════════════════════
// THEME
// ═══════════════════════════════════════════════════════════
function applyTheme(isDark) {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const toggleDark = document.getElementById('toggle-dark');
    if (toggleDark) toggleDark.className = 'toggle-switch ' + (isDark ? 'on' : 'off');
    // [FIX] Meta theme-color (warna status bar OS di PWA standalone) dulu masih
    // pakai warna lama dari sebelum header di-redesign jadi hero navy/merah
    // solid (#0f0f14/#fafafa = warna background halaman lama, bukan warna
    // header sekarang) — itu penyebab ada garis/strip putih (atau hitam)
    // kelihatan di atas header pas di-build lewat PWA builder. Sekarang
    // disamain persis sama warna --header-bg: navy di light, merah di dark.
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#a8182f' : '#0f1f3d');
}
function toggleTheme() {
    STATE.isDark = !STATE.isDark;
    applyTheme(STATE.isDark);
    STATE.save();
}

// ── Sidebar collapse (desktop / landscape) — pure UI preference, not app data ──
// ── Robust viewport height (fixes mobile browser chrome / URL bar
//    mis-measurement that plain 100vh or, on some Android/older
//    Chrome builds, even 100dvh can get wrong) ──
function _setRealVH() {
    document.documentElement.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
}
_setRealVH();
window.addEventListener('resize', _setRealVH);
window.addEventListener('orientationchange', () => setTimeout(_setRealVH, 120));

function toggleSidebar() {
    const app = document.getElementById('app');
    if (!app) return;
    const collapsed = app.classList.toggle('sidebar-collapsed');
    localStorage.setItem('mnn_sidebar_collapsed', collapsed ? '1' : '0');
}

// ── Tema Warna: dikunci ke Merah (fitur pilih warna sudah dihapus) ──
function applyAccentTheme(theme) {
    document.documentElement.setAttribute('data-accent', 'red');
}

// ═══════════════════════════════════════════════════════════
// PROGRESS
// ═══════════════════════════════════════════════════════════
function updateProgressRing() {
    const total = totalVocab();
    const learned = STATE.learnedCards.size;
    const pct = total ? Math.round((learned / total) * 100) : 0;
    const fill = document.getElementById('progress-ring-fill');
    if (fill) fill.style.strokeDashoffset = String(88 - (88 * pct / 100));
    const pctEl = document.getElementById('progress-pct');
    if (pctEl) pctEl.textContent = pct + '%';

    const pbFill = document.getElementById('progress-bar-fill');
    if (pbFill) pbFill.style.width = pct + '%';
    const pbPct = document.getElementById('progress-bar-pct');
    if (pbPct) pbPct.textContent = pct + '%';
    const pbRing = document.getElementById('pb-ring-fill');
    if (pbRing) pbRing.style.strokeDashoffset = String(213.63 - (213.63 * pct / 100));
    const pbRingTx = document.getElementById('pb-ring-text');
    if (pbRingTx) pbRingTx.textContent = pct + '%';
    const pbSub = document.getElementById('progress-bar-sub');
    if (pbSub) pbSub.textContent = TF('dash.hafalanOf','{n} dari {t} kata dihafal',{n:learned,t:total.toLocaleString(MNN_I18N.locale())});
    // ── kartu angka dengan bar progres (tema baru) ──
    try {
        const nLes = (getLessons('book1').length || 0) + (getLessons('book2').length || 0);
        let doneLes = 0;
        ['book1', 'book2'].forEach(bk => getLessons(bk).forEach(l => {
            const n = l.vocab.filter(v => STATE.learnedCards.has(learnedKey(v))).length;
            if (l.vocab.length && n === l.vocab.length) doneLes++;
        }));
        let today = 0;
        try {
            const md = JSON.parse(localStorage.getItem('mnn_missions_v1') || 'null');
            if (md && md.date === new Date().toISOString().slice(0, 10)) {
                const m = (md.missions || []).find(x => x.type === 'vocab');
                if (m) today = Math.min(m.progress || 0, 10);
            }
        } catch (e) {}
        const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        const setB = (id, pc) => { const e = document.getElementById(id); if (e) e.style.width = Math.max(0, Math.min(100, pc)) + '%'; };
        setT('sn-les', doneLes); setT('sn-les-t', nLes);
        setT('sn-voc', learned); setT('sn-voc-t', total.toLocaleString(MNN_I18N.locale()));
        setT('sn-day', today);
        setB('sb-les', nLes ? doneLes / nLes * 100 : 0);
        setB('sb-voc', total ? learned / total * 100 : 0);
        setB('sb-day', today / 10 * 100);
    } catch (e) {}
    const statLearned = document.getElementById('stat-learned');
    if (statLearned) statLearned.textContent = learned;
    const statTotal = document.getElementById('stat-total');
    if (statTotal) statTotal.textContent = total.toLocaleString(MNN_I18N.locale());
}

// ═══════════════════════════════════════════════════════════
// FLASHCARD
// ═══════════════════════════════════════════════════════════
// ── Flashcard: difficulty-sorted vocab order ─────────────────────────
// STATE.fcOrder = array of indices ke lesson.vocab, urut easy→hard
// Tidak memutasi lesson.vocab sama sekali.

function getDiffScore(w) {
    var score = 0;
    if (w.kanji && w.kanji.trim())             score += 2; // ada kanji → lebih susah
    if (w.cat === 'verb')                       score += 2; // kata kerja
    if (w.cat === 'adj')                        score += 1; // kata sifat
    if ((w.kana || '').replace(/[〜～]/g,'').length > 6) score += 1; // kata panjang
    return score;
}

function initFCOrder(lesson) {
    if (!lesson || !lesson.vocab.length) return;
    // Buat array indeks lalu sort by difficulty score
    var indices = lesson.vocab.map(function(_, i){ return i; });
    indices.sort(function(a, b){ return getDiffScore(lesson.vocab[a]) - getDiffScore(lesson.vocab[b]); });
    STATE.fcOrder = indices;
    STATE.fcLessonId = lesson.id; // track agar re-sort saat ganti pelajaran
}

// Kembalikan vocab yang sudah di-sort (bukan lesson.vocab langsung)
// Aman karena ini array terpisah, tidak mengubah source data
function getFCVocab(lesson) {
    if (!lesson || !lesson.vocab.length) return [];
    // Re-init kalau lesson baru atau belum pernah di-init
    if (!STATE.fcOrder || STATE.fcLessonId !== lesson.id || STATE.fcOrder.length !== lesson.vocab.length) {
        initFCOrder(lesson);
    }
    return STATE.fcOrder.map(function(i){ return lesson.vocab[i]; });
}

function getDiffLabel(w) {
    var s = getDiffScore(w);
    if (s <= 1) return { label: T('common.easy','Mudah'), cls: 'diff-easy' };
    if (s <= 3) return { label: T('common.medium','Sedang'), cls: 'diff-med' };
    return { label: T('common.hard','Sulit'), cls: 'diff-hard' };
}
// ─────────────────────────────────────────────────────────────────────

function renderFlashcard() {
    const lesson = getCurrentLesson();
    if (!lesson || !lesson.vocab.length) return;
    const vocab = getFCVocab(lesson);   // sorted easy→hard, tidak mutasi lesson.vocab
    const idx = Math.min(STATE.currentCard, vocab.length - 1);
    const w = vocab[idx];
    STATE.isFlipped = false;

    // Update scene cat
    const scene = document.getElementById('flashcard-scene');
    if (scene) scene.setAttribute('data-cat', w.cat || 'noun');

    const flipper = document.getElementById('flashcard-flipper');
    if (flipper) flipper.classList.remove('is-flipped');

    // Category tag + difficulty badge
    const catTag = document.getElementById('card-cat-tag');
    if (catTag) {
        const catLabels = { noun: T('kotoba.cat.noun','Kata Benda'), verb: T('kotoba.cat.verb','Kata Kerja'), adj: T('kotoba.cat.adj','Kata Sifat') };
        const _wc = (w.cat === 'noun' || w.cat === 'verb' || w.cat === 'adj') ? w.cat : detectCat(w);
        catTag.textContent = catLabels[_wc] || '';
        catTag.style.display = catLabels[_wc] ? '' : 'none';   // jenis kata tak dikenal → label disembunyikan
        catTag.className = 'card-category-tag ' + (_wc === 'noun' ? 'tag-noun' : _wc === 'verb' ? 'tag-verb' : _wc === 'adj' ? 'tag-adj' : 'tag-other');
    }
    // [ADDITIVE] Difficulty badge — inject next to catTag, buat elemen jika belum ada
    var diffBadge = document.getElementById('card-diff-badge');
    if (!diffBadge && catTag && catTag.parentElement) {
        diffBadge = document.createElement('span');
        diffBadge.id = 'card-diff-badge';
        catTag.parentElement.insertBefore(diffBadge, catTag.nextSibling);
    }
    if (diffBadge) {
        var dl = getDiffLabel(w);
        diffBadge.textContent = dl.label;
        diffBadge.className = 'card-diff-badge ' + dl.cls;
    }

    // Top counter — format "N 転"
    const topCounter = document.getElementById('fc-top-counter');
    if (topCounter) topCounter.textContent = (idx + 1) + ' 転';

    // ── FRONT: main text (kanji or kana, with furigana) ──
    const mainText = document.getElementById('card-main-text');
    if (mainText) {
        if (w.kanji && w.kana && STATE.showFurigana) {
            mainText.innerHTML = `<ruby>${w.kanji}<rt>${w.kana}</rt></ruby>`;
        } else if (w.kanji) {
            mainText.textContent = w.kanji;
        } else {
            mainText.textContent = w.kana;
        }
    }

    // ── BACK: furigana (kana) + romaji ──
    const cbFuri = document.getElementById('cb-furigana');
    if (cbFuri) cbFuri.textContent = w.kanji ? w.kana : w.kana;

    const cbRomaji = document.getElementById('cb-romaji');
    if (cbRomaji) {
        cbRomaji.textContent = w.romaji || '';
        cbRomaji.style.display = w.romaji ? '' : 'none';
    }

    // ── BACK: arti Indonesia (bold biru) ──
    const cbArtiId = document.getElementById('cb-arti-id');
    if (cbArtiId) cbArtiId.textContent = vocabArti(w) || '—';

    // ── BACK: arti English (optional field w.en) ──
    const cbArtiEn = document.getElementById('cb-arti-en');
    if (cbArtiEn) {
        cbArtiEn.textContent = w.en || '';
        cbArtiEn.style.display = w.en ? '' : 'none';
    }

    // ── BACK: contoh kalimat (field w.ex atau auto-extract dari bunpou) ──
    const exData = getVocabExample(w, lesson);
    const isEmpty = !!(exData && exData.source === 'empty');
    const hasEx = !!(exData && exData.ex);
    const divider = document.getElementById('cb-divider');
    const exWrap = document.getElementById('cb-example-wrap');
    if (divider) divider.style.display = hasEx ? '' : 'none';
    if (exWrap) exWrap.style.display = hasEx ? '' : 'none';
    if (hasEx) {
        const exJp = document.getElementById('cb-ex-jp');
        const exRomaji = document.getElementById('cb-ex-romaji');
        const exId = document.getElementById('cb-ex-id');
        if (exJp) {
            exJp.textContent = exData.ex;
            // Placeholder — muted & italic
            exJp.style.color     = isEmpty ? 'var(--text-muted)' : '';
            exJp.style.fontStyle = isEmpty ? 'italic' : '';
            exJp.style.fontSize  = isEmpty ? '13px' : '';
        }
        if (exRomaji) { exRomaji.textContent = exData.ex_romaji || ''; exRomaji.style.display = exData.ex_romaji ? '' : 'none'; }
        if (exId) {
            const exText = (MNN_I18N.getLang() === 'en' && exData.ex_en) ? exData.ex_en : (exData.ex_id || '');
            exId.textContent = isEmpty ? '' : exText;
            exId.style.display = (exText && !isEmpty) ? '' : 'none';
        }

        // Tampilkan label sumber bunpou kalau contoh dari bunpou bab ini
        const exMeta = document.getElementById('cb-ex-meta');
        if (exMeta) {
            if (exData.source === 'bunpou' && exData.bunpouTitle) {
                exMeta.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg> Pola: ' + escHTML(exData.bunpouTitle);
                exMeta.style.display = '';
                exMeta.className = 'cb-ex-meta cb-ex-meta-bunpou';
            } else {
                exMeta.style.display = 'none';
            }
        }
    }

    // Known badge
    const key = learnedKey(w);
    const isLearned = STATE.learnedCards.has(key);
    const badge = document.getElementById('card-known-badge');
    if (badge) badge.style.display = isLearned ? 'block' : 'none';

    // Star button
    _updateStarBtn(w);

    updateLearnedButton();
}

function _updateStarBtn(w) { /* v25: tombol bintang dihapus dari kontrol Materi (duplikat "Tandai hafal") */ }

// [SENTENCE_ENGINE] Ganti tingkat kesulitan contoh kalimat
// Dipanggil dari tombol difficulty di flashcard
function setExDifficulty(diff) {
    if (!['easy','medium','hard'].includes(diff)) return;
    STATE.exDifficulty = diff;
    STATE.save();
    // Update tampilan tombol difficulty
    ['easy','medium','hard'].forEach(d => {
        const btn = document.getElementById('ex-diff-' + d);
        if (btn) btn.classList.toggle('active', d === diff);
    });
    // Re-render flashcard agar contoh kalimat diperbarui
    renderFlashcard();
}

function shuffleFlashcard() {
    const lesson = getCurrentLesson();
    if (!lesson || !lesson.vocab.length) return;
    // Fisher-Yates shuffle on indices, pick a random card that's not current
    const len = getFCVocab(lesson).length;
    if (len <= 1) return;
    let next;
    do { next = Math.floor(Math.random() * len); } while (next === STATE.currentCard);
    STATE.currentCard = next;
    renderFlashcard();
}

function flipCard() {
    STATE.isFlipped = !STATE.isFlipped;
    const flipper = document.getElementById('flashcard-flipper');
    if (flipper) flipper.classList.toggle('is-flipped', STATE.isFlipped);
}

function goNextCard() {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    STATE.currentCard = (STATE.currentCard + 1) % getFCVocab(lesson).length;
    renderFlashcard();
}

function goPrevCard() {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    STATE.currentCard = (STATE.currentCard - 1 + getFCVocab(lesson).length) % getFCVocab(lesson).length;
    renderFlashcard();
}

function updateLearnedButton() {
    const lesson = getCurrentLesson();
    if (!lesson || !lesson.vocab.length) return;
    const w = getFCVocab(lesson)[STATE.currentCard];
    const key = learnedKey(w);
    const isLearned = STATE.learnedCards.has(key);
    const btn = document.getElementById('btn-mark-learned');
    if (btn) {
        btn.innerHTML = fcxLearnInner(isLearned);
        btn.className = 'fcx-learn' + (isLearned ? ' is-learned' : '');
        btn.setAttribute('aria-pressed', isLearned ? 'true' : 'false');
    }
}

function toggleLearnedCard() {
    const lesson = getCurrentLesson();
    if (!lesson || !lesson.vocab.length) return;
    const w = getFCVocab(lesson)[STATE.currentCard];
    const key = learnedKey(w);
    if (STATE.learnedCards.has(key)) {
        STATE.learnedCards.delete(key);
    } else {
        STATE.learnedCards.add(key);
    }
    STATE.save();
    renderFlashcard();
    renderVocabList(document.getElementById('filter-input')?.value || '');
    updateProgressRing();
    renderChapterListHome();
    // FIX v2.6.2: Update vocab DB counter on dashboard in real-time
}

// ═══════════════════════════════════════════════════════════
// VOCAB LIST
// ═══════════════════════════════════════════════════════════
// [ADDITIVE] Filter "Sudah Hafal / Belum Hafal" untuk Materi > Kosakata.
// Session-only (gak disimpan ke STATE.save()) — data hafal-nya sendiri tetap
// STATE.learnedCards yang sudah ada & sinkron sama Flashcard.
let vocabMasteryFilter = 'all'; // 'all' | 'learned' | 'unlearned'
function setVocabMasteryFilter(mode) {
    vocabMasteryFilter = mode;
    document.querySelectorAll('#vocab-filter-chips .vocab-filter-chip').forEach(el => {
        el.classList.toggle('active', el.dataset.mode === mode);
    });
    renderVocabList(document.getElementById('filter-input')?.value || '');
}
function toggleVocabLearnedRow(key) {
    if (!STATE.learnedCards) STATE.learnedCards = new Set();
    if (STATE.learnedCards.has(key)) STATE.learnedCards.delete(key);
    else STATE.learnedCards.add(key);
    STATE.save();
    renderVocabList(document.getElementById('filter-input')?.value || '');
    renderFlashcard();
    updateProgressRing();
    renderChapterListHome();
}

function renderVocabList(filter) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const container = document.getElementById('vocab-list');
    if (!container) return;
    let list = lesson.vocab;
    if (filter) {
        const q = filter.toLowerCase();
        list = list.filter(v =>
            v.kana.includes(q) || v.arti.toLowerCase().includes(q) || (v.arti_en || '').toLowerCase().includes(q) ||
            (v.kanji && v.kanji.includes(q)) || (v.romaji && v.romaji.toLowerCase().includes(q))
        );
    }
    if (vocabMasteryFilter === 'learned') list = list.filter(v => STATE.learnedCards.has(learnedKey(v)));
    else if (vocabMasteryFilter === 'unlearned') list = list.filter(v => !STATE.learnedCards.has(learnedKey(v)));
    const cntEl = document.getElementById('vocab-count');
    if (cntEl) cntEl.textContent = TF('vocab.wordsCount','{n} kata',{n:list.length});
    container.innerHTML = list.map(v => {
        const key = learnedKey(v);
        const learned = STATE.learnedCards.has(key);
        const hasKanji = v.kanji && v.kanji.length > 0;
        const mainWord = hasKanji ? v.kanji : v.kana;
        const furigana  = (hasKanji && v.kana && STATE.showFurigana) ? v.kana : '';
        const sub = (STATE.showRomaji && v.romaji) ? v.romaji : '';
        return `<div class="kt-item${learned?' is-learned':''}">
          <div class="kt-w">
            ${furigana ? `<span class="kt-f">${escHTML(furigana)}</span>` : ''}
            <b class="kt-k">${escHTML(mainWord)}</b>
            ${sub ? `<span class="kt-r">${escHTML(sub)}</span>` : ''}
          </div>
          <div class="kt-m"><span>${escHTML(vocabArti(v))}</span></div>
          <div class="kt-a">
            <button type="button" class="kt-ck${learned?' on':''}" data-key="${escHTML(key)}"
              onclick="event.stopPropagation();toggleVocabLearnedRow(this.dataset.key)"
              aria-label="${learned?T('kotoba.unmark','Tandai belum hafal'):T('kotoba.mark','Tandai sudah hafal')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.4 4.4L19 7.4"/></svg></button>
          </div>
        </div>`;
    }).join('');
    if (!list.length) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('inbox')}</div><div class="empty-state-text">${T('vocab.noMatchFilter','Gak ada kosakata yang cocok dengan filter ini.')}</div></div>`;
    }
}

// ═══════════════════════════════════════════════════════════
// BUNPOU (GRAMMAR) — with Reibun + Per-bunpou Mini Renshu
// ═══════════════════════════════════════════════════════════

// Extract reibun (例) entries from a bunpou.p text
// Support: "例:" / "例文:" (bab 26-50) AND "Contoh:" (bab 1-25)
function extractReibun(text) {
    const items = [];
    const lines = text.split('\n');
    lines.forEach(line => {
        // Match 例: / 例文: (bab 26-50), Contoh: (bab 1-25), dan Example: (versi Inggris/p_en)
        const m = line.match(/^(?:例文?[:：]|Contoh[:：]|Example[:：])\s*(.*)/);
        if (!m) return;
        let raw = m[1].trim();
        if (!raw || raw.length < 3) return;

        // Dialog multi-baris: ambil hanya baris pertama
        raw = raw.split('\\n')[0].trim();

        // Extract terjemahan: cari paren berisi huruf Latin (bukan furigana)
        // Cek dari BELAKANG karena terjemahan biasanya di akhir kalimat
        const _allParens = [...raw.matchAll(/[（(]([^)）]{2,})[)）]/g)].map(m => m[1].trim());
        const arti = _allParens.reverse().find(p => /[a-zA-Z]/.test(p)) || '';

        // Bersihkan: hapus terjemahan, furigana gaya [kanji][hira], ruby notation
        let jp = raw
            .replace(/[（(][^)）]*[)）]/g, '')
            .replace(/[\u4e00-\u9faf]+\[[\u3040-\u30ff]+\]/g,
                m2 => m2.replace(/\[[\u3040-\u30ff]+\]/g, ''))  // 雪[ゆき] → 雪
            .replace(/\[.*?\]/g, '')
            .trim()
            .replace(/。+$/, '').trim();

        if (!jp || jp.length < 2) return;

        items.push({ jp, arti });
    });
    return items;
}



// ═══════════════════════════════════════════════════════════
// FURIGANA UNTUK JUDUL GRAMMAR (BUNPOU TITLE)
// Algoritma kiri-ke-kanan: cari match terpanjang di posisi
// paling kiri agar tidak terjadi double-nesting ruby tag.
// ═══════════════════════════════════════════════════════════
// ── Glosarium token pola grammar — dipakai buat pecah judul Bunpou jadi
// chip "token = arti" di section Struktur. Cuma token yang dikenali yang
// dikasih gloss; token yang gak ada di kamus tetap ditampilkan apa adanya
// (gak ada tebak-tebakan/klaim yang salah).
const GRAMMAR_GLOSS = {
    'S':'Subjek', 'KTB':'Kata Tunjuk Benda', 'Org':'Orang', 'Ket.Tempat':'Keterangan Tempat',
    'KB':'Kata Benda', 'KB1':'Kata Benda 1', 'KB2':'Kata Benda 2', 'KB3':'Kata Benda 3',
    'KS':'Kata Sifat', 'KSい':'Kata Sifat -i', 'KSな':'Kata Sifat -na',
    'KK':'Kata Kerja', 'KK1':'Kata Kerja 1', 'KK2':'Kata Kerja 2',
    'Kalimat':'Kalimat', 'Bilangan':'Bilangan',
    'です':'Penutup Positif', 'ですか':'Penutup Tanya', 'ます':'Penutup Sopan',
    'ではありません':'Penutup Negatif', 'じゃありません':'Penutup Negatif (informal)',
    'は':'Partikel Topik (dibaca "wa")', 'が':'Partikel Subjek', 'を':'Partikel Objek (dibaca "o")',
    'に':'Partikel Tujuan/Waktu', 'で':'Partikel Tempat/Alat', 'と':'Partikel Dan/Bersama',
    'も':'Partikel Juga', 'の':'Partikel Kepemilikan', 'か':'Partikel Tanya',
    'から':'Partikel Dari', 'まで':'Partikel Sampai', 'へ':'Partikel Arah (dibaca "e")',
    'より':'Partikel Perbandingan', 'でも':'Partikel Meskipun', 'なら':'Partikel Kalau',
};
const GRAMMAR_GLOSS_EN = {
    'S':'Subject', 'Dem':'Demonstrative', 'N':'Noun', 'N1':'Noun 1', 'N2':'Noun 2', 'N3':'Noun 3',
    'Adj':'Adjective', 'い-Adj':'i-Adjective', 'な-Adj':'na-Adjective', 'V':'Verb', 'V1':'Verb 1', 'V2':'Verb 2',
    'KTB':'Demonstrative', 'Org':'Person', 'Ket.Tempat':'Place Marker',
    'KB':'Noun', 'KB1':'Noun 1', 'KB2':'Noun 2', 'KB3':'Noun 3',
    'KS':'Adjective', 'KSい':'i-Adjective', 'KSな':'na-Adjective',
    'KK':'Verb', 'KK1':'Verb 1', 'KK2':'Verb 2',
    'Kalimat':'Sentence', 'Bilangan':'Number',
    'です':'Positive ending', 'ですか':'Question ending', 'ます':'Polite ending',
    'ではありません':'Negative ending', 'じゃありません':'Negative ending (informal)',
    'は':'Topic particle (read "wa")', 'が':'Subject particle', 'を':'Object particle (read "o")',
    'に':'Time/Destination particle', 'で':'Place/Tool particle', 'と':'And/With particle',
    'も':'Also particle', 'の':'Possessive particle', 'か':'Question particle',
    'から':'From particle', 'まで':'Until particle', 'へ':'Direction particle (read "e")',
    'より':'Comparison particle', 'でも':'Even though particle', 'なら':'If particle',
};
// English display title for a grammar point (the original title stays the key for logic / validator)
function bunpouTitleDisp(b) {
    const t = (b && b.title) || '';
    try {
        if (MNN_I18N.getLang() === 'en') return window.convertNotation(window.BUNPOU_TITLE_EN && window.BUNPOU_TITLE_EN[t] ? window.BUNPOU_TITLE_EN[t] : t);
    } catch (e) {}
    return t;
}
function buildStrukturChips(title) {
    const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const glossDict = (MNN_I18N.getLang() === 'en') ? GRAMMAR_GLOSS_EN : GRAMMAR_GLOSS;
    const cleaned = (title || '').replace(/[（(][^)）]*[)）]/g, ' ');
    let tokens = [...new Set(cleaned.split(/[\s/／・]+/).map(t => t.trim()).filter(Boolean))];
    // English edition: only show symbols / Japanese tokens (plain English words in a title need no gloss chip)
    if (MNN_I18N.getLang() === 'en') tokens = tokens.filter(t => glossDict[t] || /[ぁ-んァ-ン一-龥〜]/.test(t) || /^(S|N\d?|V\d?|Adj|い-Adj|な-Adj|Dem)$/.test(t));
    tokens = tokens.slice(0, 6);
    if (tokens.length < 2) return '';
    return `<div class="struktur-chips">${tokens.map(tok => {
        const gloss = glossDict[tok];
        return `<span class="struktur-chip">${esc(tok)}${gloss ? ` <span class="struktur-chip-gloss">= ${esc(gloss)}</span>` : ''}</span>`;
    }).join('')}</div>`;
}

// ── Line-icon library (feather-style, sama bahasa visual dengan icon Buku I/II
// di dashboard) — dipakai buat ganti emoji jadi ikon line di flow Materi/Bunpou/Renshu.
const ICONS = {
    clock:    '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    target:   '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    bookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    book:     '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    edit:     '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    layers:   '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    list:     '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    repeat:   '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    link:     '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    image:    '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    moreH:    '<circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/>',
    helpCircle: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    star:     '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    zap:      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    moon:     '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    crown:    '<path d="M2 20h20l-2-9-5 4-3-7-3 7-5-4z"/>',
    award:    '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
    flag:     '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    cap:      '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/>',
    checkSquare: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    puzzle: '<path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77a.98.98 0 0 1 .837-.276c.47.07.802.48.968.925a2.501 2.501 0 1 0 3.214-3.214c-.446-.166-.855-.497-.925-.968a.979.979 0 0 1 .276-.837l1.611-1.611a2.402 2.402 0 0 1 1.704-.706c.617 0 1.234.235 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02z"/>',
    sparkles: '<path d="M12 3v4M12 17v4M5 12H3M21 12h-2M7.05 7.05 5.64 5.64M18.36 18.36l-1.41-1.41M7.05 16.95l-1.41 1.41M18.36 5.64l-1.41 1.41"/><circle cx="12" cy="12" r="3"/>',
    gamepad: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="13" r="1" fill="currentColor"/><circle cx="18" cy="11" r="1" fill="currentColor"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    snowflake: '<line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M5 4H3a2 2 0 0 0 0 4h2M19 4h2a2 2 0 0 1 0 4h-2"/>',
    tag: '<path d="M20.59 13.41 13.42 20.6a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/>',
    landmark: '<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12,2 21,9 3,9"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3 1.5-1.826 3.5-2.5 3.5-2.5z"/>',
    percent: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    checkbadge: '<circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    sprout: '<path d="M12 22V12M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 12C12 8 9 5 5 5c0 4 3 7 7 7z"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    palette: '<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c1.4 0 2-1.2 2-2 0-.5-.2-1-.5-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17c2.8 0 5-2.2 5-5 0-5.5-4.9-9.5-10-9.5z"/><circle cx="7" cy="10" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="14" cy="7" r="1.2" fill="currentColor"/><circle cx="17" cy="10" r="1.2" fill="currentColor"/>',
    lock: '<rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    user:     '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    messageSquare: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 8 10 8a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>',
    copyIcon: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
};
// ── v25: komponen kontrol flashcard (fcx) + ikon kecil untuk Quiz/Kanji ──
const FCX_SVG = {
  prev:'<path d="m15 6-6 6 6 6"/>', next:'<path d="m9 6 6 6-6 6"/>',
  shuffle:'<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="m4 4 5 5"/>',
  voice:'<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M18.4 5.8a8.8 8.8 0 0 1 0 12.4"/>',
  review:'<path d="M3.6 12a8.4 8.4 0 1 0 2.5-6L3.6 8.5"/><path d="M3.6 3.8v4.7h4.7"/><path d="M12 8v4.4l3 1.8"/>',
  save:'<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-3.8L6 20V5a1 1 0 0 1 1-1z"/>',
  mark:'<path d="m6.5 12.4 3.6 3.6 7.4-7.8"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  check:'<path d="m5 12.6 4.4 4.4L19 7.4"/>',
  chev:'<path d="m6 9 6 6 6-6"/>',
  flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>',
};
function fcxSvg(n, fill, sw) {
  return `<svg viewBox="0 0 24 24" fill="${fill||'none'}" stroke="currentColor" stroke-width="${sw||1.9}" stroke-linecap="round" stroke-linejoin="round">${FCX_SVG[n]||''}</svg>`;
}
function fcxLearnInner(on) {
  return `<span class="fcx-box">${fcxSvg('mark')}</span><span class="fcx-lt">${on ? T('fcx.done','Sudah hafal') : T('fcx.mark','Tandai hafal')}</span>`;
}
// o: { prev, next, tools:[{fn, ic, label, aria, id, on}], learn:{fn, on, id} }
function fcxHTML(o) {
  return `<div class="fcx">
    <div class="fcx-nav">
      <button class="fcx-prev" onclick="${o.prev}" aria-label="${T('kotoba.prev','Sebelumnya')}">${fcxSvg('prev')}<span>${T('kotoba.prev','Sebelumnya')}</span></button>
      <button class="fcx-next" onclick="${o.next}" aria-label="${T('kotoba.next','Berikutnya')}"><span>${T('kotoba.next','Berikutnya')}</span>${fcxSvg('next')}</button>
    </div>
    <div class="fcx-tools">
      ${o.tools.map(t => `<button class="fcx-tool${t.on?' on':''}"${t.id?` id="${t.id}"`:''} onclick="${t.fn}" aria-label="${t.aria||t.label}" aria-pressed="${t.on?'true':'false'}">${fcxSvg(t.ic, t.on?'currentColor':'none')}<span>${t.label}</span></button>`).join('')}
    </div>
    <button class="fcx-learn${o.learn.on?' is-learned':''}"${o.learn.id?` id="${o.learn.id}"`:''} onclick="${o.learn.fn}" aria-pressed="${o.learn.on?'true':'false'}">${fcxLearnInner(o.learn.on)}</button>
  </div>`;
}

function icon(name, size, strokeWidth) {
    size = size || 18; strokeWidth = strokeWidth || 2;
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" style="width:${size}px;height:${size}px;display:block;flex-shrink:0">${ICONS[name] || ''}</svg>`;
}


// ═══ v26: bacaan kontekstual (何, angka+人, tanggal) & furigana per-segmen yang sadar konteks ═══
function furiExtra(ruby) {
    const out = [];
    // 何 + pencacah/kata benda → なん (BUKAN なに)
    const nan = {
        '曜日':'ようび','人':'にん','階':'がい','年':'ねん','番':'ばん','本':'ぼん','枚':'まい','冊':'さつ','台':'だい',
        '個':'こ','回':'かい','杯':'ばい','匹':'びき','歳':'さい','才':'さい','時':'じ','時間':'じかん','分':'ぷん',
        '月':'がつ','日':'にち','号':'ごう','点':'てん','度':'ど','円':'えん','週間':'しゅうかん','週':'しゅう',
        '羽':'わ','頭':'とう','足':'そく','着':'ちゃく','軒':'けん','件':'けん','倍':'ばい','号室':'ごうしつ',
        '雑誌':'ざっし','ヶ月':'かげつ','か月':'かげつ','カ月':'かげつ'
    };
    Object.keys(nan).forEach(k => out.push(['何'+k, ruby('何'+k, 'なん'+nan[k])]));
    out.push(['何語', ruby('何語','なにご')], ['何色', ruby('何色','なにいろ')], ['何人家族', ruby('何人','なんにん')+ruby('家族','かぞく')]);
    // angka + 人
    const nin = {'三':'さん','四':'よ','五':'ご','六':'ろく','七':'なな','八':'はち','九':'きゅう','十':'じゅう','3':'さん','4':'よ','5':'ご','6':'ろく','7':'なな','8':'はち','9':'きゅう','10':'じゅう'};
    Object.keys(nin).forEach(k => out.push([k+'人', ruby(k+'人', nin[k]+'にん')]));
    // tanggal
    const dt = {'二日':'ふつか','三日':'みっか','四日':'よっか','五日':'いつか','六日':'むいか','七日':'なのか','八日':'ようか','九日':'ここのか','十日':'とおか','二十日':'はつか','一日中':'いちにちじゅう'};
    Object.keys(dt).forEach(k => out.push([k, ruby(k, dt[k])]));
    out.push(['曜日', ruby('曜日','ようび')]);
    return out;
}

// Furigana untuk teks yang dipotong-potong (soal isian, susun kata): bacaan dihitung dari
// KALIMAT UTUH lalu dipotong, sehingga konteks (mis. 何の→なん) tidak hilang.
// cuts = indeks karakter tempat teks dipisah. Mengembalikan array HTML (cuts.length+1 bagian).
function furiSplitHTML(full, cuts) {
    const html = addFuriganaToText(full);
    const out = ['']; let ci = 0, n = 0;
    const re = /<span class="furi-paren">（[^）]*）<\/span>|&(?:amp|lt|gt);|[\s\S]/g;
    let m;
    while ((m = re.exec(html))) {
        const t = m[0];
        if (t.charAt(0) === '<') { out[out.length-1] += t; continue; }
        while (ci < cuts.length && n === cuts[ci]) { out.push(''); ci++; }
        out[out.length-1] += t; n++;
    }
    while (ci < cuts.length) { out.push(''); ci++; }
    return out;
}

function addFuriganaToGrammarTitle(rawTitle) {
    const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const ruby = (k, r) => `${esc(k)}<span class="furi-paren">（${esc(r)}）</span>`;

    // MAP: pola (string) → hasil HTML. Urutan tidak kritis karena
    // algoritma memilih match terpanjang di setiap posisi.
    const MAP = [
        ...furiExtra(ruby),
        // ── Kata khusus dengan furigana ganda ────────────────────
        ['何歳（おいくつ）',      ruby('何歳','なんさい・おいくつ')],
        // ── Kata Kerja + okurigana (terpanjang duluan) ───────────
        ['伝えていただけませんか', ruby('伝','つた')+'えていただけませんか'],
        ['書いてあります',        ruby('書','か')+'いてあります'],
        ['忘れました',           ruby('忘','わす')+'れました'],
        ['知っていますか',        ruby('知','し')+'っていますか'],
        ['思っています',         ruby('思','おも')+'っています'],
        ['言っていました',        ruby('言','い')+'っていました'],
        ['散歩します',           ruby('散歩','さんぽ')+'します'],
        ['終わります',           ruby('終','お')+'わります'],
        ['曲がります',           ruby('曲','ま')+'がります'],
        ['聞こえます',           ruby('聞','き')+'こえます'],
        ['思います',             ruby('思','おも')+'います'],
        ['言いました',           ruby('言','い')+'いました'],
        ['走ります',             ruby('走','はし')+'ります'],
        ['帰ります',             ruby('帰','かえ')+'ります'],
        ['歩きます',             ruby('歩','ある')+'きます'],
        ['渡ります',             ruby('渡','わた')+'ります'],
        ['乗ります',             ruby('乗','の')+'ります'],
        ['登ります',             ruby('登','のぼ')+'ります'],
        ['降ります',             ruby('降','お')+'ります'],
        ['座ります',             ruby('座','すわ')+'ります'],
        ['着きます',             ruby('着','つ')+'きます'],
        ['借ります',             ruby('借','か')+'ります'],
        ['習います',             ruby('習','なら')+'います'],
        ['行きます',             ruby('行','い')+'きます'],
        ['来ます',               ruby('来','き')+'ます'],
        ['見えます',             ruby('見','み')+'えます'],
        ['教えます',             ruby('教','おし')+'えます'],
        ['貸します',             ruby('貸','か')+'します'],
        ['出ます',               ruby('出','で')+'ます'],
        ['入ります',             ruby('入','はい')+'ります'],
        ['読みます',             ruby('読','よ')+'みます'],
        ['欲しいです',           ruby('欲','ほ')+'しいです'],
        ['寂しい',               ruby('寂','さび')+'しい'],
        // ── Istilah tata bahasa & kata benda ─────────────────────
        ['可能形',               ruby('可能形','かのうけい')],
        ['意向形',               ruby('意向形','いこうけい')],
        ['謙譲語',               ruby('謙譲語','けんじょうご')],
        ['受身形',               ruby('受身形','うけみけい')],
        ['使役形',               ruby('使役形','しえきけい')],
        ['命令形',               ruby('命令形','めいれいけい')],
        ['禁止形',               ruby('禁止形','きんしけい')],
        ['疑問詞',               ruby('疑問詞','ぎもんし')],
        ['自動詞',               ruby('自動詞','じどうし')],
        ['他動詞',               ruby('他動詞','たどうし')],
        ['何歳',                 ruby('何歳','なんさい')],
        ['何か',                 ruby('何','なに')+'か'],
        ['誰か',                 ruby('誰','だれ')+'か'],
        ['誰の',                 ruby('誰','だれ')+'の'],
        ['趣味',                 ruby('趣味','しゅみ')],
        ['時間',                 ruby('時間','じかん')],
        ['約束',                 ruby('約束','やくそく')],
        ['用事',                 ruby('用事','ようじ')],
        ['意味',                 ruby('意味','いみ')],
        ['予定',                 ruby('予定','よてい')],
        ['安心',                 ruby('安心','あんしん')],
        ['場合',                 ruby('場合','ばあい')],
        ['目上',                 ruby('目上','めうえ')],
        ['目下',                 ruby('目下','めした')],
        ['中で',                 ruby('中','なか')+'で'],
        ['人が',                 ruby('人','ひと')+'が'],
        ['人に',                 ruby('人','ひと')+'に'],
        ['私が',                 ruby('私','わたし')+'が'],
        ['私に',                 ruby('私','わたし')+'に'],
        ['私は',                 ruby('私','わたし')+'は'],
        ['何ですか',             ruby('何','なん')+'ですか'],
        ['何/どこ',              ruby('何','なに')+'/どこ'],
        ['何',                   ruby('何','なに')],
        ['誰',                   ruby('誰','だれ')],
        ['等',                   ruby('等','など')],
        ['回',                   ruby('回','かい')],
    ];

    // Algoritma kiri-ke-kanan: pilih match terpanjang di posisi terkiri
    let result = '';
    let pos = 0;
    while (pos < rawTitle.length) {
        let bestIdx = rawTitle.length, bestLen = 0, bestTo = '';
        for (const [from, to] of MAP) {
            const idx = rawTitle.indexOf(from, pos);
            if (idx === -1) continue;
            // Pilih match yang lebih kiri; jika sama posisi, pilih yang lebih panjang
            if (idx < bestIdx || (idx === bestIdx && from.length > bestLen)) {
                bestIdx = idx; bestLen = from.length; bestTo = to;
            }
        }
        if (bestLen === 0) {
            // Tidak ada match lagi — sisa string
            result += esc(rawTitle.slice(pos));
            break;
        }
        // Teks sebelum match → escape
        result += esc(rawTitle.slice(pos, bestIdx));
        // Match → ruby HTML (sudah di-escape di dalam MAP)
        result += bestTo;
        pos = bestIdx + bestLen;
    }
    return result;
}

// ═══════════════════════════════════════════════════════════
// FURIGANA UNTUK TEKS BUNPOU (PENJELASAN, CONTOH, FUNGSI)
// Fungsi umum: menambahkan furigana ke teks bebas (bukan hanya judul)
// ═══════════════════════════════════════════════════════════
function addFuriganaToText(rawText) {
    const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const ruby = (k, r) => `${esc(k)}<span class="furi-paren">（${esc(r)}）</span>`;

    // MAP komprehensif: kanji → furigana
    // Urutan: kata majemuk/panjang LEBIH DULU supaya tidak tertimpa kata pendek
    const MAP = [
        ...furiExtra(ruby),
        // ── Kata majemuk khusus ──────────────────────────────────
        ['使用禁止',      ruby('使用禁止','しようきんし')],
        ['携帯電話',      ruby('携帯電話','けいたいでんわ')],
        ['上野公園',      ruby('上野公園','うえのこうえん')],
        ['大阪城',        ruby('大阪城','おおさかじょう')],
        ['東京駅',        ruby('東京駅','とうきょうえき')],
        ['水曜日',        ruby('水曜日','すいようび')],
        ['金曜日',        ruby('金曜日','きんようび')],
        ['月曜日',        ruby('月曜日','げつようび')],
        ['木曜日',        ruby('木曜日','もくようび')],
        ['火曜日',        ruby('火曜日','かようび')],
        ['土曜日',        ruby('土曜日','どようび')],
        ['日曜日',        ruby('日曜日','にちようび')],
        ['新幹線',        ruby('新幹線','しんかんせん')],
        ['図書館',        ruby('図書館','としょかん')],
        ['会議室',        ruby('会議室','かいぎしつ')],
        ['事務所',        ruby('事務所','じむしょ')],
        ['市役所',        ruby('市役所','しやくしょ')],
        ['申し訳',        ruby('申し訳','もうしわけ')],
        ['日本語',        ruby('日本語','にほんご')],
        ['日本人',        ruby('日本人','にほんじん')],
        ['日本',          ruby('日本','にほん')],
        ['東京',          ruby('東京','とうきょう')],
        ['大丈夫',        ruby('大丈夫','だいじょうぶ')],
        ['大人',          ruby('大人','おとな')],
        ['友達',          ruby('友達','ともだち')],
        ['両親',          ruby('両親','りょうしん')],
        ['子供',          ruby('子供','こども')],
        ['彼女',          ruby('彼女','かのじょ')],
        ['恋人',          ruby('恋人','こいびと')],
        ['先生',          ruby('先生','せんせい')],
        ['社員',          ruby('社員','しゃいん')],
        ['社長',          ruby('社長','しゃちょう')],
        ['部長',          ruby('部長','ぶちょう')],
        ['田中',          ruby('田中','たなか')],
        ['学校',          ruby('学校','がっこう')],
        ['学生',          ruby('学生','がくせい')],
        ['教室',          ruby('教室','きょうしつ')],
        ['会社',          ruby('会社','かいしゃ')],
        ['病院',          ruby('病院','びょういん')],
        ['受付',          ruby('受付','うけつけ')],
        ['一緒に',        ruby('一緒','いっしょ')+'に'],
        ['一番',          ruby('一番','いちばん')],
        ['一回でも',      ruby('一回','いっかい')+'でも'],
        ['一回',          ruby('一回','いっかい')],
        ['仕事',          ruby('仕事','しごと')],
        ['勉強',          ruby('勉強','べんきょう')],
        ['漢字',          ruby('漢字','かんじ')],
        ['英語',          ruby('英語','えいご')],
        ['書道',          ruby('書道','しょどう')],
        ['読書',          ruby('読書','どくしょ')],
        ['音楽',          ruby('音楽','おんがく')],
        ['映画',          ruby('映画','えいが')],
        ['運動',          ruby('運動','うんどう')],
        ['旅行',          ruby('旅行','りょこう')],
        ['散歩',          ruby('散歩','さんぽ')],
        ['料理',          ruby('料理','りょうり')],
        ['食事',          ruby('食事','しょくじ')],
        ['買い物',        ruby('買','か')+'い'+ruby('物','もの')],
        ['入院',          ruby('入院','にゅういん')],
        ['出張',          ruby('出張','しゅっちょう')],
        ['準備',          ruby('準備','じゅんび')],
        ['連絡',          ruby('連絡','れんらく')],
        ['相談',          ruby('相談','そうだん')],
        ['予約',          ruby('予約','よやく')],
        ['予定',          ruby('予定','よてい')],
        ['約束',          ruby('約束','やくそく')],
        ['趣味',          ruby('趣味','しゅみ')],
        ['用事',          ruby('用事','ようじ')],
        ['用意',          ruby('用意','ようい')],
        ['意味',          ruby('意味','いみ')],
        ['言葉',          ruby('言葉','ことば')],
        ['説明',          ruby('説明','せつめい')],
        ['書類',          ruby('書類','しょるい')],
        ['道具',          ruby('道具','どうぐ')],
        ['信号',          ruby('信号','しんごう')],
        ['場合',          ruby('場合','ばあい')],
        ['事故',          ruby('事故','じこ')],
        ['安心',          ruby('安心','あんしん')],
        ['便利',          ruby('便利','べんり')],
        ['簡単',          ruby('簡単','かんたん')],
        ['特別',          ruby('特別','とくべつ')],
        ['有名',          ruby('有名','ゆうめい')],
        ['上手',          ruby('上手','じょうず')],
        ['親切',          ruby('親切','しんせつ')],
        ['元気',          ruby('元気','げんき')],
        ['健康',          ruby('健康','けんこう')],
        ['暗記',          ruby('暗記','あんき')],
        ['全部',          ruby('全部','ぜんぶ')],
        ['性格',          ruby('性格','せいかく')],
        ['独身',          ruby('独身','どくしん')],
        ['結婚',          ruby('結婚','けっこん')],
        ['景色',          ruby('景色','けしき')],
        ['他動詞',        ruby('他動詞','たどうし')],
        ['自動詞',        ruby('自動詞','じどうし')],
        ['受身',          ruby('受身','うけみ')],
        ['目上',          ruby('目上','めうえ')],
        ['目下',          ruby('目下','めした')],
        ['時間',          ruby('時間','じかん')],
        ['今日',          ruby('今日','きょう')],
        ['今朝',          ruby('今朝','けさ')],
        ['昨日',          ruby('昨日','きのう')],
        ['明日',          ruby('明日','あした')],
        ['先月',          ruby('先月','せんげつ')],
        ['来月',          ruby('来月','らいげつ')],
        ['毎日',          ruby('毎日','まいにち')],
        ['毎朝',          ruby('毎朝','まいあさ')],
        ['毎晩',          ruby('毎晩','まいばん')],
        ['午後',          ruby('午後','ごご')],
        ['午前',          ruby('午前','ごぜん')],
        ['夕飯',          ruby('夕飯','ゆうはん')],
        ['電車',          ruby('電車','でんしゃ')],
        ['電話',          ruby('電話','でんわ')],
        ['鉛筆',          ruby('鉛筆','えんぴつ')],
        ['野菜',          ruby('野菜','やさい')],
        ['果物',          ruby('果物','くだもの')],
        ['携帯',          ruby('携帯','けいたい')],
        ['歩道',          ruby('歩道','ほどう')],
        ['部屋',          ruby('部屋','へや')],
        ['公園',          ruby('公園','こうえん')],
        ['図書',          ruby('図書','としょ')],
        ['中部',          ruby('中部','ちゅうぶ')],
        // ── Kata Kerja (verb forms) ───────────────────────────────
        ['食べます',      ruby('食','た')+'べます'],
        ['食べました',    ruby('食','た')+'べました'],
        ['食べません',    ruby('食','た')+'べません'],
        ['食べたい',      ruby('食','た')+'べたい'],
        ['食べる',        ruby('食','た')+'べる'],
        ['食べ',          ruby('食','た')+'べ'],
        ['飲みます',      ruby('飲','の')+'みます'],
        ['飲まない',      ruby('飲','の')+'まない'],
        ['飲む',          ruby('飲','の')+'む'],
        ['行きます',      ruby('行','い')+'きます'],
        ['行きました',    ruby('行','い')+'きました'],
        ['行きません',    ruby('行','い')+'きません'],
        ['行きたい',      ruby('行','い')+'きたい'],
        ['行かない',      ruby('行','い')+'かない'],
        ['行く',          ruby('行','い')+'く'],
        ['来ます',        ruby('来','き')+'ます'],
        ['来ました',      ruby('来','き')+'ました'],
        ['来ない',        ruby('来','こ')+'ない'],
        ['来て',          ruby('来','き')+'て'],
        ['来ると',        ruby('来','く')+'ると'],
        ['来る',          ruby('来','く')+'る'],
        ['見ます',        ruby('見','み')+'ます'],
        ['見ません',      ruby('見','み')+'ません'],
        ['見えます',      ruby('見','み')+'えます'],
        ['見せる',        ruby('見','み')+'せる'],
        ['見せない',      ruby('見','み')+'せない'],
        ['読みます',      ruby('読','よ')+'みます'],
        ['読む',          ruby('読','よ')+'む'],
        ['書きます',      ruby('書','か')+'きます'],
        ['書いた',        ruby('書','か')+'いた'],
        ['書いて',        ruby('書','か')+'いて'],
        ['書く',          ruby('書','か')+'く'],
        ['書けます',      ruby('書','か')+'けます'],
        ['話して',        ruby('話','はな')+'して'],
        ['話している',    ruby('話','はな')+'している'],
        ['聞きます',      ruby('聞','き')+'きます'],
        ['聞かない',      ruby('聞','き')+'かない'],
        ['聞く',          ruby('聞','き')+'く'],
        ['起きます',      ruby('起','お')+'きます'],
        ['起きました',    ruby('起','お')+'きました'],
        ['起きない',      ruby('起','お')+'きない'],
        ['起きる',        ruby('起','お')+'きる'],
        ['起きて',        ruby('起','お')+'きて'],
        ['帰ります',      ruby('帰','かえ')+'ります'],
        ['帰りましょ',    ruby('帰','かえ')+'りましょ'],
        ['帰ると',        ruby('帰','かえ')+'ると'],
        ['出かけます',    ruby('出','で')+'かけます'],
        ['出かけません',  ruby('出','で')+'かけません'],
        ['出ます',        ruby('出','で')+'ます'],
        ['出して',        ruby('出','だ')+'して'],
        ['出来ます',      ruby('出来','でき')+'ます'],
        ['出来た',        ruby('出来','でき')+'た'],
        ['出来なくても',  ruby('出来','でき')+'なくても'],
        ['歩きます',      ruby('歩','ある')+'きます'],
        ['歩いて',        ruby('歩','ある')+'いて'],
        ['走ります',      ruby('走','はし')+'ります'],
        ['降ります',      ruby('降','お')+'ります'],
        ['降ったら',      ruby('降','ふ')+'ったら'],
        ['乗ります',      ruby('乗','の')+'ります'],
        ['渡ると',        ruby('渡','わた')+'ると'],
        ['曲がります',    ruby('曲','ま')+'がります'],
        ['着きます',      ruby('着','つ')+'きます'],
        ['座ってもいい',  ruby('座','すわ')+'ってもいい'],
        ['座ってはいけ',  ruby('座','すわ')+'ってはいけ'],
        ['座って',        ruby('座','すわ')+'って'],
        ['立ちます',      ruby('立','た')+'ちます'],
        ['立たない',      ruby('立','た')+'たない'],
        ['立つ',          ruby('立','た')+'つ'],
        ['入ります',      ruby('入','はい')+'ります'],
        ['入らないで',    ruby('入','はい')+'らないで'],
        ['借ります',      ruby('借','か')+'ります'],
        ['借りて',        ruby('借','か')+'りて'],
        ['借りた',        ruby('借','か')+'りた'],
        ['借りない',      ruby('借','か')+'りない'],
        ['借りる',        ruby('借','か')+'りる'],
        ['貸します',      ruby('貸','か')+'します'],
        ['習います',      ruby('習','なら')+'います'],
        ['教えます',      ruby('教','おし')+'えます'],
        ['覚えます',      ruby('覚','おぼ')+'えます'],
        ['覚えた',        ruby('覚','おぼ')+'えた'],
        ['覚えない',      ruby('覚','おぼ')+'えない'],
        ['覚えて',        ruby('覚','おぼ')+'えて'],
        ['覚える',        ruby('覚','おぼ')+'える'],
        ['忘れない',      ruby('忘','わす')+'れない'],
        ['忘れる',        ruby('忘','わす')+'れる'],
        ['忘れました',    ruby('忘','わす')+'れました'],
        ['知っています',  ruby('知','し')+'っています'],
        ['知っていますか',ruby('知','し')+'っていますか'],
        ['思います',      ruby('思','おも')+'います'],
        ['思っています',  ruby('思','おも')+'っています'],
        ['言いました',    ruby('言','い')+'いました'],
        ['言います',      ruby('言','い')+'います'],
        ['言葉',          ruby('言葉','ことば')],
        ['呼ばない',      ruby('呼','よ')+'ばない'],
        ['呼ぶ',          ruby('呼','よ')+'ぶ'],
        ['待たない',      ruby('待','ま')+'たない'],
        ['待つ',          ruby('待','ま')+'つ'],
        ['持ちます',      ruby('持','も')+'ちます'],
        ['使います',      ruby('使','つか')+'います'],
        ['働く',          ruby('働','はたら')+'く'],
        ['泳がない',      ruby('泳','およ')+'がない'],
        ['泳ぐ',          ruby('泳','およ')+'ぐ'],
        ['浴びます',      ruby('浴','あ')+'びます'],
        ['浴びない',      ruby('浴','あ')+'びない'],
        ['浴びる',        ruby('浴','あ')+'びる'],
        ['浴びて',        ruby('浴','あ')+'びて'],
        ['浴びた',        ruby('浴','あ')+'びた'],
        ['寝ない',        ruby('寝','ね')+'ない'],
        ['寝る',          ruby('寝','ね')+'る'],
        ['寝坊',          ruby('寝坊','ねぼう')],
        ['泊まる',        ruby('泊','と')+'まる'],
        ['洗って',        ruby('洗','あら')+'って'],
        ['洗いましょ',    ruby('洗','あら')+'いましょ'],
        ['閉めます',      ruby('閉','し')+'めます'],
        ['閉めた',        ruby('閉','し')+'めた'],
        ['閉めて',        ruby('閉','し')+'めて'],
        ['開けます',      ruby('開','あ')+'けます'],
        ['押して',        ruby('押','お')+'して'],
        ['止まる',        ruby('止','と')+'まる'],
        ['置いている',    ruby('置','お')+'いている'],
        ['置いてくれ',    ruby('置','お')+'いてくれ'],
        ['片付',          ruby('片付','かたづ')],
        ['取らない',      ruby('取','と')+'らない'],
        ['取る',          ruby('取','と')+'る'],
        ['切りました',    ruby('切','き')+'りました'],
        ['繰り',          ruby('繰','く')+'り'],
        ['直さない',      ruby('直','なお')+'さない'],
        ['直す',          ruby('直','なお')+'す'],
        ['調べて',        ruby('調','しら')+'べて'],
        ['終わります',    ruby('終','お')+'わります'],
        ['終わりました',  ruby('終','お')+'わりました'],
        ['始まりました',  ruby('始','はじ')+'まりました'],
        ['伝えて',        ruby('伝','つた')+'えて'],
        ['過ぎます',      ruby('過','す')+'ぎます'],
        ['過ぎない',      ruby('過','す')+'ぎない'],
        ['過ぎる',        ruby('過','す')+'ぎる'],
        ['過ぎた',        ruby('過','す')+'ぎた'],
        ['落ちます',      ruby('落','お')+'ちます'],
        ['落ちない',      ruby('落','お')+'ちない'],
        ['落ちる',        ruby('落','お')+'ちる'],
        ['落ちた',        ruby('落','お')+'ちた'],
        ['足ります',      ruby('足','た')+'ります'],
        ['足りない',      ruby('足','た')+'りない'],
        ['足りる',        ruby('足','た')+'りる'],
        ['足りた',        ruby('足','た')+'りた'],
        ['住んでいます',  ruby('住','す')+'んでいます'],
        ['泊まるとき',    ruby('泊','と')+'まるとき'],
        ['遅れました',    ruby('遅','おく')+'れました'],
        ['通る',          ruby('通','とお')+'る'],
        ['通って',        ruby('通','とお')+'って'],
        ['返して',        ruby('返','かえ')+'して'],
        ['連絡して',      ruby('連絡','れんらく')+'して'],
        ['登ります',      ruby('登','のぼ')+'ります'],
        ['歩きます',      ruby('歩','ある')+'きます'],
        ['散歩します',    ruby('散歩','さんぽ')+'します'],
        ['運動します',    ruby('運動','うんどう')+'します'],
        ['買います',      ruby('買','か')+'います'],
        ['買いました',    ruby('買','か')+'いました'],
        ['買いたい',      ruby('買','か')+'いたい'],
        ['買って',        ruby('買','か')+'って'],
        ['買いに',        ruby('買','か')+'いに'],
        ['買い',          ruby('買','か')+'い'],
        ['貯めます',      ruby('貯','た')+'めます'],
        ['結婚して',      ruby('結婚','けっこん')+'して'],
        ['遊んで',        ruby('遊','あそ')+'んで'],
        ['離れます',      ruby('離','はな')+'れます'],
        ['込んでいます',  ruby('込','こ')+'んでいます'],
        ['申します',      ruby('申','もう')+'します'],
        ['申して',        ruby('申','もう')+'して'],
        ['辞めます',      ruby('辞','や')+'めます'],
        ['死なない',      ruby('死','し')+'なない'],
        ['死ぬ',          ruby('死','し')+'ぬ'],
        ['怒る',          ruby('怒','おこ')+'る'],
        ['吸います',      ruby('吸','す')+'います'],
        // ── Kata sifat ─────────────────────────────────────────
        ['静かじゃない',  ruby('静','しず')+'かじゃない'],
        ['静かでした',    ruby('静','しず')+'かでした'],
        ['静かです',      ruby('静','しず')+'かです'],
        ['静かに',        ruby('静','しず')+'かに'],
        ['静か',          ruby('静','しず')+'か'],
        ['美味しいです',  ruby('美味','おい')+'しいです'],
        ['美味しいでしょ',ruby('美味','おい')+'しいでしょ'],
        ['美味しい',      ruby('美味','おい')+'しい'],
        ['便利だと',      ruby('便利','べんり')+'だと'],
        ['便利だったら',  ruby('便利','べんり')+'だったら'],
        ['便利です',      ruby('便利','べんり')+'です'],
        ['便利な',        ruby('便利','べんり')+'な'],
        ['大丈夫です',    ruby('大丈夫','だいじょうぶ')+'です'],
        ['丈夫',          ruby('丈夫','じょうぶ')],
        ['元気',          ruby('元気','げんき')],
        ['不便でも',      ruby('不便','ふべん')+'でも'],
        ['高かった',      ruby('高','たか')+'かった'],
        ['高くても',      ruby('高','たか')+'くても'],
        ['高くない',      ruby('高','たか')+'くない'],
        ['高くなかった',  ruby('高','たか')+'くなかった'],
        ['高くなります',  ruby('高','たか')+'くなります'],
        ['高いです',      ruby('高','たか')+'いです'],
        ['高い',          ruby('高','たか')+'い'],
        ['楽になります',  ruby('楽','らく')+'になります'],
        ['楽しい',        ruby('楽','たの')+'しい'],
        ['嫌い',          ruby('嫌','きら')+'い'],
        ['好きです',      ruby('好','す')+'きです'],
        ['好き',          ruby('好','す')+'き'],
        ['欲しいです',    ruby('欲','ほ')+'しいです'],
        ['欲しかった',    ruby('欲','ほ')+'しかった'],
        ['欲しくない',    ruby('欲','ほ')+'しくない'],
        ['欲しくなかった',ruby('欲','ほ')+'しくなかった'],
        ['難しい',        ruby('難','むずか')+'しい'],
        ['難しかった',    ruby('難','むずか')+'しかった'],
        ['寒い',          ruby('寒','さむ')+'い'],
        ['暑いとき',      ruby('暑','あつ')+'いとき'],
        ['暑い',          ruby('暑','あつ')+'い'],
        ['辛い',          ruby('辛','から')+'い'],
        ['甘い',          ruby('甘','あま')+'い'],
        ['痛い',          ruby('痛','いた')+'い'],
        ['遅く',          ruby('遅','おそ')+'く'],
        ['早く',          ruby('早','はや')+'く'],
        ['寂しい',        ruby('寂','さび')+'しい'],
        ['赤い',          ruby('赤','あか')+'い'],
        ['晴れです',      ruby('晴','は')+'れです'],
        ['晴れだと',      ruby('晴','は')+'れだと'],
        ['晴れ',          ruby('晴','は')+'れ'],
        // ── Kata benda umum ──────────────────────────────────────
        ['私は',          ruby('私','わたし')+'は'],
        ['私が',          ruby('私','わたし')+'が'],
        ['私に',          ruby('私','わたし')+'に'],
        ['私の',          ruby('私','わたし')+'の'],
        ['私より',        ruby('私','わたし')+'より'],
        ['私',            ruby('私','わたし')],
        ['妹は',          ruby('妹','いもうと')+'は'],
        ['妹も',          ruby('妹','いもうと')+'も'],
        ['妹と',          ruby('妹','いもうと')+'と'],
        ['妹に',          ruby('妹','いもうと')+'に'],
        ['妹',            ruby('妹','いもうと')],
        ['母は',          ruby('母','はは')+'は'],
        ['母が',          ruby('母','はは')+'が'],
        ['母に',          ruby('母','はは')+'に'],
        ['母',            ruby('母','はは')],
        ['父は',          ruby('父','ちち')+'は'],
        ['父が',          ruby('父','ちち')+'が'],
        ['父',            ruby('父','ちち')],
        ['誰もいません',  ruby('誰','だれ')+'もいません'],
        ['誰がいちばん',  ruby('誰','だれ')+'がいちばん'],
        ['誰かいます',    ruby('誰','だれ')+'かいます'],
        ['誰のですか',    ruby('誰','だれ')+'のですか'],
        ['誰の',          ruby('誰','だれ')+'の'],
        ['誰',            ruby('誰','だれ')],
        ['何もありません',ruby('何','なに')+'もありません'],
        ['何もしません',  ruby('何','なに')+'もしません'],
        ['何ですか',      ruby('何','なん')+'ですか'],
        ['何歳',          ruby('何歳','なんさい')],
        ['何時間',        ruby('何時間','なんじかん')],
        ['何人ですか',    ruby('何人','なんにん')+'ですか'],
        ['何かあります',  ruby('何','なに')+'かあります'],
        ['何をしますか',  ruby('何','なに')+'をしますか'],
        ['何で',          ruby('何','なん')+'で'],
        ['何と',          ruby('何','なん')+'と'],
        ['何の',          ruby('何','なん')+'の'],
        ['何を',          ruby('何','なに')+'を'],
        ['何',            ruby('何','なに')],
        ['名前は',        ruby('名前','なまえ')+'は'],
        ['名前',          ruby('名前','なまえ')],
        ['先月',          ruby('先月','せんげつ')],
        ['来月',          ruby('来月','らいげつ')],
        ['今週',          ruby('今週','こんしゅう')],
        ['今月',          ruby('今月','こんげつ')],
        ['今年',          ruby('今年','ことし')],
        ['今',            ruby('今','いま')],
        ['朝',            ruby('朝','あさ')],
        ['山が',          ruby('山','やま')+'が'],
        ['山です',        ruby('山','やま')+'です'],
        ['山',            ruby('山','やま')],
        ['川',            ruby('川','かわ')],
        ['海外に',        ruby('海外','かいがい')+'に'],
        ['海',            ruby('海','うみ')],
        ['雨が',          ruby('雨','あめ')+'が'],
        ['雨でも',        ruby('雨','あめ')+'でも'],
        ['雨',            ruby('雨','あめ')],
        ['雪',            ruby('雪','ゆき')],
        ['花です',        ruby('花','はな')+'です'],
        ['花はどうで',    ruby('花','はな')+'はどうで'],
        ['花',            ruby('花','はな')],
        ['猫がいます',    ruby('猫','ねこ')+'がいます'],
        ['猫',            ruby('猫','ねこ')],
        ['鳥',            ruby('鳥','とり')],
        ['犬',            ruby('犬','いぬ')],
        ['車です',        ruby('車','くるま')+'です'],
        ['車を',          ruby('車','くるま')+'を'],
        ['車',            ruby('車','くるま')],
        ['靴を',          ruby('靴','くつ')+'を'],
        ['靴',            ruby('靴','くつ')],
        ['薬',            ruby('薬','くすり')],
        ['傘',            ruby('傘','かさ')],
        ['本',            ruby('本','ほん')],
        ['机の',          ruby('机','つくえ')+'の'],
        ['机',            ruby('つくえ','つくえ')],
        ['壁',            ruby('壁','かべ')],
        ['窓',            ruby('窓','まど')],
        ['水',            ruby('水','みず')],
        ['氷が',          ruby('氷','こおり')+'が'],
        ['氷',            ruby('氷','こおり')],
        ['橋を',          ruby('橋','はし')+'を'],
        ['橋',            ruby('橋','はし')],
        ['金が',          ruby('金','かね')+'が'],
        ['金があった',    ruby('金','かね')+'があった'],
        ['金があります',  ruby('金','かね')+'があります'],
        ['金をあげます',  ruby('金','かね')+'をあげます'],
        ['金をもらいます',ruby('金','かね')+'をもらいます'],
        ['金',            ruby('金','かね')],
        ['円',            ruby('円','えん')],
        ['駅の',          ruby('駅','えき')+'の'],
        ['駅',            ruby('駅','えき')],
        ['髪',            ruby('髪','かみ')],
        ['背が',          ruby('背','せ')+'が'],
        ['頭',            ruby('頭','あたま')],
        ['手を',          ruby('手','て')+'を'],
        ['手伝い',        ruby('手伝','てつだ')+'い'],
        ['手当',          ruby('手当','てあて')],
        ['手',            ruby('手','て')],
        ['毛',            ruby('毛','け')],
        ['色',            ruby('色','いろ')],
        ['景色',          ruby('景色','けしき')],
        ['机',            ruby('机','つくえ')],
        ['役に',          ruby('役','やく')+'に'],
        ['役',            ruby('役','やく')],
        ['案内',          ruby('案内','あんない')],
        ['内',            ruby('内','うち')],
        ['前に',          ruby('前','まえ')+'に'],
        ['前',            ruby('前','まえ')],
        ['上に',          ruby('上','うえ')+'に'],
        ['上',            ruby('上','うえ')],
        ['下手',          ruby('下手','へた')],
        ['下に',          ruby('下','した')+'に'],
        ['下',            ruby('下','した')],
        ['中国人',        ruby('中国人','ちゅうごくじん')],
        ['中国',          ruby('中国','ちゅうごく')],
        ['韓国人',        ruby('韓国人','かんこくじん')],
        ['韓国',          ruby('韓国','かんこく')],
        ['中に',          ruby('中','なか')+'に'],
        ['中で',          ruby('中','なか')+'で'],
        ['中',            ruby('中','なか')],
        ['隣に',          ruby('隣','となり')+'に'],
        ['隣',            ruby('隣','となり')],
        ['所',            ruby('所','ところ')],
        ['先',            ruby('先','さき')],
        ['人は',          ruby('人','ひと')+'は'],
        ['人に',          ruby('人','ひと')+'に'],
        ['人が',          ruby('人','ひと')+'が'],
        ['人です',        ruby('人','ひと')+'です'],
        // [FIX furigana] Kata majemuk 人 yang bacaannya BUKAN "ひと" — sebelumnya
        // semua ini salah kebaca "ひと" gara-gara nyangkut fallback bare '人' di bawah.
        ['一人',          ruby('一人','ひとり')],
        ['二人',          ruby('二人','ふたり')],
        ['1人',           ruby('1人','ひとり')],
        ['2人',           ruby('2人','ふたり')],
        ['ご主人',        'ご'+ruby('主人','しゅじん')],
        ['主人',          ruby('主人','しゅじん')],
        ['成人',          ruby('成人','せいじん')],
        ['犯人',          ruby('犯人','はんにん')],
        ['管理人',        ruby('管理人','かんりにん')],
        ['外国人',        ruby('外国人','がいこくじん')],
        ['人',            ruby('人','ひと')],
        ['食べ物',        ruby('食','た')+'べ'+ruby('物','もの')],
        ['物が',          ruby('物','もの')+'が'],
        ['物は',          ruby('物','もの')+'は'],
        ['物に',          ruby('物','もの')+'に'],
        ['物',            ruby('物','もの')],
        ['全部',          ruby('全部','ぜんぶ')],
        ['1時',           '1'+ruby('時','じ')],
        ['2時',           '2'+ruby('時','じ')],
        ['3時',           '3'+ruby('時','じ')],
        ['4時',           '4'+ruby('時','よじ')],
        ['5時',           '5'+ruby('時','じ')],
        ['6時',           '6'+ruby('時','じ')],
        ['7時',           '7'+ruby('時','じ')],
        ['8時',           '8'+ruby('時','じ')],
        ['9時',           '9'+ruby('時','くじ')],
        ['10時',          '10'+ruby('時','じ')],
        ['11時',          '11'+ruby('時','じ')],
        ['12時',          '12'+ruby('時','じ')],
        ['何時',          ruby('何時','なんじ')],
        ['1時間',         ruby('1時間','いちじかん')],
        ['2時間',         ruby('2時間','にじかん')],
        ['3時間',         ruby('3時間','さんじかん')],
        ['時間',          ruby('時間','じかん')],
        ['時',            ruby('時','とき')],
        ['自分',          ruby('自分','じぶん')],
        ['1分',           ruby('1分','いっぷん')],
        ['2分',           '2'+ruby('分','ふん')],
        ['3分',           ruby('3分','さんぷん')],
        ['4分',           '4'+ruby('分','ふん')],
        ['5分',           '5'+ruby('分','ふん')],
        ['6分',           ruby('6分','ろっぷん')],
        ['7分',           '7'+ruby('分','ふん')],
        ['8分',           ruby('8分','はっぷん')],
        ['9分',           '9'+ruby('分','ふん')],
        ['10分',          ruby('10分','じゅっぷん')],
        ['15分',          '15'+ruby('分','ふん')],
        ['30分',          ruby('30分','さんじゅっぷん')],
        ['何分',          ruby('何分','なんぷん')],
        ['分',            ruby('分','ふん')],
        ['歳',            ruby('歳','さい')],
        ['年に',          ruby('年','ねん')+'に'],
        ['年',            ruby('年','ねん')],
        ['方',            ruby('方','かた')],
        ['屋',            ruby('屋','や')],
        ['客様',          ruby('客様','きゃくさま')],
        ['部屋',          ruby('部屋','へや')],
        ['雑誌',          ruby('雑誌','ざっし')],
        ['説明書',        ruby('説明書','せつめいしょ')],
        ['健康',          ruby('健康','けんこう')],
        ['生活',          ruby('生活','せいかつ')],
        ['木の',          ruby('木','き')+'の'],
        ['木',            ruby('木','き')],
        ['誕生日',        ruby('誕生日','たんじょうび')],
        ['1日',           ruby('1日','ついたち')],
        ['2日',           ruby('2日','ふつか')],
        ['3日',           ruby('3日','みっか')],
        ['4日',           ruby('4日','よっか')],
        ['5日',           ruby('5日','いつか')],
        ['6日',           ruby('6日','むいか')],
        ['7日',           ruby('7日','なのか')],
        ['8日',           ruby('8日','ようか')],
        ['9日',           ruby('9日','ここのか')],
        ['10日',          ruby('10日','とおか')],
        ['14日',          ruby('14日','じゅうよっか')],
        ['20日',          ruby('20日','はつか')],
        ['24日',          ruby('24日','にじゅうよっか')],
        ['何日',          ruby('何日','なんにち')],
        ['日',            ruby('日','ひ')],
        ['1月',           '1'+ruby('月','がつ')],
        ['2月',           '2'+ruby('月','がつ')],
        ['3月',           '3'+ruby('月','がつ')],
        ['4月',           '4'+ruby('月','しがつ')],
        ['5月',           '5'+ruby('月','がつ')],
        ['6月',           '6'+ruby('月','がつ')],
        ['7月',           '7'+ruby('月','しちがつ')],
        ['8月',           '8'+ruby('月','がつ')],
        ['9月',           '9'+ruby('月','くがつ')],
        ['10月',          '10'+ruby('月','がつ')],
        ['11月',          '11'+ruby('月','がつ')],
        ['12月',          '12'+ruby('月','がつ')],
        ['何月',          ruby('何月','なんがつ')],
        ['月',            ruby('月','つき')],
        ['安',            ruby('安','やす')],
        ['最近',          ruby('最近','さいきん')],
        ['失礼ですが',    ruby('失礼','しつれい')+'ですが'],
        ['失礼',          ruby('失礼','しつれい')],
        ['特別',          ruby('特別','とくべつ')],
        ['無理',          ruby('無理','むり')],
        ['必要です',      ruby('必要','ひつよう')+'です'],
        ['必要',          ruby('必要','ひつよう')],
        ['準備して',      ruby('準備','じゅんび')+'して'],
        ['相談して',      ruby('相談','そうだん')+'して'],
        ['説明して',      ruby('説明','せつめい')+'して'],
        ['作った',        ruby('作','つく')+'った'],
        ['作って',        ruby('作','つく')+'って'],
        ['作る',          ruby('作','つく')+'る'],
        ['建てる',        ruby('建','た')+'てる'],
        ['合う',          ruby('合','あ')+'う'],
        ['会いました',    ruby('会','あ')+'いました'],
        ['会いません',    ruby('会','あ')+'いません'],
        ['会う',          ruby('会','あ')+'う'],
        ['会ったり',      ruby('会','あ')+'ったり'],
        ['会わない',      ruby('会','あ')+'わない'],
        ['会',            ruby('会','かい')],
        // [FIX furigana] Audit tambahan bab 1-50 — kanji yang gak punya notasi
        // manual [yomi] SAMA SEKALI di teks sumber (beda dari 500+ kasus di atas
        // yang notasinya ada tapi gak kebaca — itu udah kefix lewat BRACKET_RE).
        ['ご飯',          'ご'+ruby('飯','はん')],
        ['着ます',        ruby('着','き')+'ます'],
        ['着ない',        ruby('着','き')+'ない'],
        ['着て',          ruby('着','き')+'て'],
        ['着る',          ruby('着','き')+'る'],
        ['例:',           ruby('例','れい')+':'],
        ['例：',          ruby('例','れい')+'：'],
        ['語で',          ruby('語','ご')+'で'],
        ['来なくても',    ruby('来','こ')+'なくても'],
        ['来なかったら',  ruby('来','こ')+'なかったら'],
        ['疑問詞',        ruby('疑問詞','ぎもんし')],
        ['意向形',        ruby('意向形','いこうけい')],
        ['受身形',        ruby('受身形','うけみけい')],
        ['使役形',        ruby('使役形','しえきけい')],
        ['可能形',        ruby('可能形','かのうけい')],
        ['命令形',        ruby('命令形','めいれいけい')],
        ['禁止形',        ruby('禁止形','きんしけい')],
        ['謙譲語',        ruby('謙譲語','けんじょうご')],
        ['3階',           '3'+ruby('階','かい')],
        ['ご家族',        'ご'+ruby('家族','かぞく')],
        ['昼ご飯',        ruby('昼','ひる')+'ご'+ruby('飯','はん')],
        ['紙を切り',      ruby('紙','かみ')+'を'+ruby('切','き')+'り'],
        ['家から',        ruby('家','いえ')+'から'],
        ['〜回',          '〜'+ruby('回','かい')],
        ['座ります',      ruby('座','すわ')+'ります'],
        ['申し訳',        ruby('申し訳','もうしわけ')],
        ['起きます',      ruby('起','お')+'きます'],
        ['起きた',        ruby('起','お')+'きた'],
        ['気持ちが',      ruby('気持','きも')+'ちが'],
        ['渡ります',      ruby('渡','わた')+'ります'],
        ['聞こえます',    ruby('聞','き')+'こえます'],
        ['言っていました',ruby('言','い')+'っていました'],
        ['等)',           ruby('等','など')+')'],
        ['行ったり',      ruby('行','い')+'ったり'],
        ['行ったら',      ruby('行','い')+'ったら'],
        ['行った',        ruby('行','い')+'った'],
        ['会います',      ruby('会','あ')+'います'],
        ['例',            ruby('例','れい')],
    ];

    // [FIX furigana] Banyak teks Bunpou di data.js sudah ditulis penulisnya pakai notasi
    // manual "漢字[yomi]" (mis. 教[おし]えて) — tapi fungsi ini sebelumnya SAMA SEKALI
    // gak ngerti notasi itu, jadi tanda kurungnya nongol mentah-mentah di layar. Lebih
    // parah lagi kalau kanji yang sama KEBETULAN ada juga di MAP di atas (mis. 日本語),
    // hasilnya malah dobel: furigana dari MAP + sisa "[にほんご]" mentah nempel setelahnya.
    // Sekarang notasi kurung ini dikenali & diproses jadi ruby beneran, dicek di SETIAP
    // posisi bareng pencarian MAP biasa — siapa pun yang duluan ketemu di teks yang menang.
    // Kalau posisinya SAMA PERSIS (kanji yang sama kena keduanya), notasi kurung menang
    // karena itu bacaan yang memang sengaja ditulis penulisnya untuk konteks itu.
    const BRACKET_RE = /([\u4e00-\u9fff\u3005]+)\[([^\]\n]{1,14})\]/g;
    // [FIX furigana] 人 punya banyak bacaan (ひと/じん/にん/り) tergantung konteks.
    // Bug yang dilaporkan: "インドネシア人" kebaca "ひと" padahal harusnya "じん" (nama
    // negara + 人 = kewarganegaraan). Daripada hardcode tiap nama negara satu-satu
    // (gampang kelewat kalau ada negara baru ditambah), pola KATAKANA+人 dideteksi
    // pakai regex — sama prioritasnya kayak notasi kurung siku di atas.
    const KATAKANA_JIN_RE = /([\u30A0-\u30FC]{2,})人/g;
    // [FIX furigana] Angka + 人 (penghitung orang) — bug ketemu waktu audit: "25人"
    // kebaca "ひと" padahal harusnya "にん" (satuan hitung orang). 1人/2人 kecualian
    // (ひとり/ふたり — sudah ada entri spesifik di MAP, menang kalau posisinya sama).
    const DIGIT_JIN_RE = /([0-9０-９]+)人/g;

    // Algoritma sama: kiri-ke-kanan, match terpanjang di posisi terkiri
    const esc2 = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    let result = '';
    let pos = 0;
    while (pos < rawText.length) {
        let bestIdx = rawText.length, bestLen = 0, bestTo = '';
        for (const [from, to] of MAP) {
            const idx = rawText.indexOf(from, pos);
            if (idx === -1) continue;
            if (idx < bestIdx || (idx === bestIdx && from.length > bestLen)) {
                bestIdx = idx; bestLen = from.length; bestTo = to;
            }
        }

        BRACKET_RE.lastIndex = pos;
        const bMatch = BRACKET_RE.exec(rawText);
        const bracketIdx = bMatch ? bMatch.index : rawText.length;

        KATAKANA_JIN_RE.lastIndex = pos;
        const jMatch = KATAKANA_JIN_RE.exec(rawText);
        const jinIdx = jMatch ? jMatch.index : rawText.length;

        DIGIT_JIN_RE.lastIndex = pos;
        const dMatch = DIGIT_JIN_RE.exec(rawText);
        const digitJinIdx = dMatch ? dMatch.index : rawText.length;

        if (bestLen === 0 && !bMatch && !jMatch && !dMatch) {
            result += esc2(rawText.slice(pos));
            break;
        }

        // Pilih yang posisinya PALING KIRI dari keempat jenis kandidat.
        // MAP menang kalau seri sama digit-人 (biar 1人/2人 yang irregular gak ketiban regex generik).
        if (bMatch && bracketIdx <= bestIdx && bracketIdx <= jinIdx && bracketIdx <= digitJinIdx) {
            result += esc2(rawText.slice(pos, bracketIdx));
            result += ruby(bMatch[1], bMatch[2]);
            pos = bracketIdx + bMatch[0].length;
        } else if (jMatch && jinIdx <= bestIdx && jinIdx <= digitJinIdx) {
            result += esc2(rawText.slice(pos, jinIdx));
            result += jMatch[1] + ruby('人','じん');
            pos = jinIdx + jMatch[0].length;
        } else if (dMatch && digitJinIdx < bestIdx) {
            result += esc2(rawText.slice(pos, digitJinIdx));
            result += dMatch[1] + ruby('人','にん');
            pos = digitJinIdx + dMatch[0].length;
        } else {
            result += esc2(rawText.slice(pos, bestIdx));
            result += bestTo;
            pos = bestIdx + bestLen;
        }
    }
    return result;
}

// ═══════════════════════════════════════════════════════════
// MATERI PAGE — HERO / RING / DUAL PROGRESS (redesign, tampilan saja)
// Membaca data yang sama persis dengan yang dipakai renderBunpou (lesson.bunpou +
// STATE.bunpouProgress) — tidak menambah state atau logika baru, cuma menampilkannya
// di header baru halaman Materi.
// ═══════════════════════════════════════════════════════════
function updateMateriHero() {
    const lesson = getCurrentLesson();
    const bookEl   = document.getElementById('materi-hero-book');
    const lessonEl = document.getElementById('materi-hero-lesson');
    const topicEl  = document.getElementById('materi-hero-topic');
    const levelEl  = document.getElementById('materi-hero-level');
    if (bookEl)   bookEl.textContent = STATE.activeBook === 'book2' ? T('materi.bookII','Buku II') : T('materi.bookI','Buku I');
    if (levelEl)  levelEl.textContent = STATE.activeBook === 'book2' ? 'N4' : 'N5';
    if (lessonEl) lessonEl.textContent = lesson ? lessonTitle(lesson) : '—';
    if (topicEl)  topicEl.textContent = lesson ? lessonTopic(lesson) : '—';

    const totalB = lesson && lesson.bunpou ? lesson.bunpou.length : 0;
    let readN = 0, pracN = 0;
    if (lesson && totalB) {
        for (let bi = 0; bi < totalB; bi++) {
            const key = `${STATE.activeBook}_${lesson.id}_${bi}`;
            const prog = STATE.bunpouProgress[key] || { read: false, practiced: false };
            if (prog.read) readN++;
            if (prog.practiced) pracN++;
        }
    }
    const readPct = totalB ? Math.round((readN / totalB) * 100) : 0;
    const pracPct = totalB ? Math.round((pracN / totalB) * 100) : 0;
    const overallPct = totalB ? Math.round((readPct + pracPct) / 2) : 0;

    const ringFill = document.getElementById('materi-ring-fill');
    if (ringFill) ringFill.style.strokeDashoffset = String(163.4 - (163.4 * overallPct / 100));
    const ringPct = document.getElementById('materi-ring-pct');
    if (ringPct) ringPct.textContent = overallPct + '%';

    const bunpouFill = document.getElementById('materi-prog-bunpou-fill');
    if (bunpouFill) bunpouFill.style.width = readPct + '%';
    const bunpouPct = document.getElementById('materi-prog-bunpou-pct');
    if (bunpouPct) bunpouPct.textContent = readPct + '%';
    const bunpouSub = document.getElementById('materi-prog-bunpou-sub');
    if (bunpouSub) bunpouSub.textContent = TF('materi.readFmt','{n}/{t} materi dibaca',{n:readN,t:totalB});

    const renshuFill = document.getElementById('materi-prog-renshu-fill');
    if (renshuFill) renshuFill.style.width = pracPct + '%';
    const renshuPct = document.getElementById('materi-prog-renshu-pct');
    if (renshuPct) renshuPct.textContent = pracPct + '%';
    const renshuSub = document.getElementById('materi-prog-renshu-sub');
    if (renshuSub) renshuSub.textContent = TF('materi.practiceFmt','{n}/{t} latihan dikerjakan',{n:pracN,t:totalB});
}

function renderBunpou() {
    const lesson = getCurrentLesson();
    const container = document.getElementById('bunpou-list');
    if (!container || !lesson) return;

    // [v3.6] Safety: tutup panel detail kalau masih nyangkut kebuka dari pelajaran sebelumnya
    const _bunpouOverlay = document.getElementById('bunpou-detail-overlay');
    if (_bunpouOverlay) _bunpouOverlay.classList.remove('open');

    // ── HARD GATE: lesson-level access check ──────────────────────────────
    // renderBunpou is called from switchSubTab which is reachable even after
    // navigateTo resets to lesson 0. Re-check here so premium grammar content
    // is NEVER rendered regardless of how the call was triggered.
    if (!canAccess('lesson', lesson.id)) {
        container.innerHTML = renderPremiumGateHTML(
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> ' + T('bunpou.grammar','Tata Bahasa (文法)'),
            T('gate.grammar','Grammar pelajaran ini tersedia untuk member Premium.\nUpgrade untuk akses semua 50 pelajaran.')
        );
        updateMateriHero();
        console.warn('[ACCESS BLOCKED] renderBunpou — lesson', lesson.id, 'requires premium');
        return;
    }
    // ─────────────────────────────────────────────────────────────────────

    if (!lesson.bunpou || !lesson.bunpou.length) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('bookOpen')}</div><div class="empty-state-text">${T('bunpou.noNotes','Belum ada catatan tata bahasa untuk pelajaran ini.')}</div></div>`;
        updateMateriHero();
        return;
    }

    const lessonKey = (bi) => `${STATE.activeBook}_${lesson.id}_${bi}`;

    let openIdx = -1;
    // [v3.6.2] openReibunIdx/openCreatorIdx/openNotesTab dihapus — sudah gak relevan
    // sejak semua section grammar detail ditampilkan langsung tanpa collapse/tab.
    let creatorInputs = {};   // bi -> string
    let creatorFeedback = {}; // bi -> { ok, msg } | undefined
    let reibunIdx = {};       // bi -> index kalimat contoh yang lagi ditampilkan di carousel

    function getProgress(bi) {
        return STATE.bunpouProgress[lessonKey(bi)] || { read: false, practiced: false, accuracy: null, lastStudied: null };
    }

    function markRead(bi) {
        const key = lessonKey(bi);
        const prev = STATE.bunpouProgress[key] || {};
        if (!prev.read) {
            STATE.bunpouProgress[key] = { ...prev, read: true, lastStudied: new Date().toISOString().slice(0,10) };
            STATE.save();
        }
    }

    function getDifficulty(jp) {
        const len = (jp || '').length;
        if (len < 16) return { label: T('common.easy','Mudah'), cls: 'diff-easy' };
        if (len < 30) return { label: T('common.medium','Sedang'), cls: 'diff-medium' };
        return { label: T('common.hard','Sulit'), cls: 'diff-hard' };
    }

    function buildGrammarNotes(b) {
        const title = b.title || '';
        const titleDisp = bunpouTitleDisp(b);
        const p = (typeof bunpouText === 'function' ? bunpouText(b) : null) || b.p || '';
        const lines = p.split('\n');

        // STRUKTUR: title + first non-example line
        const EX_RE = /(?:例|Example|Contoh)[:：]/;
        const strukturDesc = lines.filter(l => !l.match(EX_RE) && l.trim()).slice(0,2).join('\n') || '—';
        const struktur = `<div style="margin-bottom:8px"><span style="font-family:'Noto Sans JP',sans-serif;font-size:15px;font-weight:700;background:rgba(var(--accent-t1-rgb),.12);padding:3px 10px;border-radius:7px;color:var(--accent-primary)">${addFuriganaToGrammarTitle(titleDisp.replace(/[（(][^)）]*[)）]/g,'').trim())}</span></div><div>${addFuriganaToText(strukturDesc).replace(/\n/g,'<br>')}</div>${buildStrukturChips(titleDisp)}`;

        // FUNGSI: extract main explanation (lines before first 例:)
        const beforeExample = [];
        for (const line of lines) {
            if (line.match(EX_RE)) break;
            if (line.trim()) beforeExample.push(line.trim());
        }
        // Structure already shows the first two lines — Function only adds what comes after them
        const fungsiRest = beforeExample.slice(2);
        const fungsi = fungsiRest.map(l => addFuriganaToText(l)).join('<br>');

        // KESALAHAN UMUM: pattern-based hints
        let mistakes = [];
        const _enMx = (MNN_I18N.getLang() === 'en' && typeof window.bunpouMistakesFor === 'function');
        if (_enMx) mistakes = window.bunpouMistakesFor(title);   // curated, pattern-specific (English edition)
        else {
        if (title.includes('て')) mistakes.push({type:'wrong', text:T('bunpou.mistake.te','Lupa mengubah kata kerja ke bentuk て sebelum menambahkan akhiran.')});
        if (title.includes('た')) mistakes.push({type:'wrong', text:T('bunpou.mistake.ta','Menggunakan bentuk kamus (る/る) bukan bentuk lampau (た).')});
        if (title.includes('ない')) mistakes.push({type:'wrong', text:T('bunpou.mistake.nai','Lupa menggunakan bentuk negatif ない dengan benar.')});
        if (title.includes('に') && title.includes('で')) mistakes.push({type:'wrong', text:T('bunpou.mistake.nide','Membingungkan partikel に (tujuan/waktu) dan で (tempat aktivitas/alat).')});
        if (title.includes('は') && title.match(/が/)) mistakes.push({type:'wrong', text:T('bunpou.mistake.waga','Mengganti は dengan が atau sebaliknya — keduanya punya fungsi berbeda.')});
        if (title.includes('の')) mistakes.push({type:'wrong', text:T('bunpou.mistake.no','Menggunakan の di semua konteks, padahal fungsinya spesifik per situasi.')});
        }
        const _genericMistakes = !mistakes.length;   // pattern-specific warnings only; the 2 generic tips repeat on ~80% of points
        if (!mistakes.length && !_enMx) {
            mistakes.push({type:'tip', text:T('bunpou.mistake.default1','Perhatikan urutan kata dalam kalimat Jepang: Subjek → Objek → Predikat (SOV).')});
            mistakes.push({type:'tip', text:T('bunpou.mistake.default2','Partikel tidak boleh dihilangkan meski terasa natural di bahasa Indonesia.')});
        }

        // GRAMMAR MIRIP: scan DB for related patterns
        const similar = [];
        const coreTitle = (t) => t.replace(/[〜～]/g,'').replace(/[（(][^)）]*[)）]/g,'').trim().slice(0,6);
        const core = coreTitle(title);
        const allLessons = Object.values(DB).flat();
        for (const l of allLessons) {
            for (const bg of (l.bunpou || [])) {
                if (bg === b) continue;
                const bcore = coreTitle(bg.title || '');
                if (core.length >= 2 && bcore.length >= 2) {
                    let shared = 0;
                    for (const c of core) { if (bcore.includes(c)) shared++; }
                    if (shared >= 2 && similar.length < 3) {
                        similar.push({ title: bunpouTitleDisp(bg), lesson: l.title });
                    }
                }
            }
            if (similar.length >= 3) break;
        }

        const shortDesc = addFuriganaToText((beforeExample[0] || lines[0] || '').slice(0, 110));

        // Which sections add something new? (Function / Full explanation used to repeat the same paragraph)
        const _n = (t) => String(t || '').replace(/\s+/g, ' ').trim();
        const sameFungsi = _n(beforeExample.join(' ')) === _n(strukturDesc);
        const extraLines = lines.filter(l => l.trim() && !l.match(EX_RE) && !beforeExample.includes(l.trim()));
        return { struktur, fungsi, mistakes, similar, shortDesc, showFungsi: fungsiRest.length > 0, showLengkap: extraLines.length > 0, showMistakes: !_genericMistakes };
    }

    function validateCreator(input, b) {
        // Delegate to Grammar Pattern Engine (grammar_validator.js)
        if (typeof GRAMMAR_VALIDATOR !== 'undefined') {
            const result = GRAMMAR_VALIDATOR.validate(input.trim(), b.title || '');
            if (!result) return null;
            // Map new {status, msg} → legacy {ok, msg} shape used by UI
            return { ok: result.status === 'valid', msg: result.msg };
        }
        // Fallback if engine not loaded (should not happen in normal deploy)
        const inp = input.trim();
        if (!inp) return null;
        if (!/[あ-んア-ンー一-龯]/.test(inp)) {
            return { ok: false, msg: `${icon('alertTriangle',13)} ${T('val.typeJp','Ketik kalimat dalam huruf Jepang (hiragana / katakana / kanji).')}` };
        }
        return { ok: false, msg: `${icon('alertTriangle',13)} ${T('val.unavailable','Grammar validator tidak tersedia.')}` };
    }

    // ═══════════════════════════════════════════════════════
    // [REDESIGN v3.6] Grid kartu Bunpou + panel detail slide-in
    // Sebelumnya: list accordion yang memanjang inline saat diklik.
    // Sekarang: grid kartu sederhana (judul saja) -> klik -> flow/panel
    // baru terbuka menampilkan isi lengkap (struktur/fungsi/kesalahan/
    // mirip, reibun, reibun creator, tombol latihan) — semua data & logika
    // yang sudah ada TIDAK dihilangkan, cuma dipindah targetnya ke panel.
    // ═══════════════════════════════════════════════════════
    const renderGrid = () => {
        // Ringkasan progres sekarang ditampilkan di header hero halaman Materi
        // (lihat updateMateriHero) — dihitung dari data yang persis sama.
        updateMateriHero();

        const levelLabel = STATE.activeBook === 'book2' ? T('bunpou.intermediate','Menengah') : T('bunpou.beginner','Beginner');

        const cardsHtml = lesson.bunpou.map((b, bi) => {
            const prog = getProgress(bi);
            const done = prog.read && prog.practiced;
            const miniPct = (prog.read ? 50 : 0) + (prog.practiced ? 50 : 0);
            return `<div class="bunpou-row${done ? ' br-done' : ''}" onclick="toggleGrammar(${bi})">
              <div class="bunpou-row-num">${bi + 1}</div>
              <div class="bunpou-row-body">
                <div class="bunpou-row-title-line">
                  <div class="bunpou-row-title">${addFuriganaToGrammarTitle(bunpouTitleDisp(b))}</div>
                </div>
                <div class="bunpou-row-status"><span class="bunpou-row-status-dot"></span>${prog.read ? T('bunpou.read','Dibaca') : T('bunpou.notRead','Belum dibaca')}${prog.practiced ? ' · ' + T('bunpou.practiced','Dilatih') : ''}</div>
                <div class="bunpou-row-progress-track"><div class="bunpou-row-progress-fill" style="width:${miniPct}%"></div></div>
              </div>
              <div class="bunpou-row-side">
                <span class="bunpou-row-badge">${levelLabel}</span>
                ${done ? '<div class="bunpou-row-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg></div>' : '<div class="bunpou-row-arrow">›</div>'}
              </div>
            </div>`;
        }).join('');

        container.innerHTML = `<div class="bunpou-rows">${cardsHtml}</div>`;
    };

    const renderDetail = (bi) => {
        const b = lesson.bunpou[bi];
        const body = document.getElementById('bunpou-detail-body');
        const subtitleEl = document.querySelector('#bunpou-detail-subtitle');
        if (!body || !b) return;
        if (subtitleEl) subtitleEl.textContent = `${lessonTitle(lesson)} • ${lessonTopic(lesson)}`;
        const titleIconEl = document.getElementById('bunpou-detail-title-icon');
        if (titleIconEl) titleIconEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px">${icon('bookOpen',15)} ${T('bunpou.grammar','Bunpou')}</span>`;

        const reibuns = extractReibun(bunpouText(b) || '');
        const prog = getProgress(bi);
        const levelTag = STATE.activeBook === 'book2' ? 'N4' : 'N5';
        const levelLabel = STATE.activeBook === 'book2' ? T('bunpou.intermediate','Menengah') : T('bunpou.beginner','Beginner');
        const miniPct = (prog.read ? 50 : 0) + (prog.practiced ? 50 : 0);

        // [v3.6.2] SIMPLIFIED: semua kategori grammar notes ditampilkan sekaligus,
        // gak pakai tab switch lagi — biar user gak perlu klik-klik buat lihat semuanya.
        // [v3.6.3] Section "Grammar Mirip" dihapus sesuai permintaan.
        const notes = buildGrammarNotes(b);
        const mistakesHtml = notes.mistakes.map(m=>`<div class="kesalahan-tip"><span class="kesalahan-tip-icon">${icon(m.type==='wrong'?'alertTriangle':'lightbulb',13)}</span><span>${escHTML(m.text)}</span></div>`).join('');

        const heroHtml = `
          <div class="bdetail-hero">
            <div class="bdetail-hero-tags">
              <span class="materi-hero-tag materi-hero-tag-level" style="background:var(--mnn-red)">${levelTag}</span>
              <span class="materi-hero-tag materi-hero-tag-type" style="background:rgba(var(--accent-t1-rgb),.12);color:var(--accent-primary)">Grammar</span>
            </div>
            <div class="bdetail-hero-title">${addFuriganaToGrammarTitle(bunpouTitleDisp(b))}</div>
            ${notes.shortDesc ? `<div class="bdetail-hero-desc">${notes.shortDesc}</div>` : ''}
            <div class="bdetail-hero-meta">
              <span>${icon('clock',14)} ${reibuns.length} ${reibuns.length === 1 ? T('bunpou.exampleCount1','contoh kalimat') : T('bunpou.exampleCount','contoh kalimat')}</span>
              <span>${icon('star',14)} ${levelLabel}</span>
            </div>
            <div class="bdetail-progress-row">
              <div class="bdetail-progress-track"><div class="bdetail-progress-fill" style="width:${miniPct}%"></div></div>
              <span class="bdetail-progress-label">${miniPct}% ${T('bunpou.completed','Selesai')}</span>
            </div>
          </div>`;

        const progPills = `
          <div class="grammar-prog-row">
            <span class="grammar-prog-pill${prog.read ? ' gpp-done' : ''}"><span class="gpp-dot"></span>${prog.read ? T('bunpou.status.read','Sudah Dibaca') : T('bunpou.status.notRead','Belum Dibaca')}</span>
            <span class="grammar-prog-pill${prog.practiced ? ' gpp-done' : ''}"><span class="gpp-dot"></span>${prog.practiced ? T('bunpou.status.practiced','Sudah Latihan') : T('bunpou.status.notPracticed','Belum Latihan')}</span>
            ${(prog.accuracy !== null && prog.accuracy !== undefined) ? `<span class="grammar-prog-pill gpp-done">${icon('check',11)} ${T('bunpou.accuracy','Akurasi')} ${prog.accuracy}%</span>` : ''}
            ${prog.lastStudied ? `<span class="grammar-prog-pill gpp-date">${icon('clock',11)} ${T('bunpou.lastStudied','Terakhir dipelajari')} ${prog.lastStudied}</span>` : ''}
          </div>`;

        // Creator feedback HTML
        const fb = creatorFeedback[bi];
        const creatorFbHtml = fb !== undefined
            ? `<div class="reibun-creator-feedback ${fb?.ok ? 'rcf-ok' : 'rcf-warn'}"><span class="rcf-icon">${fb?.ok ? icon('check',14) : icon('alertTriangle',14)}</span><span>${fb?.msg || ''}</span></div>
               ${fb?.ok ? `<button class="reibun-next-drill-btn" onclick="closeGrammarDetail();switchSubTab('renshu')">
                   ${icon('check',13)} ${T('bunpou.nextDrill','Paham! Lanjut Latihan →')}
                 </button>` : ''}`
            : '';

        // ── Carousel 例文: satu contoh tampil sekaligus ──
        const ri = Math.min(reibunIdx[bi] || 0, Math.max(reibuns.length - 1, 0));
        reibunIdx[bi] = ri;
        const curReibun = reibuns[ri];
        const reibunHtml = reibuns.length ? (() => {
            const diff = getDifficulty(curReibun.jp);
            return `
            <div class="bsection bsection-v-reibun">
              <div class="bsection-head"><span class="bsection-icon">${icon('messageSquare',13)}</span>${T('bunpou.exampleHead','例文 — Kalimat Contoh')} (${reibuns.length})</div>
              <div class="bsection-body" style="padding:8px 12px 14px">
                <div class="reibun-carousel-head">
                  <span class="reibun-num">例 ${String(ri+1).padStart(2,'0')}</span>
                  <div class="reibun-carousel-dots">
                    ${reibuns.map((_,di)=>`<span class="reibun-carousel-dot${di===ri?' active':''}"></span>`).join('')}
                  </div>
                  <span class="diff-badge ${diff.cls}">${diff.label}</span>
                </div>
                <div class="reibun-jp">${addFuriganaToText(curReibun.jp)}。</div>
                <button class="reibun-reveal-btn" id="reibun-btn-${bi}-${ri}" onclick="toggleReibunArti(${bi},${ri})">${icon('eye',13)} ${T('bunpou.reveal','Lihat arti')}</button>
                <div class="reibun-arti" id="reibun-arti-${bi}-${ri}">${curReibun.arti ? escHTML(curReibun.arti) : '<span style="opacity:.5;font-style:italic;font-size:11px">' + T('bunpou.noTranslation','Terjemahan belum tersedia') + '</span>'}</div>
                <div class="reibun-action-row">
                  <button class="reibun-action-btn" onclick="reibunSpeak(${bi},${ri})" id="reibun-speak-${bi}-${ri}">${icon('volume',13)} ${T('common.listen','Dengarkan')}</button>
                  <button class="reibun-action-btn" onclick="reibunCopy(${bi},${ri})" id="reibun-copy-${bi}-${ri}">${icon('copyIcon',13)} ${T('bunpou.copy','Salin')}</button>
                </div>
                ${reibuns.length > 1 ? `<div class="reibun-carousel-nav">
                  <button class="reibun-carousel-arrow" onclick="reibunNav(${bi},-1)" ${ri===0?'disabled':''} aria-label="${T('common.prev','Previous')}">‹</button>
                  <button class="reibun-carousel-arrow" onclick="reibunNav(${bi},1)" ${ri===reibuns.length-1?'disabled':''} aria-label="${T('common.next','Next')}">›</button>
                </div>` : ''}
              </div>
            </div>`;
        })() : '';

        body.innerHTML = `
            ${heroHtml}
            ${progPills}

            <!-- Semua kategori catatan grammar — ditampilkan langsung, gak perlu tab/klik lagi -->
            <div class="bsection bsection-v-struktur">
              <div class="bsection-head"><span class="bsection-icon">${icon('layers',13)}</span>${T('bunpou.section.struktur','Struktur')}</div>
              <div class="bsection-body">${notes.struktur}</div>
            </div>
            ${notes.showFungsi ? `<div class="bsection bsection-v-fungsi">
              <div class="bsection-head"><span class="bsection-icon">${icon('lightbulb',13)}</span>${T('bunpou.section.fungsi','Fungsi')}</div>
              <div class="bsection-body">${notes.fungsi}</div>
            </div>` : ''}
            ${notes.showMistakes ? `<div class="bsection bsection-v-kesalahan">
              <div class="bsection-head"><span class="bsection-icon">${icon('alertTriangle',13)}</span>${T('bunpou.section.kesalahan','Kesalahan Umum')}</div>
              <div class="bsection-body">${mistakesHtml}</div>
            </div>` : ''}

            <!-- Penjelasan Lengkap — langsung tampil, gak collapsible lagi -->
            ${notes.showLengkap ? `<div class="bsection bsection-v-lengkap">
              <div class="bsection-head"><span class="bsection-icon">${icon('bookOpen',13)}</span>${T('bunpou.section.lengkap','Penjelasan Lengkap')}</div>
              <div class="bsection-body" style="line-height:1.95">${addFuriganaToText(bunpouText(b)||'').replace(/\n/g,'<br>')}</div>
            </div>` : ''}

            <!-- 例文 — carousel satu-per-satu -->
            ${reibunHtml}

            <!-- Reibun Creator — langsung tampil, gak collapsible lagi -->
            <div class="bsection bsection-v-creator">
              <div class="bsection-head"><span class="bsection-icon">${icon('edit',13)}</span>${T('bunpou.section.creator','Reibun Creator — Buat Kalimatmu')}</div>
              <div class="bsection-body">
                <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">${T('bunpou.creatorWrite','Tulis kalimatmu menggunakan grammar')} <b style="color:var(--accent-primary)">${escHTML(bunpouTitleDisp(b).split(' ')[0])}</b>${MNN_I18N.getLang()==='en' ? ' ' + T('bunpou.creatorGrammar','grammar point:') : ':'}</div>
                <input class="reibun-creator-input" id="creator-input-${bi}"
                  placeholder="例: わたしは〜" value="${escHTML(creatorInputs[bi] || '')}"
                  oninput="creatorOnInput(${bi}, this.value)"
                  onkeydown="if(event.key==='Enter')creatorCheck(${bi})"
                />
                <div style="display:flex;gap:8px">
                  <button class="btn-ghost" style="flex:1;height:40px;font-size:12px" onclick="creatorClear(${bi})">${icon('repeat',13)} ${T('bunpou.creatorClear','Hapus')}</button>
                  <button class="reibun-creator-check-btn" onclick="creatorCheck(${bi})">${T('bunpou.creatorCheck','Cek Kalimat')}</button>
                </div>
                ${creatorFbHtml}
              </div>
            </div>

            <!-- Latihan button -->
            <div class="bunpou-drill-card">
              <div class="bunpou-drill-card-info">${T('bunpou.drillInfo','Uji pemahamanmu dengan<br>latihan soal grammar ini')}</div>
              <button class="bunpou-drill-card-btn" onclick="startBunpouDrill(${bi});markPracticed(${bi})">
                ${icon('edit',14)} ${T('bunpou.drillBtn','Mulai Latihan')}
              </button>
            </div>`;
    };

    function openDetailPanel() {
        const overlay = document.getElementById('bunpou-detail-overlay');
        if (overlay) overlay.classList.add('open');
    }
    window.closeGrammarDetail = () => {
        const overlay = document.getElementById('bunpou-detail-overlay');
        if (overlay) overlay.classList.remove('open');
        openIdx = -1;
        renderGrid(); // refresh status kartu (misal abis dibaca)
    };

    window.toggleGrammar = (bi) => {
        openIdx = bi;
        markRead(bi);
        renderDetail(bi);
        openDetailPanel();
        renderGrid();
    };
    // [v3.6.2] toggleReibun/toggleCreator/bNotesTab dihapus — section sekarang
    // selalu tampil semua sekaligus, gak ada lagi collapse/tab-switch per bagian.
    window.toggleReibunArti = (bi, ri) => {
        const el = document.getElementById(`reibun-arti-${bi}-${ri}`);
        const btn = document.getElementById(`reibun-btn-${bi}-${ri}`);
        if (!el) return;
        el.classList.toggle('show');
        if (btn) btn.innerHTML = el.classList.contains('show') ? `${icon('eyeOff',13)} ${T('bunpou.hideArti','Tutup arti')}` : `${icon('eye',13)} ${T('bunpou.reveal','Lihat arti')}`;
    };
    window.reibunNav = (bi, dir) => {
        reibunIdx[bi] = (reibunIdx[bi] || 0) + dir;
        renderDetail(bi);
    };
    window.reibunSpeak = (bi, ri) => {
        const b = lesson.bunpou[bi];
        const reibuns = extractReibun(b?.p || '');
        const jp = reibuns[ri]?.jp;
        if (!jp) return;
        const btn = document.getElementById(`reibun-speak-${bi}-${ri}`);
        speakKotobaWord(jp + '。');
        // Feedback singkat biar user tau tombolnya kepencet, tanpa nunggu event 'end' dari speechSynthesis
        if (btn) {
            btn.classList.add('speaking');
            setTimeout(() => btn.classList.remove('speaking'), 1200);
        }
    };
    window.reibunCopy = (bi, ri) => {
        const b = lesson.bunpou[bi];
        const reibuns = extractReibun(b?.p || '');
        const jp = reibuns[ri]?.jp;
        if (!jp) return;
        const btn = document.getElementById(`reibun-copy-${bi}-${ri}`);
        const done = () => { if (btn) { btn.innerHTML = `${icon('check',13)} ${T('bunpou.copied','Tersalin')}`; btn.classList.add('copied'); setTimeout(() => { btn.innerHTML = `${icon('copyIcon',13)} ${T('bunpou.copy','Salin')}`; btn.classList.remove('copied'); }, 1500); } };
        if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(jp + '。').then(done).catch(() => {}); }
    };
    window.creatorOnInput = (bi, val) => { creatorInputs[bi] = val; };
    window.creatorCheck = (bi) => {
        const inp = document.getElementById(`creator-input-${bi}`);
        const val = inp ? inp.value : (creatorInputs[bi] || '');
        creatorInputs[bi] = val;
        creatorFeedback[bi] = validateCreator(val, lesson.bunpou[bi]);
        renderDetail(bi);
        // scroll feedback into view
        setTimeout(() => document.getElementById(`creator-input-${bi}`)?.scrollIntoView({block:'nearest'}), 50);
    };
    window.creatorClear = (bi) => {
        creatorInputs[bi] = '';
        creatorFeedback[bi] = undefined;
        renderDetail(bi);
    };
    window.startBunpouDrill = (bunpouIdx) => {
        const lesson = getCurrentLesson();
        if (!lesson || !lesson.bunpou[bunpouIdx]) return;
        // [v3.6.2] Auto-close panel detail dulu sebelum pindah ke Renshu — gak perlu tutup manual lagi
        if (typeof closeGrammarDetail === 'function') closeGrammarDetail();
        switchSubTab('renshu');
        startRenshuBunpouFocus(lesson.bunpou[bunpouIdx]);
    };
    window.markPracticed = (bi) => {
        const key = lessonKey(bi);
        const prev = STATE.bunpouProgress[key] || {};
        STATE.bunpouProgress[key] = { ...prev, practiced: true, lastStudied: new Date().toISOString().slice(0,10) };
        STATE.save();
    };
    renderGrid();
}

function escHTML(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ═══════════════════════════════════════════════════════════
// HINT TOGGLE (Isi Kalimat & Vocab)
// ═══════════════════════════════════════════════════════════
window.toggleDrillHint = () => {
    const hint = document.getElementById('drill-hint-text');
    const btn  = document.getElementById('hint-eye-btn');
    if (!hint) return;
    const visible = hint.style.display !== 'none';
    hint.style.display = visible ? 'none' : '';
    if (btn) btn.innerHTML = visible ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg> ' + T('renshu.showHint','Lihat Hint') : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 8 10 8a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/></svg> ' + T('renshu.hideHint','Sembunyikan Hint');
};

// ═══════════════════════════════════════════════════════════
// DAILY VOCAB REVIEW
// ═══════════════════════════════════════════════════════════
// [REMOVED v3.6] Fitur 'Review Vocab Hari Ini' (Daily Vocab Review widget) dihapus sesuai permintaan.


// ═══════════════════════════════════════════════════════════
// CHAPTER PICKER
// ═══════════════════════════════════════════════════════════
function renderChapterPicker() {
    const picker = document.getElementById('chapter-picker');
    if (!picker) return;
    const lessons = getLessons(STATE.activeBook);
    // ── ACCESS CONTROL: tandai lesson premium sebagai disabled ──
    picker.innerHTML = lessons.map((l, i) => {
        const locked = !canAccess('lesson', l.id);
        const label = locked ? `${lessonTitle(l)} [PREMIUM]` : `${lessonTitle(l)} \u2014 ${lessonTopic(l)}`;
        return `<option value="${i}"${i===STATE.currentLesson?' selected':''}${locked?' disabled':''}>${label}</option>`;
    }).join('');
    // Jika lesson aktif terkunci (misal setelah logout), reset ke lesson 1
    const curLesson = lessons[STATE.currentLesson];
    if (curLesson && !canAccess('lesson', curLesson.id)) {
        STATE.currentLesson = 0;
        picker.value = '0';
    }
    syncPickerTriggerLabels();
}

function renderBookPicker() {
    const picker = document.getElementById('book-picker');
    if (picker) picker.value = STATE.activeBook;
    syncPickerTriggerLabels();
}

// ═══════════════════════════════════════════════════════════
// CUSTOM PICKER SHEET — tampilan pengganti <select> native untuk
// "Pilih Buku" & "Pilih Pelajaran" di halaman Materi.
// Select asli (#book-picker / #chapter-picker) tetap ada di DOM (disembunyikan
// lewat .sr-only-select) dan tetap jadi satu-satunya sumber kebenaran — sheet
// ini cuma UI, tiap pilihan tetap lewat select.value + event 'change' yang sama
// persis seperti sebelumnya, jadi semua logic (switchBook/switchChapter/premium
// gate/revert) jalan tanpa berubah.
// ═══════════════════════════════════════════════════════════
function syncPickerTriggerLabels() {
    const bookSel  = document.getElementById('book-picker');
    const chapSel  = document.getElementById('chapter-picker');
    const bookLbl  = document.getElementById('book-picker-trigger-label');
    const chapLbl  = document.getElementById('chapter-picker-trigger-label');
    if (bookSel && bookLbl) bookLbl.textContent = bookSel.options[bookSel.selectedIndex]?.textContent || '—';
    if (chapSel && chapLbl) chapLbl.textContent = chapSel.options[chapSel.selectedIndex]?.textContent || '—';
    // [ADD] Sinkronkan jg label trigger "Pilih Pelajaran" di panel Kotoba
    const kLessonSel = document.getElementById('kotoba-lesson-filter');
    const kLessonLbl = document.getElementById('kotoba-lesson-filter-trigger-label');
    if (kLessonSel && kLessonLbl) kLessonLbl.textContent = kLessonSel.options[kLessonSel.selectedIndex]?.textContent || '—';
}
// [ADD] which -> id <select> yang terkait. 'kotobaLesson' dipakai panel Kotoba,
// 'book'/'chapter' tetap dipakai panel Materi seperti sebelumnya.
function pickerSelectIdFor(which) {
    if (which === 'kotobaLesson') return 'kotoba-lesson-filter';
    return which === 'book' ? 'book-picker' : 'chapter-picker';
}
window.openPickerSheet = (which) => {
    const selectId = pickerSelectIdFor(which);
    const select = document.getElementById(selectId);
    const listEl = document.getElementById('picker-sheet-list');
    const titleEl = document.getElementById('picker-sheet-title');
    const overlay = document.getElementById('picker-sheet-overlay');
    if (!select || !listEl || !overlay) return;
    if (titleEl) titleEl.textContent = which === 'book' ? T('materi.chooseBook','Pilih Buku') : T('materi.chooseLesson','Pilih Pelajaran');
    listEl.innerHTML = Array.from(select.options).map((opt, i) => {
        const selected = opt.selected || i === select.selectedIndex;
        const locked = opt.disabled;
        return `<button type="button" class="picker-sheet-item${selected ? ' selected' : ''}${locked ? ' locked' : ''}"
                  onclick="choosePickerOption('${which}', ${i})">
          <span class="picker-sheet-item-radio"></span>
          <span class="picker-sheet-item-label">${escHTML(opt.textContent)}</span>
        </button>`;
    }).join('');
    overlay.classList.add('open');
    document.getElementById(`${selectId}-trigger`)?.classList.add('open');
};
window.choosePickerOption = (which, idx) => {
    const selectId = pickerSelectIdFor(which);
    const select = document.getElementById(selectId);
    if (!select) return;
    select.selectedIndex = idx;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    closePickerSheet();
    syncPickerTriggerLabels();
};
window.closePickerSheet = () => {
    document.getElementById('picker-sheet-overlay')?.classList.remove('open');
    document.getElementById('book-picker-trigger')?.classList.remove('open');
    document.getElementById('chapter-picker-trigger')?.classList.remove('open');
    document.getElementById('kotoba-lesson-filter-trigger')?.classList.remove('open');
};

function switchChapter(idx) {
    // ── ACCESS CONTROL GATE ──
    const lessons = getLessons(STATE.activeBook);
    const lessonId = lessons[idx]?.id;
    if (!_requireAccess('lesson', lessonId, 'switchChapter')) {
        // Reset picker ke lesson yang sebelumnya valid
        const picker = document.getElementById('chapter-picker');
        if (picker) picker.value = String(STATE.currentLesson);
        return;
    }
    STATE.currentLesson = idx;
    STATE.currentCard = 0;
    STATE.save();
    renderFlashcard();
    renderVocabList();
    renderBunpou();
    updateHeaderChapter();
}

function switchBook(book) {
    // Buku II is premium content
    if (book === 'book2' && !isPremiumUser()) {
        showPremiumModal();
        // Revert book picker
        const picker = document.getElementById('book-picker');
        if (picker) picker.value = STATE.activeBook;
        return;
    }
    // ── ACCESS CONTROL: Buku II semua lesson adalah premium (>3) ──
    const firstLesson = (DB[book] || [])[0];
    if (firstLesson && !canAccess('lesson', firstLesson.id)) {
        showPremiumModal();
        // Reset book picker ke pilihan sebelumnya
        const picker = document.getElementById('book-picker');
        if (picker) picker.value = STATE.activeBook;
        return;
    }
    STATE.activeBook = book;
    STATE.currentLesson = 0;
    STATE.currentCard = 0;
    STATE.save();
    renderChapterPicker();
    renderBookPicker();
    renderChapterListHome();
    switchChapter(0);
    navigateTo('materi');
}

// switchBookHome: ganti buku dari halaman Home TANPA navigasi ke materi
function switchBookHome(book) {
    if (book === 'book2' && !isPremiumUser()) {
        showPremiumModal();
        return;
    }
    const firstLesson = (DB[book] || [])[0];
    if (firstLesson && !canAccess('lesson', firstLesson.id)) {
        showPremiumModal();
        return;
    }
    STATE.activeBook = book;
    STATE.currentLesson = 0;
    STATE.currentCard = 0;
    STATE.save();
    renderChapterListHome();
    renderChapterPicker();
    renderBookPicker();
    // Update visual active state tombol buku
    document.querySelectorAll('.book-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.getElementById('btn-book' + (book === 'book1' ? '1' : '2'));
    if (activeBtn) activeBtn.classList.add('active');
}

function updateHeaderChapter() {
    const lesson = getCurrentLesson();
    const el = document.getElementById('header-chapter');
    if (el && lesson) el.textContent = lessonTitle(lesson) + ' — ' + lessonTopic(lesson);
}

// ═══════════════════════════════════════════════════════════
// CHAPTER LIST (Dashboard)
// ═══════════════════════════════════════════════════════════
function renderChapterListHome() {
    const container = document.getElementById('chapter-list-home');
    if (!container) return;
    const lessons = getLessons(STATE.activeBook);
    container.innerHTML = lessons.map((l, i) => {
        const locked = isLessonLocked(l.id);
        const learnedInLesson = l.vocab.filter(v => STATE.learnedCards.has(learnedKey(v))).length;
        const pct = l.vocab.length ? Math.round((learnedInLesson / l.vocab.length) * 100) : 0;
        const isCurrent = (i === STATE.currentLesson);
        const clickFn = locked ? 'showPremiumModal()' : `openChapterFromDashboard(${i})`;
        return `<div class="chapter-card${isCurrent&&!locked?' active':''}${locked?' locked':''}" onclick="${clickFn}" style="${locked?'opacity:.55;':''}">
          <div class="chapter-num">${locked?icon('lock',13):l.id}</div>
          <div class="chapter-info">
            <div class="chapter-title">${escHTML(lessonTitle(l))}</div>
            <div class="chapter-topic">${locked ? `<span style="color:var(--accent-adj);font-size:10px;font-weight:700;display:inline-flex;align-items:center;gap:3px">PREMIUM</span>` : escHTML(lessonTopic(l))}</div>
            ${locked ? '' : `<div class="chapter-progress-row">
              <div class="chapter-progress-bar"><div class="chapter-progress-fill" style="width:${pct}%"></div></div>
              <span class="chapter-progress-pct">${pct}%</span>
            </div>`}
          </div>
          <span class="chapter-arrow">›</span>
        </div>`;
    }).join('');
    renderBookProgress();
}

function renderBookProgress() {
    ['book1', 'book2'].forEach(book => {
        const lessons = getLessons(book);
        const total = lessons.length;
        const doneCount = lessons.filter(l => {
            const learnedInLesson = l.vocab.filter(v => STATE.learnedCards.has(learnedKey(v))).length;
            return l.vocab.length && learnedInLesson === l.vocab.length;
        }).length;
        const pct = total ? Math.round((doneCount / total) * 100) : 0;
        const fill = document.getElementById(book + '-progress-fill');
        const text = document.getElementById(book + '-progress-text');
        if (fill) fill.style.width = pct + '%';
        if (text) text.textContent = TF('dash.doneOfTotal','{done} / {total} selesai',{done:doneCount,total:total});
    });
}

function openChapterFromDashboard(idx) {
    const lessons = getLessons(STATE.activeBook);
    const lessonId = lessons[idx]?.id;
    // ── ACCESS CONTROL GATE ──
    if (!_requireAccess('chapter', lessonId, 'openChapterFromDashboard')) return;
    STATE.currentLesson = idx;
    STATE.currentCard = 0;
    STATE.currentTab = 'flashcard';
    renderChapterPicker();
    renderFlashcard();
    renderVocabList();
    renderBunpou();
    updateHeaderChapter();
    navigateTo('materi');
    switchSubTab('flashcard');
}

// ═══════════════════════════════════════════════════════════
// SUB TABS (Materi page)
// ═══════════════════════════════════════════════════════════
function switchSubTab(tab) {
    STATE.currentTab = tab;
    // [ADDITIVE] Re-init sort order saat masuk flashcard (lesson mungkin berubah)
    if (tab === 'flashcard') {
        var _fcL = getCurrentLesson();
        if (_fcL && STATE.fcLessonId !== _fcL.id) {
            STATE.currentCard = 0;
            initFCOrder(_fcL);
        }
    }
    ['flashcard','kosakata','bunpou','renshu'].forEach(t => {
        const el = document.getElementById('tab-' + t);
        if (el) el.style.display = t === tab ? '' : 'none';
    });
    document.querySelectorAll('.sub-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (tab === 'bunpou') {
        // Gate: if current lesson is premium-locked, renderBunpou handles it internally.
        // Call unconditionally — the hard gate inside renderBunpou shows locked UI.
        renderBunpou();
    }
    if (tab === 'kosakata') renderVocabList(document.getElementById('filter-input')?.value || '');
    if (tab === 'renshu') renderRenshuHome();
}

// ═══════════════════════════════════════════════════════════
// QUIZ
// ═══════════════════════════════════════════════════════════
// [BUG FIX v3.7.1] Dulu ada 2 deklarasi function startQuiz() di file ini —
// yang lama (dead code, gak pernah kepanggil karena ke-shadow oleh deklarasi
// kedua di bawah) sudah dihapus. Definisi asli ada di dekat startVocabQuiz().

function restoreQuizUI() {
    const wrap = document.getElementById('quiz-card-wrap');
    if (!wrap) return;
    const hub = document.getElementById('quiz-hub-tabs');
    if (hub) hub.style.display = 'none';
    wrap.innerHTML = `
      <div class="qz-top">
        <button type="button" class="qz-x" onclick="backToQuizChapterSelect()" aria-label="${T('quiz.changeLesson','Ganti Bab')}">${fcxSvg('x','none',2.2)}</button>
        <div class="qz-bar"><i id="quiz-prog-fill" style="width:0%"></i></div>
        <span class="qz-cnt"><b id="quiz-score-badge">1/1</b></span>
      </div>
      <div class="qz-card" id="quiz-question-wrap">
        <span class="qz-lab">${T('quiz.whatMeans','Apa arti kata ini?')}</span>
        <div class="qz-jp" id="quiz-jp">—</div>
        <div class="qz-sub" id="quiz-sub"></div>
      </div>
      <div class="qz-opts" id="quiz-options"></div>
      <div class="qz-score">${T('quiz.correctLbl','Benar')} <b id="quiz-score-num">0</b></div>`;
}

function backToQuizChapterSelect() {
    const sel = document.getElementById('quiz-chapter-select');
    const wrap = document.getElementById('quiz-card-wrap');
    const hub = document.getElementById('quiz-hub-tabs');
    if (sel) sel.style.display = '';
    if (wrap) wrap.style.display = 'none';
    if (hub) hub.style.display = '';
}

function renderQuizQuestion() {
    if (STATE.quizIndex >= STATE.quizData.length) { renderQuizResult(); return; }
    const q = STATE.quizData[STATE.quizIndex];
    const n = STATE.quizData.length;
    const badgeEl = document.getElementById('quiz-score-badge');
    if (badgeEl) badgeEl.textContent = (STATE.quizIndex+1) + '/' + n;
    const scoreEl = document.getElementById('quiz-score-num');
    if (scoreEl) scoreEl.textContent = STATE.quizScore;
    const progFill = document.getElementById('quiz-prog-fill');
    if (progFill) progFill.style.width = (STATE.quizIndex/n*100)+'%';
    const jpEl = document.getElementById('quiz-jp');
    if (jpEl) {
        let main;
        if (q.kanji && q.kana) {
            if (STATE.showFurigana) {
                jpEl.innerHTML = `<ruby>${escHTML(q.kanji)}<rt>${escHTML(q.kana)}</rt></ruby>`;
            } else {
                jpEl.textContent = q.kanji;
            }
            main = q.kanji;
        } else {
            main = q.kana || '—';
            jpEl.textContent = main;
        }
        const L = [...String(main)].length;
        jpEl.classList.toggle('md', L > 5 && L <= 9);
        jpEl.classList.toggle('sm', L > 9);
    }
    const subEl = document.getElementById('quiz-sub');
    if (subEl) subEl.textContent = (q.romaji && STATE.showRomaji) ? q.romaji : '';
    const optsEl = document.getElementById('quiz-options');
    if (optsEl) {
        optsEl.classList.remove('done');
        const ans = q.ansDisp != null ? q.ansDisp : q.arti;
        optsEl.innerHTML = q.opts.map((opt,i) =>
            `<button type="button" class="qz-opt" data-v="${escHTML(opt).replace(/"/g,'&quot;')}" onclick="handleQuizAnswer(this,'${escJsAttr(opt)}','${escJsAttr(ans)}')"><span class="qz-k">${'ABCD'[i]||i+1}</span><span class="qz-t">${escHTML(opt)}</span></button>`
        ).join('');
    }
}

function escAttr(s) { return String(s).replace(/'/g,'&#39;').replace(/"/g,'&quot;'); }
// For string arguments inside inline handlers: onclick="fn('${escJsAttr(x)}')".
// escAttr() alone breaks on apostrophes (browser decodes &#39; back to ' before running the JS).
function escJsAttr(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/\r?\n/g, ' '); }

// ── [v3.5] Efek suara klik tombol umum — dikontrol toggle "Suara Tombol" di Setelan ──
let _clickAudioCtx = null;
function _getSharedAudioCtx() {
    if (!_clickAudioCtx) _clickAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (_clickAudioCtx.state === 'suspended') _clickAudioCtx.resume().catch(()=>{});
    return _clickAudioCtx;
}

function playQuizSound(correct) {
    // [v3.5] Suara quiz sekarang SELALU nyala otomatis, gak lagi ikut toggle "Suara Tombol"
    // (toggle itu sekarang khusus buat efek klik tombol umum — lihat playClickSound())
    // [FIX] Sebelumnya bikin `new AudioContext()` BARU setiap kali dipanggil dan gak
    // pernah di-close — di WebView Android ini numpuk jadi leak resource native audio
    // dan bisa bikin app makin lag/nge-lag/freeze makin lama makin kepake. Sekarang
    // reuse satu shared AudioContext yang sama kayak suara klik tombol.
    try {
        const ctx = _getSharedAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        if (correct) {
            osc.frequency.setValueAtTime(523, ctx.currentTime);       // C5
            osc.frequency.setValueAtTime(659, ctx.currentTime + 0.1); // E5
            osc.frequency.setValueAtTime(784, ctx.currentTime + 0.2); // G5
            gain.gain.setValueAtTime(0.18, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
            osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.45);
        } else {
            osc.frequency.setValueAtTime(330, ctx.currentTime);
            osc.frequency.setValueAtTime(220, ctx.currentTime + 0.15);
            gain.gain.setValueAtTime(0.18, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
            osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.35);
        }
    } catch(e) {}
}

function playClickSound() {
    if (!window._soundOn) return;
    try {
        const ctx = _getSharedAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(680, ctx.currentTime);
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.07);
    } catch(e) {}
}

// ── [FIX] Warm-up TTS engine + AudioContext di sentuhan pertama user ──
// Delay pas pertama kali pencet tombol speaker (TTS) disebabkan Android TextToSpeech
// service baru "cold start" saat speechSynthesis.speak() PERTAMA dipanggil — proses
// itu makan waktu ~0.5-1 detik. Sama juga AudioContext pertama kali dibuat (dipakai
// suara klik/quiz). Dengan "memanaskan" keduanya di sentuhan/tap PERTAMA user di
// mana pun (bukan langsung saat halaman dibuka, supaya tetap masuk syarat user-gesture
// browser buat izin audio), waktu user beneran mencet tombol speaker/dengar suara
// sentuhan pertama, engine-nya udah siap — nggak ada delay lagi.
function _primeAudioEngines() {
    try {
        if (window.speechSynthesis) {
            window.speechSynthesis.getVoices();
            const warm = new SpeechSynthesisUtterance(' ');
            warm.volume = 0;
            warm.lang = 'ja-JP';
            window.speechSynthesis.speak(warm);
        }
    } catch (e) {}
    try { _getSharedAudioCtx(); } catch (e) {}
}
document.addEventListener('touchstart', _primeAudioEngines, { once: true, passive: true });
document.addEventListener('pointerdown', _primeAudioEngines, { once: true });

// Global delegated listener — otomatis kena semua button/nav-item/elemen ber-role interaktif,
// gak perlu tambah onclick manual di ratusan tempat.
document.addEventListener('click', (e) => {
    const target = e.target.closest('button, .nav-item, [role="button"], .kotoba-chip, .kotoba-book-btn, .kotoba-action-btn, .card-flashcard');
    if (target) playClickSound();
}, true);

function handleQuizAnswer(btn, selected, correct) {
    const optsEl = document.getElementById('quiz-options');
    if (!optsEl || optsEl.classList.contains('done')) return;
    optsEl.classList.add('done');
    const isRight = selected === correct;
    optsEl.querySelectorAll('.qz-opt').forEach(b => {
        if (b.dataset.v === correct) b.classList.add('correct');
        else if (b === btn && !isRight) b.classList.add('wrong');
    });
    if (isRight) STATE.quizScore++;
    try {
        const _q = STATE.quizData[STATE.quizIndex], _id = _q && _q._lid;
        if (_id != null) { const t = (STATE.quizTally = STATE.quizTally || {}); t[_id] = t[_id] || {n:0,c:0}; t[_id].n++; if (isRight) t[_id].c++; }
    } catch(e) {}
    const scoreEl = document.getElementById('quiz-score-num');
    if (scoreEl) scoreEl.textContent = STATE.quizScore;
    playQuizSound(isRight);
    setTimeout(() => { STATE.quizIndex++; renderQuizQuestion(); }, isRight ? 800 : 1300);
}

// Hasil sesi quiz (dipakai Quiz Kosakata & Tes Kanji): cincin skor + dua tombol.
function qzResultHTML(o) {
    const pct = o.total ? Math.round(o.score / o.total * 100) : 0;
    const C = 2 * Math.PI * 52, off = C * (1 - pct / 100);
    const msg = pct >= 90 ? T('quiz.res1','Luar biasa! Sangat bagus!') :
                pct >= 70 ? T('kana.res2','Kerja bagus! Terus berlatih!') :
                pct >= 50 ? T('kana.res3','Bagus! Ulangi yang keliru ya.') :
                            T('kana.res4','Semangat! Pelajari flashcard dulu.');
    return `
      <div class="qz-res">
        <div class="qz-ring">
          <svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 60 60)"/></svg>
          <div class="qz-ring-t"><b>${o.score}</b><span>/${o.total}</span></div>
        </div>
        <div class="qz-res-msg">${escHTML(msg)}</div>
        <div class="qz-res-sub">${TF('kanji.pctCorrect','{pct}% benar',{pct:pct})}</div>
        <div class="qz-res-btns">
          <button type="button" class="qz-btn pri" onclick="${o.retry}">${fcxSvg('review','none',2)}<span>${T('quiz.retry','Coba Lagi')}</span></button>
          <button type="button" class="qz-btn" onclick="${o.back}"><span>${o.backLabel}</span></button>
        </div>
      </div>`;
}

// Rekor kuis per pelajaran (dipakai Roadmap): akurasi terbaik dari satu sesi
// yang memuat >=3 soal pelajaran tsb. Lulus = akurasi >= 70%.
const QUIZ_BEST = (() => {
    const K = 'mnn_quiz_best_v1';
    const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch(e) { return {}; } };
    function commit(tally) {
        if (!tally) return;
        const all = read(); let ch = false;
        Object.keys(tally).forEach(id => {
            const t = tally[id]; if (!t || t.n < 3) return;
            const a = Math.round(t.c / t.n * 100);
            if (!all[id] || a > (all[id].a || 0)) { all[id] = { a, n: t.n }; ch = true; }
        });
        if (ch) { try { localStorage.setItem(K, JSON.stringify(all)); } catch(e) {} try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {} }
    }
    const passed = (id) => { const e = read()[id]; return !!(e && e.a >= 70); };
    return { commit, read, passed };
})();
window.QUIZ_BEST = QUIZ_BEST;

function renderQuizResult() {
    const wrap = document.getElementById('quiz-card-wrap');
    if (!wrap) return;
    if (!STATE._tallyDone) { STATE._tallyDone = true; QUIZ_BEST.commit(STATE.quizTally); }
    wrap.innerHTML = qzResultHTML({
        score: STATE.quizScore, total: STATE.quizData.length,
        retry: 'startVocabQuiz(window._qzCount)', back: 'backToQuizChapterSelect()',
        backLabel: T('quiz.anotherLesson','Pilih Bab Lain')
    });
}

// ═══════════════════════════════════════════════════════════
// KANA TRAINER
// ═══════════════════════════════════════════════════════════
const KANA_FILTERS = [
    { key: 'all',      label: 'Semua' },
    { key: 'hiragana', label: 'Hiragana' },
    { key: 'katakana', label: 'Katakana' },
    { key: 'dakuten',  label: 'Dakuten' },
    { key: 'yoon',     label: 'Yoon' },
    { key: 'favorite', label: 'Favorit' },
];

// v3.9.1: ikon garis (line-icon) senada dgn kartu statistik dashboard —
// dipakai di kana-metric-card supaya nggak pakai emoji lagi.
const KANA_ICONS = {
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
};

// v3.9: unified filter — combines script + category + favorit into a single
// chip row (STATE.kanaFilter) instead of separate script tabs / cat checkboxes.
function kanaGetFilteredCards() {
    const filter = STATE.kanaFilter || 'all';
    if (filter === 'favorite') {
        const all = kanaGetCards('both', { basic: true, dakuten: true, combo: true });
        return all.filter(x => STATE.kanaFav && STATE.kanaFav[x.c]);
    }
    if (filter === 'dakuten')  return kanaGetCards('both', { basic: false, dakuten: true,  combo: false });
    if (filter === 'yoon')     return kanaGetCards('both', { basic: false, dakuten: false, combo: true  });
    if (filter === 'hiragana') return kanaGetCards('hiragana', { basic: true, dakuten: true, combo: true });
    if (filter === 'katakana') return kanaGetCards('katakana', { basic: true, dakuten: true, combo: true });
    return kanaGetCards('both', { basic: true, dakuten: true, combo: true });
}

function kanaSetFilter(key) {
    STATE.kanaFilter = key;
    STATE.save();
    closeKanaPanel();
    updateKanaStats();
}

function kanaToggleFav(c) {
    if (!STATE.kanaFav) STATE.kanaFav = {};
    if (STATE.kanaFav[c]) delete STATE.kanaFav[c];
    else STATE.kanaFav[c] = true;
    STATE.save();
}

// ── Daily / weekly activity tracker (drives "Kartu Dilihat" & mini bar chart) ──
function _kanaToday() { return new Date().toISOString().slice(0, 10); }
function kanaTrackActivity(c) {
    const today = _kanaToday();
    let d = {};
    try { d = JSON.parse(localStorage.getItem('mnn_kana_daily') || '{}'); } catch (e) {}
    if (d.date !== today) d = { date: today, seen: [] };
    if (c && !d.seen.includes(c)) d.seen.push(c);
    try { localStorage.setItem('mnn_kana_daily', JSON.stringify(d)); } catch (e) {}
    let w = {};
    try { w = JSON.parse(localStorage.getItem('mnn_kana_weekly') || '{}'); } catch (e) {}
    w[today] = (w[today] || 0) + 1;
    const keys = Object.keys(w).sort();
    while (keys.length > 21) { delete w[keys.shift()]; }
    try { localStorage.setItem('mnn_kana_weekly', JSON.stringify(w)); } catch (e) {}
}
function kanaGetDailySeenCount() {
    const today = _kanaToday();
    try {
        const d = JSON.parse(localStorage.getItem('mnn_kana_daily') || '{}');
        return d.date === today ? (d.seen || []).length : 0;
    } catch (e) { return 0; }
}
function kanaGetWeeklyBars() {
    const dayLabels = MNN_I18N.getLang() === 'en'
        ? ['S', 'M', 'T', 'W', 'T', 'F', 'S']   // getDay(): 0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat
        : ['M', 'S', 'S', 'R', 'K', 'J', 'S'];  // getDay(): 0=Min 1=Sen 2=Sel 3=Rab 4=Kam 5=Jum 6=Sab
    let w = {};
    try { w = JSON.parse(localStorage.getItem('mnn_kana_weekly') || '{}'); } catch (e) {}
    const todayStr = _kanaToday();
    const out = [];
    for (let i = 6; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const ds = dt.toISOString().slice(0, 10);
        out.push({ label: dayLabels[dt.getDay()], count: w[ds] || 0, isToday: ds === todayStr });
    }
    return out;
}

// ── Kana daily missions ("Misi Hari Ini") ──
function _kanaMissionState() {
    const today = _kanaToday();
    let m = {};
    try { m = JSON.parse(localStorage.getItem('mnn_kana_mission') || '{}'); } catch (e) {}
    if (m.date !== today) m = { date: today, newHafal: [], quizChoiceDone: 0, sulitReviewed: 0, claimed: false };
    if (!m.newHafal) m.newHafal = [];
    return m;
}
function _kanaMissionSave(m) { try { localStorage.setItem('mnn_kana_mission', JSON.stringify(m)); } catch (e) {} }
function kanaMissionNoteHafal(c) {
    const m = _kanaMissionState();
    if (!m.newHafal.includes(c)) m.newHafal.push(c);
    _kanaMissionSave(m);
}
function kanaMissionNoteQuizChoice() {
    const m = _kanaMissionState();
    m.quizChoiceDone = (m.quizChoiceDone || 0) + 1;
    _kanaMissionSave(m);
}
function kanaMissionNoteSulit() {
    const m = _kanaMissionState();
    m.sulitReviewed = (m.sulitReviewed || 0) + 1;
    _kanaMissionSave(m);
}
function kanaMissionClaim() {
    const m = _kanaMissionState();
    const done = m.newHafal.length >= 10 && m.quizChoiceDone >= 1 && m.sulitReviewed >= 5;
    if (!done || m.claimed) return;
    m.claimed = true;
    _kanaMissionSave(m);
    if (typeof GAMIFY !== 'undefined' && GAMIFY.addEXP) GAMIFY.addEXP('lesson');
    else alert('+50 XP!');
    updateKanaStats();
}

// ── Kartu Sulit (difficult cards) ──
function kanaGetDifficultCards() {
    const all = kanaGetCards('both', { basic: true, dakuten: true, combo: true });
    return all.filter(x => {
        const p = STATE.kanaProg[x.c];
        if (!p || p.seen < 2) return false;
        if (kanaIsHafal(x.c)) return false;
        return (p.correct / p.seen) < 0.6;
    }).sort((a, b) => {
        const pa = STATE.kanaProg[a.c], pb = STATE.kanaProg[b.c];
        return (pa.correct / pa.seen) - (pb.correct / pb.seen);
    });
}
function startKanaDifficultReview() {
    const panel = document.getElementById('kana-panel');
    if (!panel) return;
    panel.style.display = '';
    const cards = kanaGetDifficultCards();
    if (!cards.length) { panel.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('checkbadge')}</div><div class="empty-state-text">Tidak ada kartu sulit saat ini. Kerja bagus!</div></div>`; panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    renderKanaQuiz(panel, cards, 'choice', { difficultMode: true });
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderKanaMission() {
    const el = document.getElementById('kana-mission-card');
    if (!el) return;
    const m = _kanaMissionState();
    const items = [
        { label: T('kana.m1','Hafalkan 10 kartu baru'), cur: Math.min(m.newHafal.length, 10), total: 10 },
        { label: T('kana.m2','Main Quiz Pilihan 1x'),   cur: Math.min(m.quizChoiceDone, 1),   total: 1 },
        { label: T('kana.m3','Review 5 kartu sulit'),   cur: Math.min(m.sulitReviewed, 5),    total: 5 },
    ];
    const allDone = items.every(i => i.cur >= i.total);
    el.innerHTML = `
      <div class="kana-mission-card">
        <div class="kana-mission-head"><span class="kana-mission-title">${T('kana.missionTitle','Misi Hari Ini')}</span></div>
        <div class="kana-mission-list">
          ${items.map(i => `<div class="kana-mission-item${i.cur >= i.total ? ' is-done' : ''}">
            <span class="kana-mission-check">${i.cur >= i.total ? '✓' : ''}</span>
            <span class="kana-mission-text">${escHTML(i.label)}</span>
            <span class="kana-mission-count">${i.cur}/${i.total}</span>
          </div>`).join('')}
        </div>
        <div class="kana-mission-reward">
          <span>${T('kana.reward','Reward')}</span>
          <button class="kana-mission-claim" ${(!allDone || m.claimed) ? 'disabled' : ''} onclick="kanaMissionClaim()">${m.claimed ? T('kana.claimed','Diklaim') : '+50 XP'}</button>
        </div>
      </div>`;
}

function renderKanaDifficultBanner() {
    const el = document.getElementById('kana-difficult-banner');
    if (!el) return;
    const diff = kanaGetDifficultCards();
    if (!diff.length) { el.innerHTML = ''; return; }
    el.innerHTML = `
      <div class="kana-difficult-banner">
        <div class="kana-difficult-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg></div>
        <div class="kana-difficult-body">
          <div class="kana-difficult-title">${TF('kana.diffTitle','{n} kartu belum dikuasai',{n:diff.length})}</div>
          <div class="kana-difficult-sub">${T('kana.diffSub','Yuk review agar semakin kuat!')}</div>
        </div>
        <button class="kana-difficult-btn" onclick="startKanaDifficultReview()">Review Sekarang →</button>
      </div>`;
}

function updateKanaStats() {
    const allKana = Object.values(KANA_D).flatMap(s => Object.values(s).flat());
    const totalAll = allKana.length;
    const mastered = allKana.filter(x => kanaIsHafal(x.c)).length;
    const cards = kanaGetFilteredCards();
    const pct = totalAll ? Math.round((mastered / totalAll) * 100) : 0;
    const gd = (typeof GAMIFY !== 'undefined' && GAMIFY.getData) ? GAMIFY.getData() : {};
    const streak = gd.currentStreak || 0;
    const seenToday = kanaGetDailySeenCount();

    // Weekly progress card
    const weeklyEl = document.getElementById('kana-weekly-card');
    if (weeklyEl) {
        const bars = kanaGetWeeklyBars();
        const maxCount = Math.max(1, ...bars.map(b => b.count));
        weeklyEl.innerHTML = `
          <div class="kana-weekly-card">
            <div class="kana-weekly-left">
              <div class="kana-weekly-pct">${pct}%</div>
              <div class="kana-weekly-sub">${totalAll} ${T('kana.cardsUnit','kartu')} • ${mastered} ${T('kana.memorizedUnit','hafal')}</div>
              <div class="kana-weekly-track"><div class="kana-weekly-fill" style="width:${pct}%"></div></div>
            </div>
            <div class="kana-weekly-bars">
              ${bars.map(b => {
                const h = Math.max(4, Math.round((b.count / maxCount) * 34));
                return `<div class="kana-weekly-bar-col">
                  <div class="kana-weekly-bar${b.isToday ? ' is-today' : ''}" style="height:${h}px"></div>
                  <span class="kana-weekly-bar-label${b.isToday ? ' is-today' : ''}">${escHTML(b.label)}</span>
                </div>`;
              }).join('')}
            </div>
          </div>`;
    }

    // Metric cards: streak/hafal, hari ini, total kartu
    const metricsEl = document.getElementById('kana-metrics');
    if (metricsEl) {
        metricsEl.innerHTML = `
          <div class="kana-metric-card kmc-green">
            <div class="kana-metric-top"><span class="kana-metric-icon">${KANA_ICONS.flame}</span>${streak > 0 ? `<span class="kana-metric-badge">${streak} ${T('kana.daysUnit','hari')}</span>` : ''}</div>
            <div class="kana-metric-val">${mastered}</div>
            <div class="kana-metric-label">${T('kotoba.learned2','Sudah Hafal')}</div>
          </div>
          <div class="kana-metric-card kmc-orange">
            <div class="kana-metric-top"><span class="kana-metric-icon">${KANA_ICONS.calendar}</span></div>
            <div class="kana-metric-val">${seenToday}</div>
            <div class="kana-metric-label">${T('kana.cardsSeen','Kartu Dilihat')}</div>
          </div>
          <div class="kana-metric-card kmc-blue">
            <div class="kana-metric-top"><span class="kana-metric-icon">${KANA_ICONS.book}</span></div>
            <div class="kana-metric-val">${cards.length}</div>
            <div class="kana-metric-label">${T('kana.activeCards','Kartu Aktif')}</div>
          </div>`;
    }

    // Filter chips
    const chipsEl = document.getElementById('kana-filter-chips');
    if (chipsEl) {
        const filter = STATE.kanaFilter || 'all';
        chipsEl.innerHTML = KANA_FILTERS.map(f => {
            const lbl = f.key === 'all' ? T('common.all','Semua') : f.key === 'favorite' ? T('kotoba.favorite','Favorit') : f.label;
            return `<button class="kana-filter-chip${filter === f.key ? ' active' : ''}" onclick="kanaSetFilter('${f.key}')">${escHTML(lbl)}</button>`;
        }).join('');
    }

    // Progress per kategori
    const catEl = document.getElementById('kana-cat-progress');
    if (catEl) {
        const hirBasic = KANA_D.hiragana.basic, katBasic = KANA_D.katakana.basic;
        const dakAll = [...KANA_D.hiragana.dakuten, ...KANA_D.katakana.dakuten];
        const rows = [
            { label: 'Hiragana', icon: 'あ', color: '#e03c4c', items: hirBasic },
            { label: 'Katakana', icon: 'ア', color: '#4a9eff', items: katBasic },
            { label: 'Dakuten',  icon: '゛', color: '#a78bfa', items: dakAll },
        ];
        catEl.innerHTML = rows.map(r => {
            const mst = r.items.filter(x => kanaIsHafal(x.c)).length;
            const p = r.items.length ? Math.round((mst / r.items.length) * 100) : 0;
            return `<div class="kana-cat-row">
              <div class="kana-cat-icon" style="background:${r.color};color:#fff">${r.icon}</div>
              <div class="kana-cat-body">
                <div class="kana-cat-row-top"><span>${escHTML(r.label)}</span><span>${p}%</span></div>
                <div class="kana-cat-track"><div class="kana-cat-fill" style="width:${p}%;background:${r.color}"></div></div>
              </div>
              <div class="kana-cat-frac">${mst}/${r.items.length}</div>
            </div>`;
        }).join('');
    }

    renderKanaMission();
    renderKanaDifficultBanner();
}

function startKanaMode(mode) {
    const panel = document.getElementById('kana-panel');
    if (!panel) return;
    panel.style.display = '';
    const cards = kanaGetFilteredCards();
    if (!cards.length) { panel.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('layers')}</div><div class="empty-state-text">${T('kana.noCards','Tidak ada kartu untuk filter ini. Coba pilih filter lain.')}</div></div>`; panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }

    if (mode === 'flash') renderKanaFlash(panel, cards);
    else if (mode === 'quiz-choice') renderKanaQuiz(panel, cards, 'choice');
    else if (mode === 'quiz-type') renderKanaQuiz(panel, cards, 'type');
    else if (mode === 'chart') renderKanaChart(panel);
    else if (mode === 'progress') renderKanaProgress(panel);
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}


// Header sesi bergaya Quiz: tombol keluar + bar progres + penghitung
function qzTopHTML(closeFn, pct, cnt) {
    return `<div class="qz-top">
      <button type="button" class="qz-x" onclick="${closeFn}" aria-label="${T('profile.back','Kembali')}">${fcxSvg('x','none',2.2)}</button>
      <div class="qz-bar"><i style="width:${Math.max(0,Math.min(100,pct)).toFixed(1)}%"></i></div>
      <span class="qz-cnt">${cnt}</span>
    </div>`;
}

function renderKanaFlash(panel, cards) {
    const deck = shuffle(cards);
    let idx = 0;
    let flipped = false;
    const render = () => {
        const card = deck[idx % deck.length];
        const isHafal = !!(STATE.kanaHafal && STATE.kanaHafal[card.c]);
        const isFav = !!(STATE.kanaFav && STATE.kanaFav[card.c]);
        panel.innerHTML = `
          ${qzTopHTML('closeKanaPanel()', ((idx%deck.length)/deck.length)*100, '<b>'+(idx%deck.length+1)+'</b>/'+deck.length)}
          <div class="kana-flashcard" id="kana-fc" onclick="kanaFlip()">
            <span class="card-known-badge" style="display:${isHafal?'block':'none'}">${T('kotoba.alreadyLearned','Hafal')}</span>
            <div class="kana-big">${card.c}</div>
            ${flipped ? `<div class="kana-rom-reveal">${card.r}</div>` : ''}
            <div class="kana-fc-hint">${flipped?T('kana.tapBack','Ketuk untuk kembali'):T('kana.tapRomaji','Ketuk untuk lihat romaji')}</div>
          </div>
          ${fcxHTML({
            prev:'kfPrev()', next:'kfNext()',
            tools:[{fn:'kanaFavClick()', ic:'save', label:T('kotoba.favorite','Favorit'), aria:'Favorit', on:isFav},
                   {fn:'kfShuffle()', ic:'shuffle', label:T('kotoba.shuffle2','Acak'), aria:'Acak'}],
            learn:{fn:'kanaToggleHafal()', on:isHafal}
          })}`;
    };
    window.kanaFlip = () => { flipped = !flipped; render(); };
    // v3.9: favorit toggle — bintangi kana tertentu, muncul di filter "Favorit"
    window.kanaFavClick = () => {
        const card = deck[idx % deck.length];
        kanaToggleFav(card.c);
        render();
    };
    // v3.0.11: manual "Sudah Hafal" toggle — marks/unmarks the current kana
    // as memorized and updates the Hafal counter shown above the trainer.
    window.kanaToggleHafal = () => {
        const card = deck[idx % deck.length];
        if (!STATE.kanaHafal) STATE.kanaHafal = {};
        const wasHafal = !!STATE.kanaHafal[card.c];
        if (wasHafal) delete STATE.kanaHafal[card.c];
        else { STATE.kanaHafal[card.c] = true; kanaMissionNoteHafal(card.c); }
        STATE.save();
        updateKanaStats();
        render();
    };
    window.kfNext = () => { flipped = false; idx++; kanaTrackActivity(deck[idx % deck.length].c); updateKanaStats(); render(); };
    window.kfPrev = () => { flipped = false; idx = Math.max(0, idx - 1); render(); };
    window.kfShuffle = () => { flipped = false; idx = 0; deck.sort(()=>Math.random()-.5); render(); };
    kanaTrackActivity(deck[idx].c);
    updateKanaStats();
    render();
}

function renderKanaQuiz(panel, cards, mode, opts) {
    opts = opts || {};
    const deck = shuffle(cards);
    let idx = 0, ok = 0, no = 0, sel = null, inp = '', checked = false;
    const allR = deck.map(x => x.r);
    const getOpts = (card) => {
        const wrong = shuffle([...new Set(allR.filter(r => r !== card.r))]).slice(0,3);
        return shuffle([card.r, ...wrong]);
    };
    // Pre-generate opts for each card so shuffle order stays stable on re-render
    const deckOpts = deck.map(card => getOpts(card));
    const renderKanaQuizResult = () => {
        const total = deck.length;
        const pct = total ? Math.round((ok/total)*100) : 0;
        const _tier = pct >= 90 ? {n:'trophy',c:'#f59e0b'} : pct >= 70 ? {n:'award',c:'var(--accent-verb)'} : pct >= 50 ? {n:'checkbadge',c:'var(--accent-adj)'} : {n:'bookOpen',c:'var(--text-muted)'};
        const msg   = pct >= 90 ? T('kana.res1','Luar biasa! Hafal semua!') :
                      pct >= 70 ? T('kana.res2','Kerja bagus! Terus berlatih!') :
                      pct >= 50 ? T('kana.res3','Bagus! Ulangi yang keliru ya.') :
                                   T('kana.res4','Semangat! Pelajari flashcard dulu.');
        const modeFn = mode === 'choice' ? 'quiz-choice' : 'quiz-type';
        // v3.9: satu putaran Kuis Pilihan (non-difficult) menyelesaikan misi harian
        if (!opts.difficultMode && mode === 'choice' && !opts._resultCounted) {
            opts._resultCounted = true;
            kanaMissionNoteQuizChoice();
        }
        panel.innerHTML = qzResultHTML({
            score: ok, total,
            retry: opts.difficultMode ? 'startKanaDifficultReview()' : `startKanaMode('${modeFn}')`,
            back: 'closeKanaPanel()', backLabel: T('profile.back','Kembali')
        });
        updateKanaStats();
    };
    const render = () => {
        // FIX v3.0.9: previously idx kept incrementing forever and wrapped
        // around via `idx % deck.length`, so the quiz never ended — ok/no
        // counters could exceed the deck size (e.g. 211/208) and cards from
        // the start of the deck silently got an extra updateKanaProg() bump
        // on every extra lap. Show a result screen once the deck is done.
        if (idx >= deck.length) { renderKanaQuizResult(); return; }
        const card = deck[idx % deck.length];
        const qopts = deckOpts[idx % deck.length];
        const _top = qzTopHTML('closeKanaPanel()', (idx/deck.length)*100, '<b>'+(idx+1)+'</b>/'+deck.length);
        const _sc  = `<div class="qz-score">${T('quiz.correctLbl','Benar')} <b>${ok}</b> &nbsp;·&nbsp; ${T('kana.wrongLbl','Salah')} <b>${no}</b></div>`;
        if (mode === 'choice') {
            panel.innerHTML = `
              ${_top}
              <div class="qz-card kana-q-card">
                <span class="qz-lab">${escHTML(card.script)} · ${escHTML(card.cat)}</span>
                <div class="qz-jp kana-q-big">${card.c}</div>
              </div>
              <div class="qz-opts grid${sel?' done':''}">
                ${qopts.map(opt => {
                    let cls = 'qz-opt g';
                    if (sel) { if (opt === card.r) cls += ' correct'; else if (opt === sel) cls += ' wrong'; }
                    return `<button type="button" class="${cls}" onclick="kqChoice('${escJsAttr(opt)}','${escJsAttr(card.r)}')" ${sel?'disabled':''}><span class="qz-t">${escHTML(opt)}</span></button>`;
                }).join('')}
              </div>
              ${_sc}`;
        } else {
            const _right = checked && inp.trim().toLowerCase() === card.r.toLowerCase();
            panel.innerHTML = `
              ${_top}
              <div class="qz-card kana-q-card">
                <span class="qz-lab">${escHTML(card.script)} · ${escHTML(card.cat)}</span>
                <div class="qz-jp kana-q-big">${card.c}</div>
              </div>
              <input class="kana-type-input${checked?(_right?' k-ok':' k-no'):''}" id="kana-type-inp" value="${escAttr(inp)}" placeholder="${T('kana.typeRomaji','Ketik romaji...')}" autocomplete="off" autocorrect="off" oninput="kqTypeInput(this.value)" onkeydown="if(event.key==='Enter')kqTypeCheck()">
              ${checked ? `<div class="qz-fb ${_right?'ok':'bad'}"><b>${_right?T('quiz.right','Benar'):T('kanji.correctAns','Jawaban benar:')}</b>${_right?'':`<span><em>${escHTML(card.r)}</em></span>`}</div>` : ''}
              <button type="button" class="qz-btn pri wide" onclick="kqTypeCheck()"><span>${checked?T('kana.next','Lanjut'):T('kana.check','Cek Jawaban')}</span></button>
              ${_sc}`;
            // FIX v3.0.11: tapping "Cek Jawaban"/"Lanjut →" moves focus to the
            // button, which dismisses the mobile keyboard. Re-focus the text
            // input right after re-rendering so the keyboard stays open and
            // the user can keep typing/pressing Enter without manually
            // tapping the field again each round.
            requestAnimationFrame(() => {
                const inpEl = document.getElementById('kana-type-inp');
                if (inpEl) {
                    inpEl.focus();
                    const len = inpEl.value.length;
                    inpEl.setSelectionRange(len, len);
                }
            });
        }
    };
    window.kqChoice = (opt, correct) => {
        if (sel) return;
        sel = opt;
        const card = deck[idx%deck.length];
        const got = opt === correct;
        if (got) ok++; else no++;
        updateKanaProg(card.c, got);
        kanaTrackActivity(card.c);
        if (opts.difficultMode) kanaMissionNoteSulit();
        playQuizSound(got);
        render();
        setTimeout(() => { sel = null; idx++; render(); }, 900);
    };
    window.kqTypeInput = (v) => { inp = v; };
    window.kqTypeCheck = () => {
        const card = deck[idx%deck.length];
        if (checked) { checked = false; inp = ''; sel = null; idx++; render(); return; }
        checked = true;
        const got = inp.trim().toLowerCase() === card.r.toLowerCase();
        if (got) ok++; else no++;
        updateKanaProg(card.c, got);
        kanaTrackActivity(card.c);
        if (opts.difficultMode) kanaMissionNoteSulit();
        playQuizSound(got);
        render();
    };
    render();
}

function renderKanaChart(panel) {
    let tab = 'hiragana';
    const catNames = { basic:T('kana.cat.basic','Dasar'), dakuten:T('kana.cat.dakuten','Dakuten (bersuara)'), combo:T('kana.cat.combo','Kombinasi') };
    const cols = { basic: 5, dakuten: 5, combo: 3 };
    const render = () => {
        panel.innerHTML = `
          <div class="kn-head"><button type="button" class="qz-x" onclick="closeKanaPanel()" aria-label="${T('profile.back','Kembali')}">${fcxSvg('x','none',2.2)}</button><b>${T('kana.chart','Tabel Kana')}</b></div>
          <div class="kana-tab-row" style="margin-bottom:14px">
            <button class="kana-tab${tab==='hiragana'?' active':''}" onclick="kcTab('hiragana')">Hiragana</button>
            <button class="kana-tab${tab==='katakana'?' active':''}" onclick="kcTab('katakana')">Katakana</button>
          </div>
          ${Object.entries(KANA_D[tab]).map(([cat, items]) => `
            <div style="margin-bottom:18px">
              <div class="kana-cat-label"><span>${catNames[cat]}</span></div>
              <div class="kana-grid${cat==='combo'?' combo-grid':''}">
                ${items.map(x => `<div class="kana-cell">
                  <div class="kana-cell-char">${x.c}</div>
                  <div class="kana-cell-rom">${x.r}</div>
                </div>`).join('')}
              </div>
            </div>`).join('')}`;
    };
    window.kcTab = (t) => { tab = t; render(); };
    render();
}

function renderKanaProgress(panel) {
    let tab = 'hiragana';
    const catNames = { basic:T('kana.cat.basic','Dasar'), dakuten:T('kana.cat.dakuten','Dakuten (bersuara)'), combo:T('kana.cat.combo','Kombinasi') };
    const cols = { basic: 5, dakuten: 5, combo: 3 };
    const render = () => {
        panel.innerHTML = `
          <div class="kn-head"><button type="button" class="qz-x" onclick="closeKanaPanel()" aria-label="${T('profile.back','Kembali')}">${fcxSvg('x','none',2.2)}</button><b>${T('kana.progress','Progress Kana')}</b>
            <button type="button" class="kn-reset" onclick="if(confirm(T('kana.resetConfirm','Reset progress kana?'))){STATE.kanaProg={};STATE.kanaHafal={};STATE.save();updateKanaStats();renderKanaProgress(document.getElementById('kana-panel'))}">Reset</button></div>
          <div class="kana-tab-row" style="margin-bottom:14px">
            <button class="kana-tab${tab==='hiragana'?' active':''}" onclick="kpTab('hiragana')">Hiragana</button>
            <button class="kana-tab${tab==='katakana'?' active':''}" onclick="kpTab('katakana')">Katakana</button>
          </div>
          ${Object.entries(KANA_D[tab]).map(([cat, items]) => {
            const mst = items.filter(x => kanaIsHafal(x.c)).length;
            return `<div style="margin-bottom:18px">
              <div class="kana-cat-label"><span>${catNames[cat]}</span><span>${mst}/${items.length}</span></div>
              <div class="kana-grid${cat==='combo'?' combo-grid':''}">
                ${items.map(x => {
                    const p = STATE.kanaProg[x.c];
                    const m = kanaIsHafal(x.c);
                    const s = p && p.seen > 0 && !m;
                    return `<div class="kana-cell${m?' mastered':s?' seen':''}">
                      <div class="kana-cell-char">${x.c}</div>
                      <div class="kana-cell-rom">${x.r}</div>
                    </div>`;
                }).join('')}
              </div>
            </div>`;
          }).join('')}`;
    };
    window.kpTab = (t) => { tab = t; render(); };
    render();
}

function updateKanaProg(c, got) {
    const prev = STATE.kanaProg[c] || { seen: 0, correct: 0, streak: 0 };
    STATE.kanaProg[c] = {
        seen: prev.seen + 1,
        correct: prev.correct + (got ? 1 : 0),
        // FIX v3.0.9: reset streak on a wrong answer, increment on correct.
        // Used by kanaIsMastered() so consistent recent performance is
        // recognized even if old wrong answers still drag the lifetime ratio down.
        streak: got ? (prev.streak || 0) + 1 : 0,
    };
    STATE.save();
    updateKanaStats();
}

function closeKanaPanel() {
    const panel = document.getElementById('kana-panel');
    if (panel) panel.style.display = 'none';
}

// ═══════════════════════════════════════════════════════════
// GLOBAL SEARCH
// ═══════════════════════════════════════════════════════════
function renderGlobalSearch(q) {
    const container = document.getElementById('global-search-results');
    if (!container) return;
    if (!q) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('search')}</div><div class="empty-state-text">Ketik untuk mulai mencari kosakata di semua pelajaran.</div></div>`;
        return;
    }
    const allLessons = Object.values(DB).flat();
    const allVocab = allLessons.flatMap(l => l.vocab.map(v => ({...v, lessonTitle: l.title, lessonId: l.id})));
    const ql = q.toLowerCase();
    const results = allVocab.filter(v =>
        v.kana.includes(q) || v.arti.toLowerCase().includes(ql) || (v.arti_en || '').toLowerCase().includes(ql) ||
        (v.kanji && v.kanji.includes(q)) || (v.romaji && v.romaji.toLowerCase().includes(ql))
    ).slice(0, 40);

    if (!results.length) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('search')}</div><div class="empty-state-text">${TF('search.noResultFor','Tidak ditemukan untuk "{q}"',{q:escHTML(q)})}</div></div>`;
        return;
    }
    container.innerHTML = results.map(v => `
      <div class="vocab-item" style="cursor:pointer" onclick="goToLesson(${v.lessonId})">
        <div class="vocab-japanese">
          <div class="vocab-kana">${v.kanji ? `<ruby>${escHTML(v.kanji)}<rt>${escHTML(v.kana)}</rt></ruby>` : escHTML(v.kana)}</div>
          <div class="vocab-romaji">${STATE.showRomaji ? escHTML(v.romaji||'') : ''}</div>
        </div>
        <div class="vocab-divider"></div>
        <div style="flex:1">
          <div class="vocab-meaning">${escHTML(vocabArti(v))}</div>
          <div style="font-size:10px;color:var(--text-muted);margin-top:2px">${escHTML(v.lessonTitle)}</div>
        </div>
      </div>`).join('');
}

function goToLesson(lessonId) {
    // Find which book and index this lesson belongs to
    let found = false;
    ['book1','book2'].forEach(book => {
        if (found) return;
        const lessons = getLessons(book);
        const idx = lessons.findIndex(l => l.id === lessonId);
        if (idx >= 0) {
            STATE.activeBook = book;
            STATE.currentLesson = idx;
            STATE.currentCard = 0;
            STATE.currentTab = 'kosakata';
            found = true;
            renderChapterPicker();
            renderBookPicker();
            renderFlashcard();
            renderVocabList();
            updateHeaderChapter();
            navigateTo('materi');
            switchSubTab('kosakata');
        }
    });
}

// ═══════════════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════════════
const KANJI=[
// ── SET 1 ──
[1,1,'一','いち','satu'],
[2,1,'二','に','dua'],
[3,1,'三','さん','tiga'],
[4,1,'四','よん・し','empat'],
[5,1,'五','ご','lima'],
[6,1,'六','ろく','enam'],
[7,1,'七','なな・しち','tujuh'],
[8,1,'八','はち','delapan'],
[9,1,'九','きゅう','sembilan'],
[10,1,'十','じゅう','sepuluh'],
[11,1,'月曜日','げつようび','Senin'],
[12,1,'火曜日','かようび','Selasa'],
[13,1,'水曜日','すいようび','Rabu'],
[14,1,'木曜日','もくようび','Kamis'],
[15,1,'金曜日','きんようび','Jumat'],
[16,1,'土曜日','どようび','Sabtu'],
[17,1,'日曜日','にちようび','Minggu'],
[18,1,'四月','しがつ','April'],
[19,1,'九月','くがつ','September'],
[20,1,'七月','しちがつ','Juli'],
[21,1,'一つ','ひとつ','1 buah'],
[22,1,'一人','ひとり','1 orang'],
[23,1,'二人','ふたり','2 orang'],
[24,1,'四人','よにん','4 orang'],
[25,1,'四時','よじ','jam 4'],
[26,1,'一日','ついたち','tanggal 1'],
[27,1,'二日','ふつか','tanggal 2'],
[28,1,'日','ひ','hari'],
[29,1,'月','つき','bulan'],
[30,1,'年','とし','tahun'],
[31,1,'五年','ごねん','5 tahun'],
[32,1,'水','みず','air'],
[33,1,'木','き','pohon'],
[34,1,'お金','おかね','uang'],
[35,1,'土','つち','tanah'],
[36,1,'火','ひ','api'],
[37,1,'一ヶ月','いっかげつ','satu bulan'],
[38,1,'五ヶ月','ごかげつ','lima bulan'],
[39,1,'今','いま','sekarang'],
[40,1,'今月','こんげつ','bulan ini'],
[41,1,'今年','ことし','tahun ini'],
[42,1,'今日','きょう','hari ini'],
[43,1,'昨日','きのう','kemarin'],
[44,1,'一分','いっぷん','1 menit'],
[45,1,'何曜日','なんようび','hari apa'],
[46,1,'何日','なんにち','tanggal berapa'],
[47,1,'何月','なんがつ','bulan apa'],
[48,1,'何年','なんねん','berapa tahun'],
[49,1,'何','なん・なに','apa'],
[50,1,'何人','なんにん','berapa orang'],
[51,1,'何時','なんじ','jam berapa'],
[52,1,'何分','なんふん','menit berapa'],
[53,1,'中','なか','dalam, tengah'],
[54,1,'外','そと','luar'],
[55,1,'後ろ','うしろ','belakang'],
[56,1,'前','まえ','depan, sebelum'],
[57,1,'左','ひだり','kiri'],
[58,1,'右','みぎ','kanan'],
[59,1,'手','て','tangan'],
[60,1,'口','くち','mulut'],
[61,1,'耳','みみ','telinga'],
[62,1,'紙','かみ','kertas'],
[63,1,'下','した','bawah'],
[64,1,'上','うえ','atas'],
[65,1,'毎日','まいにち','setiap hari'],
[66,1,'毎月','まいつき','setiap bulan'],
[67,1,'毎年','まいとし','setiap tahun'],
[68,1,'以外','いがい','selain'],
[69,1,'朝','あさ','pagi hari'],
[70,1,'朝食','ちょうしょく','sarapan'],
[71,1,'今朝','けさ','tadi pagi'],
[72,1,'昼','ひる','siang'],
[73,1,'今夜','こんや','malam ini'],
[74,1,'夜','よる','malam'],
[75,1,'夜中','よなか','tengah malam'],
[76,1,'昼食','ちゅうしょく','makan siang'],
[77,1,'間','あいだ','antara'],
[78,1,'間に合う','まにあう','tepat waktu'],
[79,1,'中','なか','tengah'],
[80,1,'一年中','いちねんじゅう','sepanjang tahun'],
[81,1,'国','くに','negara'],
[82,1,'外国','がいこく','luar negeri'],
[83,1,'中国','ちゅうごく','Cina'],
[84,1,'下手','へた','tidak mahir'],
[85,1,'上手','じょうず','pandai'],
[86,1,'午後','ごご','sore'],
[87,1,'後','あと','setelah, nanti'],
[88,1,'午前','ごぜん','pagi (a.m.)'],
// ── SET 2 ──
[89,2,'三分','さんぷん','3 menit'],
[90,2,'上着','うわぎ','jaket'],
[91,2,'電車','でんしゃ','kereta'],
[92,2,'車','くるま','mobil'],
[93,2,'大きい','おおきい','besar'],
[94,2,'小さい','ちいさい','kecil'],
[95,2,'新しい','あたらしい','baru'],
[96,2,'百','ひゃく','seratus'],
[97,2,'千','せん','seribu'],
[98,2,'万','まん','sepuluh ribu'],
[99,2,'大学','だいがく','universitas'],
[100,2,'北','きた','utara'],
[101,2,'南','みなみ','selatan'],
[102,2,'東','ひがし','timur'],
[103,2,'西','にし','barat'],
[104,2,'道','みち','jalan'],
[105,2,'雨','あめ','hujan'],
[106,2,'駅','えき','stasiun'],
[107,2,'高い','たかい','mahal, tinggi'],
[108,2,'安い','やすい','murah'],
[109,2,'長い','ながい','panjang'],
[110,2,'来週','らいしゅう','minggu depan'],
[111,2,'今週','こんしゅう','minggu ini'],
[112,2,'先週','せんしゅう','minggu lalu'],
[113,2,'空','そら','langit'],
[114,2,'山','やま','gunung'],
[115,2,'川','かわ','sungai'],
[116,2,'病院','びょういん','rumah sakit'],
[117,2,'夕方','ゆうがた','sore hari'],
[118,2,'体','からだ','badan'],
[119,2,'休み','やすみ','libur'],
[120,2,'行く','いく','pergi'],
[121,2,'帰る','かえる','pulang'],
[122,2,'来る','くる','datang'],
[123,2,'古い','ふるい','lama, tua'],
[124,2,'名前','なまえ','nama'],
[125,2,'生活','せいかつ','kehidupan'],
[126,2,'入る','はいる','masuk'],
[127,2,'人','ひと','orang'],
[128,2,'時間','じかん','waktu'],
[129,2,'花','はな','bunga'],
[130,2,'少し','すこし','sedikit'],
[131,2,'買い物','かいもの','belanjaan'],
[132,2,'物','もの','barang'],
[133,2,'会う','あう','bertemu'],
[134,2,'買う','かう','membeli'],
[135,2,'書く','かく','menulis'],
[136,2,'聞く','きく','mendengar'],
[137,2,'取る','とる','mengambil'],
[138,2,'食べる','たべる','makan'],
[139,2,'飲む','のむ','minum'],
[140,2,'話す','はなす','berbicara'],
[141,2,'言う','いう','berkata'],
[142,2,'新聞','しんぶん','koran'],
[143,2,'電気','でんき','lampu, listrik'],
[144,2,'天気','てんき','cuaca'],
[145,2,'高校','こうこう','SMA'],
[146,2,'中学校','ちゅうがっこう','SMP'],
[147,2,'小学校','しょうがっこう','SD'],
[148,2,'海','うみ','laut'],
[149,2,'出す','だす','mengeluarkan'],
[150,2,'早い','はやい','cepat, awal'],
[151,2,'映画','えいが','film'],
[152,2,'会社','かいしゃ','perusahaan'],
[153,2,'先生','せんせい','guru'],
[154,2,'先','さき','duluan, ujung'],
[155,2,'生まれる','うまれる','lahir'],
[156,2,'会話','かいわ','percakapan'],
[157,2,'大切','たいせつ','penting'],
[158,2,'母','はは','ibu (milik sendiri)'],
[159,2,'お母さん','おかあさん','ibu (orang lain)'],
[160,2,'父','ちち','ayah (milik sendiri)'],
[161,2,'お父さん','おとうさん','ayah (orang lain)'],
[162,2,'兄','あに','abang (milik sendiri)'],
[163,2,'お兄さん','おにいさん','abang (orang lain)'],
[164,2,'姉','あね','kakak pr (milik sendiri)'],
[165,2,'お姉さん','おねえさん','kakak pr (orang lain)'],
[166,2,'弟','おとうと','adik laki-laki'],
[167,2,'妹','いもうと','adik perempuan'],
[168,2,'男の子','おとこのこ','anak laki-laki'],
[169,2,'女','おんな','perempuan'],
[170,2,'子供','こども','anak-anak'],
[171,2,'多い','おおい','banyak'],
[172,2,'来年','らいねん','tahun depan'],
[173,2,'去年','きょねん','tahun lalu'],
[174,2,'先月','せんげつ','bulan lalu'],
[175,2,'来月','らいげつ','bulan depan'],
[176,2,'半分','はんぶん','setengah'],
// ── SET 3 ──
[177,3,'一週間','いっしゅうかん','1 minggu'],
[178,3,'学校','がっこう','sekolah'],
[179,3,'同じ','おなじ','sama'],
[180,3,'円','えん','yen'],
[181,3,'白い','しろい','putih'],
[182,3,'赤い','あかい','merah'],
[183,3,'肉','にく','daging'],
[184,3,'店','みせ','toko'],
[185,3,'足','あし','kaki'],
[186,3,'待つ','まつ','menunggu'],
[187,3,'本','ほん','buku'],
[188,3,'机','つくえ','meja'],
[189,3,'魚','さかな','ikan'],
[190,3,'社長','しゃちょう','direktur'],
[191,3,'長男','ちょうなん','putra sulung'],
[192,3,'長女','ちょうじょ','putri sulung'],
[193,3,'高校生','こうこうせい','siswa SMA'],
[194,3,'安全','あんぜん','aman'],
[195,3,'有名','ゆうめい','terkenal'],
[196,3,'入り口','いりぐち','pintu masuk'],
[197,3,'出口','でぐち','pintu keluar'],
[198,3,'目','め','mata'],
[199,3,'友達','ともだち','teman'],
[200,3,'友人','ゆうじん','sahabat'],
[201,3,'私','わたし','saya'],
[202,3,'富士山','ふじさん','Gunung Fuji'],
[203,3,'元気','げんき','sehat, bersemangat'],
[204,3,'病気','びょうき','sakit'],
[205,3,'気持ち','きもち','perasaan'],
[206,3,'漢字','かんじ','tulisan kanji'],
[207,3,'英語','えいご','bahasa Inggris'],
[208,3,'日本語','にほんご','bahasa Jepang'],
[209,3,'歌う','うたう','bernyanyi'],
[210,3,'歌','うた','lagu, nyanyian'],
[211,3,'料理','りょうり','masakan'],
[212,3,'写真','しゃしん','foto'],
[213,3,'旅行','りょこう','perjalanan'],
[214,3,'音','おと','suara, bunyi'],
[215,3,'音楽','おんがく','musik'],
[216,3,'楽しい','たのしい','menyenangkan'],
[217,3,'一度','いちど','satu kali'],
[218,3,'仕事','しごと','pekerjaan'],
[219,3,'神社','じんじゃ','kuil Shinto'],
[220,3,'家','いえ','rumah'],
[221,3,'家族','かぞく','keluarga'],
[222,3,'自動車','じどうしゃ','mobil'],
[223,3,'動く','うごく','bergerak'],
[224,3,'立つ','たつ','berdiri'],
[225,3,'勉強','べんきょう','belajar'],
[226,3,'強い','つよい','kuat'],
[227,3,'電話','でんわ','telepon'],
[228,3,'花火','はなび','kembang api'],
[229,3,'大雨','おおあめ','hujan lebat'],
[230,3,'小雨','こさめ','gerimis'],
[231,3,'時計','とけい','jam (benda)'],
[232,3,'手紙','てがみ','surat'],
[233,3,'読む','よむ','membaca'],
[234,3,'後で','あとで','nanti, setelah ini'],
[235,3,'東京','とうきょう','Tokyo'],
[236,3,'住む','すむ','tinggal'],
[237,3,'出る','でる','keluar'],
[238,3,'外国人','がいこくじん','orang asing'],
[239,3,'毎週','まいしゅう','tiap minggu'],
[240,3,'知る','しる','mengetahui'],
[241,3,'一本','いっぽん','1 batang'],
[242,3,'今晩','こんばん','malam ini'],
[243,3,'見る','みる','melihat'],
[244,3,'誕生日','たんじょうび','ulang tahun'],
[245,3,'傘','かさ','payung'],
[246,3,'好き','すき','suka'],
[247,3,'部屋','へや','kamar'],
[248,3,'歩く','あるく','berjalan'],
[249,3,'彼女','かのじょ','dia (perempuan)'],
[250,3,'彼','かれ','dia (laki-laki)'],
[251,3,'果物','くだもの','buah'],
[252,3,'送る','おくる','mengirim'],
[253,3,'教える','おしえる','mengajar'],
[254,3,'借りる','かりる','meminjam'],
[255,3,'貸す','かす','meminjamkan'],
[256,3,'荷物','にもつ','barang bawaan'],
[257,3,'消しゴム','けしごむ','penghapus'],
[258,3,'悪い','わるい','jelek, buruk'],
[259,3,'忙しい','いそがしい','sibuk'],
[260,3,'黒い','くろい','hitam'],
[261,3,'青い','あおい','biru'],
[262,3,'楽しい','たのしい','senang'],
[263,3,'寒い','さむい','dingin'],
[264,3,'暑い','あつい','panas'],
// ── SET 4 ──
[265,4,'近い','ちかい','dekat'],
[266,4,'犬','いぬ','anjing'],
[267,4,'猫','ねこ','kucing'],
[268,4,'兄弟','きょうだい','saudara'],
[269,4,'甘い','あまい','manis'],
[270,4,'秋','あき','musim gugur'],
[271,4,'春','はる','musim semi'],
[272,4,'冬','ふゆ','musim dingin'],
[273,4,'夏','なつ','musim panas'],
[274,4,'明日','あした','besok'],
[275,4,'終わる','おわる','selesai'],
[276,4,'強い','つよい','kuat'],
[277,4,'弱い','よわい','lemah'],
[278,4,'降る','ふる','turun (hujan/salju)'],
[279,4,'雪','ゆき','salju'],
[280,4,'お茶','おちゃ','teh'],
[281,4,'米','こめ','beras'],
[282,4,'ご飯','ごはん','nasi, makan'],
[283,4,'森','もり','hutan'],
[284,4,'林','はやし','hutan kecil'],
[285,4,'森林','しんりん','rimba'],
[286,4,'町','まち','kota'],
[287,4,'牛','うし','sapi'],
[288,4,'牛乳','ぎゅうにゅう','susu sapi'],
[289,4,'牛肉','ぎゅうにく','daging sapi'],
[290,4,'鳥','とり','burung'],
[291,4,'風','かぜ','angin'],
[292,4,'場所','ばしょ','tempat'],
[293,4,'近所','きんじょ','tetangga'],
[294,4,'所','ところ','tempat'],
[295,4,'全部','ぜんぶ','semuanya'],
[296,4,'門','もん','gerbang'],
[297,4,'お寺','おてら','kuil Buddha'],
[298,4,'港','みなと','pelabuhan'],
[299,4,'空港','くうこう','bandara'],
[300,4,'島','しま','pulau'],
[301,4,'村','むら','desa'],
[302,4,'頭','あたま','kepala'],
[303,4,'顔','かお','wajah'],
[304,4,'首','くび','leher'],
[305,4,'力','ちから','kekuatan'],
[306,4,'広い','ひろい','luas'],
[307,4,'明るい','あかるい','terang'],
[308,4,'暗い','くらい','gelap'],
[309,4,'最近','さいきん','akhir-akhir ini'],
[310,4,'遠い','とおい','jauh'],
[311,4,'問題','もんだい','soal, masalah'],
[312,4,'宿題','しゅくだい','tugas (PR)'],
[313,4,'質問','しつもん','pertanyaan'],
[314,4,'答える','こたえる','menjawab'],
[315,4,'試験','しけん','ujian'],
[316,4,'文法','ぶんぽう','tata bahasa'],
[317,4,'考える','かんがえる','berpikir'],
[318,4,'教室','きょうしつ','ruang kelas'],
[319,4,'習う','ならう','belajar (dari guru)'],
[320,4,'練習','れんしゅう','latihan'],
[321,4,'店員','てんいん','pegawai toko'],
[322,4,'屋','や','toko (akhiran)'],
[323,4,'本屋','ほんや','toko buku'],
[324,4,'図書館','としょかん','perpustakaan'],
[325,4,'地図','ちず','peta'],
[326,4,'食堂','しょくどう','kantin'],
[327,4,'思う','おもう','berpikir, merasa'],
[328,4,'作る','つくる','membuat'],
[329,4,'使う','つかう','memakai'],
[330,4,'住所','じゅうしょ','alamat'],
[331,4,'絵','え','gambar, lukisan'],
[332,4,'辞書','じしょ','kamus'],
[333,4,'辞める','やめる','berhenti'],
[334,4,'生きる','いきる','hidup'],
[335,4,'親','おや','orang tua'],
[336,4,'両親','りょうしん','kedua orang tua'],
[337,4,'親切','しんせつ','ramah, baik hati'],
[338,4,'切る','きる','memotong'],
[339,4,'心','こころ','hati, perasaan'],
[340,4,'心配','しんぱい','khawatir'],
[341,4,'声','こえ','suara'],
[342,4,'開ける','あける','membuka'],
[343,4,'開く','ひらく','membuka'],
[344,4,'開店','かいてん','buka toko'],
[345,4,'閉じる','とじる','menutup'],
[346,4,'短い','みじかい','pendek'],
[347,4,'形','かたち','bentuk'],
[348,4,'便利','べんり','praktis, nyaman'],
[349,4,'簡単な','かんたんな','mudah'],
[350,4,'寝る','ねる','tidur'],
[351,4,'起きる','おきる','bangun'],
[352,4,'働く','はたらく','bekerja'],
];

// English meanings for KANJI (index-aligned with the KANJI array; original Indonesian untouched)
const KANJI_EN = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "April", "September", "July", "one (thing)", "one person", "two people", "four people", "4 o'clock", "the 1st (of the month)", "the 2nd (of the month)", "day, sun", "month, moon", "year", "5 years", "water", "tree", "money", "earth, soil", "fire", "one month", "five months", "now", "this month", "this year", "today", "yesterday", "one minute", "what day of the week", "what date", "what month", "how many years", "what", "how many people", "what time", "how many minutes", "inside, middle", "outside", "behind", "front, before", "left", "right", "hand", "mouth", "ear", "paper", "below, down", "above, up", "every day", "every month", "every year", "other than", "morning", "breakfast", "this morning", "noon, daytime", "tonight", "night", "midnight", "lunch", "between", "to be in time", "middle", "all year round", "country", "foreign country", "China", "unskilled, poor at", "skilled, good at", "afternoon, p.m.", "after, later", "morning, a.m.", "three minutes", "jacket", "train", "car", "big", "small", "new", "hundred", "thousand", "ten thousand", "university", "north", "south", "east", "west", "road", "rain", "station", "expensive, tall", "cheap", "long", "next week", "this week", "last week", "sky", "mountain", "river", "hospital", "evening", "body", "day off, rest", "to go", "to return home", "to come", "old", "name", "life, daily living", "to enter", "person", "time", "flower", "a little", "shopping", "thing, item", "to meet", "to buy", "to write", "to listen, to hear", "to take", "to eat", "to drink", "to speak", "to say", "newspaper", "electricity, light", "weather", "high school", "junior high school", "elementary school", "sea", "to take out", "early, fast", "movie", "company", "teacher", "ahead, previous", "to be born", "conversation", "important", "mother (own)", "mother (someone else's)", "father (own)", "father (someone else's)", "older brother (own)", "older brother (someone else's)", "older sister (own)", "older sister (someone else's)", "younger brother", "younger sister", "boy", "woman", "child, children", "many, a lot", "next year", "last year", "last month", "next month", "half", "one week", "school", "same", "yen", "white", "red", "meat", "shop", "leg, foot", "to wait", "book", "desk", "fish", "company president", "eldest son", "eldest daughter", "high school student", "safe", "famous", "entrance", "exit", "eye", "friend", "close friend", "I, me", "Mount Fuji", "healthy, energetic", "illness, sick", "feeling", "kanji characters", "English (language)", "Japanese (language)", "to sing", "song", "cooking, cuisine", "photo", "trip, travel", "sound", "music", "fun, enjoyable", "once", "work, job", "Shinto shrine", "house, home", "family", "automobile", "to move", "to stand", "study", "strong", "telephone", "fireworks", "heavy rain", "light rain, drizzle", "clock, watch", "letter", "to read", "later, afterwards", "Tokyo", "to live, to reside", "to go out, to leave", "foreigner", "every week", "to know", "one (long object)", "this evening", "to see, to look", "birthday", "umbrella", "to like, favorite", "room", "to walk", "she, girlfriend", "he, boyfriend", "fruit", "to send", "to teach", "to borrow", "to lend", "luggage", "eraser", "bad", "busy", "black", "blue", "fun, enjoyable", "cold", "hot", "near", "dog", "cat", "siblings", "sweet", "autumn", "spring", "winter", "summer", "tomorrow", "to end, to finish", "strong", "weak", "to fall (rain/snow)", "snow", "tea", "rice (uncooked)", "cooked rice, meal", "forest", "woods", "woodland", "town", "cow", "milk", "beef", "bird", "wind", "place", "neighborhood", "place", "everything, all", "gate", "Buddhist temple", "harbor, port", "airport", "island", "village", "head", "face", "neck", "strength, power", "wide, spacious", "bright", "dark", "recently", "far", "problem, question", "homework", "question", "to answer", "exam", "grammar", "to think", "classroom", "to learn (from a teacher)", "practice", "shop clerk", "shop (suffix)", "bookstore", "library", "map", "cafeteria", "to think, to feel", "to make", "to use", "address", "picture, painting", "dictionary", "to quit, to resign", "to live", "parents", "both parents", "kind, friendly", "to cut", "heart, mind", "worry", "voice", "to open (something)", "to open (itself)", "shop opening", "to close", "short", "shape", "convenient", "easy, simple", "to sleep", "to wake up", "to work"];
const KANJI_EN_MAP = {};
KANJI.forEach((k, i) => { KANJI_EN_MAP[k[0]] = KANJI_EN[i]; });
function kanjiMean(k) {
    return (typeof MNN_I18N !== 'undefined' && MNN_I18N.getLang() === 'en' && KANJI_EN_MAP[k[0]]) ? KANJI_EN_MAP[k[0]] : k[4];
}
function kanjiSetLabel(i, fb) { return T('kanji.set.' + i, fb); }


const KANJI_SET_LABELS = [
  'Semua · 352 Kanji',
  'Set 1 · N5 Dasar 1 (88)',
  'Set 2 · N5 Dasar 2 (88)',
  'Set 3 · N4 Lanjut 1 (88)',
  'Set 4 · N4 Lanjut 2 (88)',
];

// ════════════════════════════════════════════════════════
// QUIZ HUB STATE
// ════════════════════════════════════════════════════════
const QUIZ_HUB = {
    activeTab: 'vocab',
    quizBook: 'all',
    selectedChapters: new Set(['all']),  // 'all' or lesson ids
};

function switchQuizHub(tab, el) {
    QUIZ_HUB.activeTab = tab;
    document.querySelectorAll('#quiz-hub-tabs .qz-seg-b').forEach(b => b.classList.toggle('active', b.dataset.hub === tab));
    const vocabPanel = document.getElementById('quiz-vocab-panel');
    const kanjiPanel = document.getElementById('quiz-kanji-panel');
    if (vocabPanel) vocabPanel.style.display = tab === 'vocab' ? 'flex' : 'none';
    if (kanjiPanel) kanjiPanel.style.display = tab === 'kanji' ? 'flex' : 'none';
    if (tab === 'kanji') renderKanjiPanel();
}

// ════════════════════════════════════════════════════════
// VOCAB QUIZ — Chapter selector
// ════════════════════════════════════════════════════════
function setQuizBook(book, el) {
    QUIZ_HUB.quizBook = book;
    document.querySelectorAll('#quiz-chapter-select .qz-book').forEach(b => b.classList.toggle('active', b.dataset.qbook === book));
    QUIZ_HUB.selectedChapters = new Set(['all']);
    renderQuizChapterList();
}

function renderQuizChapterList() {
    const list = document.getElementById('quiz-chapter-list');
    if (!list) return;
    const lessons = QUIZ_HUB.quizBook === 'all'
        ? [...(DB.book1||[]), ...(DB.book2||[])]
        : (DB[QUIZ_HUB.quizBook] || []);
    const allUnlocked = isPremium();
    const sel = QUIZ_HUB.selectedChapters;
    const allSelected = sel.has('all') && allUnlocked;
    const totalWords = lessons.reduce((n,l)=>n+(l.vocab||[]).length,0);
    const wUnit = T('kotoba.wordsUnit','kata');
    const chk = '<span class="qz-chk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.4 4.4L19 7.4"/></svg></span>';
    let nL = 0, nW = 0;

    const rows = lessons.map(l => {
        const locked = !canAccess('chapter', l.id);
        const key = l.id + l.title;
        const on = !locked && (allSelected || sel.has(key));
        if (on) { nL++; nW += (l.vocab||[]).length; }
        const clickFn = locked ? 'showPremiumModal()' : `setQuizChapter('${key}')`;
        const full = lessonTitle(l);
        const parts = full.split(/\s[—–-]\s/);
        const main = parts.length > 1 ? parts.slice(1).join(' — ') : full;
        const sub = (parts.length > 1 ? parts[0] : T('materi.lesson','Pelajaran') + ' ' + l.id) + ' · ' + (l.vocab||[]).length + ' ' + wUnit;
        return `
      <button type="button" class="qz-row${on ? ' on' : ''}${locked ? ' locked' : ''}" onclick="${clickFn}">
        <span class="qz-no">${locked ? fcxSvg('lock','none',2) : l.id}</span>
        <span class="qz-rt"><b>${escHTML(main)}</b><small>${escHTML(sub)}</small></span>
        ${locked ? '<span class="qz-tag">PREMIUM</span>' : chk}
      </button>`;
    }).join('');

    list.innerHTML = `
      <button type="button" class="qz-row qz-all${allSelected ? ' on' : ''}${allUnlocked ? '' : ' locked'}" onclick="${allUnlocked ? "setQuizChapter('all')" : 'showPremiumModal()'}">
        <span class="qz-no">${allUnlocked ? fcxSvg('check','none',2.4) : fcxSvg('lock','none',2)}</span>
        <span class="qz-rt"><b>${T('materi.allLessons','Semua Pelajaran')}</b><small>${lessons.length} ${T('quiz.lessonsUnit','pelajaran')} · ${totalWords} ${wUnit}</small></span>
        ${allUnlocked ? chk : '<span class="qz-tag">PREMIUM</span>'}
      </button>${rows}`;

    const info = document.getElementById('quiz-sel-info');
    if (info) info.innerHTML = nL
        ? `<b>${nL}</b> ${T('quiz.lessonsUnit','pelajaran')} <i>·</i> <b>${nW}</b> ${wUnit}`
        : `<span>${T('quiz.selNone','Pilih pelajaran')}</span>`;
    const go = document.getElementById('btn-start-vocab-quiz');
    if (go) go.classList.toggle('is-off', !nL);
}

// Context header — breadcrumb pills (nomor pelajaran + kategori) + judul besar,
// mengikuti pelajaran yang sedang aktif di STATE (read-only, tidak mengubah logic apapun).
function renderQuizContextHeader() {
    // [v3.8] Dihilangkan atas permintaan user: header breadcrumb "Pelajaran X / Kata / Judul"
    // di atas kartu Quiz Kosakata & Kanji Learn tidak ditampilkan lagi.
    const header = document.getElementById('quiz-context-header');
    if (!header) return;
    header.innerHTML = '';
}

function setQuizChapter(id) {
    if (id === 'all') {
        QUIZ_HUB.selectedChapters = new Set(['all']);
    } else {
        QUIZ_HUB.selectedChapters.delete('all');
        if (QUIZ_HUB.selectedChapters.has(id)) QUIZ_HUB.selectedChapters.delete(id);
        else QUIZ_HUB.selectedChapters.add(id);
        if (!QUIZ_HUB.selectedChapters.size) QUIZ_HUB.selectedChapters.add('all');
    }
    renderQuizChapterList();
}

function startVocabQuizWithPicker() {
    if (!_requireAccess('quiz', QUIZ_HUB.selectedChapters, 'startVocabQuiz')) return;
    showCountPicker([5, 10, 15, 20], (count) => startVocabQuiz(count));
}

function startVocabQuiz(count) {
    // ── ACCESS CONTROL GATE ──
    if (!_requireAccess('quiz', QUIZ_HUB.selectedChapters, 'startVocabQuiz')) return;

    const lessons = QUIZ_HUB.quizBook === 'all'
        ? [...(DB.book1||[]), ...(DB.book2||[])]
        : (DB[QUIZ_HUB.quizBook] || []);

    let pool;
    if (QUIZ_HUB.selectedChapters.has('all')) {
        pool = lessons.flatMap(l => (l.vocab||[]).map(v => ({...v, _lesson: l.title, _lid: l.id})));
    } else {
        pool = lessons
            .filter(l => QUIZ_HUB.selectedChapters.has(l.id+l.title))
            .flatMap(l => (l.vocab||[]).map(v => ({...v, _lesson: l.title, _lid: l.id})));
    }

    const allVocab = lessons.flatMap(l => l.vocab || []);
    if (pool.length < 4) {
        alert(T('quiz.min4','Pilih pelajaran dengan minimal 4 kosakata!'));
        return;
    }

    // Hide chapter select, show quiz area
    const sel = document.getElementById('quiz-chapter-select');
    const wrap = document.getElementById('quiz-card-wrap');
    if (sel) sel.style.display = 'none';
    if (wrap) wrap.style.display = '';

    const deck = renshuShuffle(pool).slice(0, Math.min(count || 15, pool.length));
    STATE.quizData = deck.map(v => {
        // Display meaning follows the UI language (vocabArti falls back to Indonesian if no EN)
        const _A = (x) => (typeof vocabArti === 'function' ? vocabArti(x) : x.arti);
        const _ans = _A(v);
        const _wrongPool = renshuShuffle(allVocab.filter(x => x.arti !== v.arti && _A(x) !== _ans));
        const _seen = new Set([_ans]); const wrong = [];
        for (const x of _wrongPool) { const t = _A(x); if (!_seen.has(t)) { _seen.add(t); wrong.push(t); if (wrong.length === 3) break; } }
        return { ...v, ansDisp: _ans, opts: renshuShuffle([_ans, ...wrong]) };
    });
    STATE.quizIndex = 0;
    STATE.quizScore = 0;
    STATE.quizTally = {}; STATE._tallyDone = false;
    window._qzCount = count;
    restoreQuizUI();
    renderQuizQuestion();
}

function startQuiz() {
    // Legacy: start quiz with all vocab — requires premium (all chapters)
    if (!isPremium()) { showPremiumModal(); return; }
    const sel = document.getElementById('quiz-chapter-select');
    const wrap = document.getElementById('quiz-card-wrap');
    QUIZ_HUB.selectedChapters = new Set(['all']);
    startVocabQuiz();
}

function initQuizPage() {
    // Show chapter select, hide quiz area
    const sel = document.getElementById('quiz-chapter-select');
    const wrap = document.getElementById('quiz-card-wrap');
    if (sel) sel.style.display = '';
    if (wrap) wrap.style.display = 'none';
    // Reset to vocab tab
    { const _t = window._quizOpenTab || 'vocab'; window._quizOpenTab = null; switchQuizHub(_t, document.querySelector('[data-hub="' + _t + '"]')); }
    renderQuizChapterList();
    renderQuizContextHeader();
}

// ════════════════════════════════════════════════════════
// KANJI LEARN PANEL
// ════════════════════════════════════════════════════════
const KANJI_STATE = {
    set: 0, mode: 'flash', idx: 0,
    hafal: new Set(), flipped: false,
    cards: [],
    shuffled: false,       // apakah mode acak aktif
    shuffledDeck: [],      // salinan deck yang sudah diacak
};

function initKanjiHafal() {
    try {
        const s = localStorage.getItem('mnn_kanji_hafal');
        if (s) KANJI_STATE.hafal = new Set(JSON.parse(s));
    } catch(e) {}
}
function saveKanjiHafal() {
    try { localStorage.setItem('mnn_kanji_hafal', JSON.stringify([...KANJI_STATE.hafal])); } catch(e) {}
    // [CLOUD_SAVE] sync kanji hafal ke Firestore
    try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
}

function filterKanjiCards() {
    KANJI_STATE.cards = KANJI_STATE.set > 0
        ? KANJI.filter(k => k[1] === KANJI_STATE.set)
        : [...KANJI];
    if (KANJI_STATE.idx >= KANJI_STATE.cards.length) KANJI_STATE.idx = 0;
}

function renderKanjiPanel() {
    const panel = document.getElementById('quiz-kanji-panel');
    if (!panel) return;
    initKanjiHafal();
    filterKanjiCards();
    const total = KANJI_STATE.cards.length;
    const hafalCount = KANJI_STATE.cards.filter(k => KANJI_STATE.hafal.has(k[0])).length;
    const pct = total ? Math.round((hafalCount/total)*100) : 0;
    const modes = [['flash','Flashcard'],['list',T('kanji.tabList','Daftar')],['hafal',T('kanji.tabLearned','Hafal')],['tes',T('kanji.tabTest','Tes')]];
    panel.innerHTML = `
      <div class="kj-head">
        <div class="kj-ht"><b>${T('kanji.title','Kanji Learn')}</b><small>${TF('kanji.learnedOf','{a} dari {b} kanji dihafal',{a:hafalCount,b:total})}</small></div>
        <span class="kj-pct">${pct}%</span>
      </div>
      <div class="kj-bar"><i style="width:${pct}%"></i></div>
      <div class="kj-sets" id="kanji-set-tabs">
        ${KANJI_SET_LABELS.map((lbl,i) => `<button type="button" class="kj-set${KANJI_STATE.set===i?' active':''}" onclick="setKanjiSet(${i})">${kanjiSetLabel(i,lbl)}</button>`).join('')}
      </div>
      <div class="qz-seg kj-modes">
        ${modes.map(m => `<button type="button" class="qz-seg-b${KANJI_STATE.mode===m[0]?' active':''}" onclick="setKanjiMode('${m[0]}')">${m[1]}</button>`).join('')}
      </div>
      <div id="kanji-content" class="kj-body"></div>`;
    renderKanjiContent();
}

function setKanjiSet(s) {
    // ── ACCESS CONTROL GATE: only set 0 (N5 Part 1) is free ──
    if (!_requireAccess('kanji', s, 'setKanjiSet')) return;
    KANJI_STATE.set = s;
    KANJI_STATE.idx = 0;
    KANJI_STATE.shuffled = false;     // reset acak saat ganti set
    KANJI_STATE.shuffledDeck = [];
    filterKanjiCards();
    renderKanjiPanel();
}

function setKanjiMode(m) {
    KANJI_STATE.mode = m;
    KANJI_STATE.idx = 0;
    KANJI_STATE.flipped = false;
    // Pertahankan mode acak saat kembali ke flash, reset saat pindah mode lain
    if (m !== 'flash') { KANJI_STATE.shuffled = false; KANJI_STATE.shuffledDeck = []; }
    renderKanjiPanel();
}

function renderKanjiContent() {
    const el = document.getElementById('kanji-content');
    if (!el) return;
    if (KANJI_STATE.mode === 'flash') renderKanjiFlash(el);
    else if (KANJI_STATE.mode === 'list') renderKanjiList(el);
    else if (KANJI_STATE.mode === 'tes') renderKanjiTes(el);
    else renderKanjiHafalView(el);
}

function renderKanjiFlash(el) {
    const cards = KANJI_STATE.shuffled ? KANJI_STATE.shuffledDeck : KANJI_STATE.cards;
    if (!cards.length) { el.innerHTML = `<div class="empty-state"><div class="empty-state-text">${T('kanji.noCards','Tidak ada kartu.')}</div></div>`; return; }
    const k = cards[KANJI_STATE.idx];
    const isH = KANJI_STATE.hafal.has(k[0]);
    const totalCards = cards.length;
    const setLbl = kanjiSetLabel(k[1], KANJI_SET_LABELS[k[1]] || ('Set ' + k[1]));
    const kjLen = (k[2] || '').length;
    const kjFontSize = kjLen <= 1 ? 64 : kjLen === 2 ? 48 : kjLen === 3 ? 36 : 28;
    el.innerHTML = `
      <div class="kj-meta"><span>${escHTML(setLbl)}</span><b>${KANJI_STATE.idx+1} / ${totalCards}</b></div>
      <div class="flashcard-scene" id="kanji-scene" data-cat="other">
        <div class="flashcard-flipper${KANJI_STATE.flipped?' is-flipped':''}" id="kanji-inner" role="button" aria-label="Flashcard kanji" tabindex="0" onclick="flipKanjiCard()">
          <div class="card-face card-front">
            <span class="card-known-badge" style="display:${isH?'block':'none'}">${T('kotoba.alreadyLearned','Hafal')}</span>
            <div class="card-kanji-wrap">
              <div class="card-main-text" style="font-size:${kjFontSize}px;max-width:100%;overflow-wrap:break-word">${k[2]}</div>
            </div>
            <span class="card-hint-mazii">${T('kotoba.tapToFlip','Ketuk untuk membalik')}</span>
          </div>
          <div class="card-face card-back">
            <div class="cb-furigana">${escHTML(k[3]||'')}</div>
            <div class="cb-arti-label">${T('ui.meaningLabelK','ARTI (INDONESIA)')}</div>
            <div class="cb-arti-id">${escHTML(kanjiMean(k)||'—')}</div>
          </div>
        </div>
      </div>
      ${fcxHTML({
        prev:'prevKanji()', next:'nextKanji()',
        tools:[{fn:'toggleKanjiAcak()', ic:'shuffle', label:T('kotoba.shuffle2','Acak'), aria:'Acak kartu', on:KANJI_STATE.shuffled}],
        learn:{fn:'toggleKanjiHafal()', on:isH}
      })}`;
}
function renderKanjiList(el) {
    el.innerHTML = `<div class="kj-list">` + KANJI_STATE.cards.map((k,i) => `
      <button type="button" class="kj-item${KANJI_STATE.hafal.has(k[0])?' on':''}" onclick="KANJI_STATE.idx=${i};KANJI_STATE.mode='flash';KANJI_STATE.flipped=false;renderKanjiPanel()">
        <span class="kj-g">${k[2]}</span>
        <span class="kj-i"><b>${kanjiMean(k)}</b><small>${k[3]}</small></span>
        ${KANJI_STATE.hafal.has(k[0]) ? `<span class="kj-ok">${fcxSvg('check','none',3)}</span>` : ''}
      </button>`).join('') + `</div>`;
}

function renderKanjiHafalView(el) {
    const hafalCards = KANJI_STATE.cards.filter(k => KANJI_STATE.hafal.has(k[0]));
    const total = KANJI_STATE.cards.length;
    if (!hafalCards.length) {
        el.innerHTML = `<div class="kj-empty"><b>0</b><span>${T('kanji.noneLearned','Belum ada kanji yang ditandai hafal.')}</span></div>`;
        return;
    }
    el.innerHTML = `
      <div class="kj-sum"><div><b>${hafalCards.length}</b><span>${TF('kanji.ofTotal','dari {n} kartu sudah dihafal',{n:total})}</span></div>
        <button type="button" class="qz-btn sm" onclick="resetKanjiHafal()">Reset</button></div>
      <div class="kj-list">${hafalCards.map(k => `
        <div class="kj-item on"><span class="kj-g">${k[2]}</span><span class="kj-i"><b>${kanjiMean(k)}</b><small>${k[3]}</small></span><span class="kj-ok">${fcxSvg('check','none',3)}</span></div>`).join('')}
      </div>`;
}

function flipKanjiCard() {
    KANJI_STATE.flipped = !KANJI_STATE.flipped;
    const inner = document.getElementById('kanji-inner');
    if (inner) inner.classList.toggle('is-flipped', KANJI_STATE.flipped);
}
function nextKanji() {
    const deck = KANJI_STATE.shuffled ? KANJI_STATE.shuffledDeck : KANJI_STATE.cards;
    KANJI_STATE.idx = (KANJI_STATE.idx + 1) % deck.length;
    KANJI_STATE.flipped = false;
    renderKanjiContent();
}
function prevKanji() {
    const deck = KANJI_STATE.shuffled ? KANJI_STATE.shuffledDeck : KANJI_STATE.cards;
    KANJI_STATE.idx = (KANJI_STATE.idx - 1 + deck.length) % deck.length;
    KANJI_STATE.flipped = false;
    renderKanjiContent();
}
function toggleKanjiHafal() {
    const deck = KANJI_STATE.shuffled ? KANJI_STATE.shuffledDeck : KANJI_STATE.cards;
    const id = deck[KANJI_STATE.idx]?.[0];
    if (!id) return;
    if (KANJI_STATE.hafal.has(id)) KANJI_STATE.hafal.delete(id);
    else KANJI_STATE.hafal.add(id);
    saveKanjiHafal();
    renderKanjiPanel();
}
function toggleKanjiAcak() {
    KANJI_STATE.shuffled = !KANJI_STATE.shuffled;
    if (KANJI_STATE.shuffled) {
        // Buat salinan deck yang diacak menggunakan renshuShuffle
        KANJI_STATE.shuffledDeck = renshuShuffle([...KANJI_STATE.cards]);
    } else {
        KANJI_STATE.shuffledDeck = [];
    }
    KANJI_STATE.idx = 0;
    KANJI_STATE.flipped = false;
    renderKanjiContent();
}
// ════════════════════════════════════════════════════════
// KANJI TES MODE
// ════════════════════════════════════════════════════════
const KANJI_TES = {
    deck: [], idx: 0, score: 0, answered: false,
    total: 0, wrongList: [],
    qtype: 'kj-to-id', // 'kj-to-id' | 'id-to-kj' | 'rd-to-kj' | 'mix'
};

function startKanjiTesWithPicker(qtype) {
    showCountPicker([10, 20, 30, 40], (count) => startKanjiTes(qtype, count));
}

function startKanjiTes(qtype, count) {
    // ── ACCESS CONTROL GATE ──
    if (!_requireAccess('kanji', KANJI_STATE.set, 'startKanjiTes')) return;
    const cards = KANJI_STATE.cards;
    if (cards.length < 4) return;
    KANJI_TES.qtype   = qtype || 'mix';
    KANJI_TES.deck    = renshuShuffle([...cards]).slice(0, Math.min(count || 20, cards.length));
    KANJI_TES.idx     = 0;
    KANJI_TES.score   = 0;
    KANJI_TES.wrongList = [];
    KANJI_TES.answered = false;
    KANJI_TES.total   = KANJI_TES.deck.length;
    const el = document.getElementById('kanji-content');
    if (el) renderKanjiTesQuestion(el);
}

function makeKanjiQuestion(k, qtype, allCards) {
    const type = qtype === 'mix'
        ? ['kj-to-id','id-to-kj','rd-to-kj'][Math.floor(Math.random()*3)]
        : qtype;

    const pool = allCards.filter(x => x[0] !== k[0]);
    const wrong3 = renshuShuffle(pool).slice(0,3);

    if (type === 'kj-to-id') {
        // Show kanji → pick Indonesian meaning
        return {
            type, prompt: k[2], promptSub: k[3],
            promptLabel: T('kanji.q1','Apa arti kanji ini?'),
            answer: kanjiMean(k),
            opts: renshuShuffle([kanjiMean(k), ...wrong3.map(x=>kanjiMean(x))]),
            kanji: k[2], reading: k[3], meaning: kanjiMean(k)
        };
    } else if (type === 'id-to-kj') {
        // Show meaning → pick kanji
        return {
            type, prompt: kanjiMean(k), promptSub: k[3],
            promptLabel: T('kanji.q2','Pilih kanji yang tepat:'),
            answer: k[2],
            opts: renshuShuffle([k[2], ...wrong3.map(x=>x[2])]),
            kanji: k[2], reading: k[3], meaning: kanjiMean(k)
        };
    } else {
        // Show reading (hiragana) → pick kanji
        return {
            type, prompt: k[3], promptSub: kanjiMean(k),
            promptLabel: T('kanji.q3','Pilih kanji untuk bacaan ini:'),
            answer: k[2],
            opts: renshuShuffle([k[2], ...wrong3.map(x=>x[2])]),
            kanji: k[2], reading: k[3], meaning: kanjiMean(k)
        };
    }
}

function renderKanjiTes(el) {
    const setLbl = kanjiSetLabel(KANJI_STATE.set, KANJI_SET_LABELS[KANJI_STATE.set] || 'Semua');
    const total  = KANJI_STATE.cards.length;
    const M = [
      ['mix','混',T('kanji.mix','Campur (Rekomendasi)'),T('kanji.mixSub','Kanji→Arti, Arti→Kanji, Bacaan→Kanji')],
      ['kj-to-id','漢',T('kanji.kj2id','Kanji → Arti'),T('kanji.kj2idSub','Lihat kanji, pilih arti Indonesia')],
      ['id-to-kj','意',T('kanji.id2kj','Arti → Kanji'),T('kanji.id2kjSub','Lihat arti, pilih kanji yang tepat')],
      ['rd-to-kj','読',T('kanji.rd2kj','Bacaan → Kanji'),T('kanji.rd2kjSub','Lihat hiragana, pilih kanji yang tepat')]
    ];
    el.innerHTML = `
      <div class="kj-tes-h"><b>${T('kanji.testTitle','Tes Kanji')}</b><small>${TF('kanji.cardsAvail','{set} · {n} kartu tersedia',{set:setLbl,n:total})}</small></div>
      <div class="qz-modes">${M.map(m => `
        <button type="button" class="qz-mode" onclick="startKanjiTesWithPicker('${m[0]}')">
          <span class="qz-no g">${m[1]}</span>
          <span class="qz-rt"><b>${m[2]}</b><small>${m[3]}</small></span>
          <span class="qz-go-i">${fcxSvg('next','none',2)}</span>
        </button>`).join('')}</div>
      <p class="kj-note">${T('kanji.pickCount','Pilih jumlah soal setelah menentukan mode')}</p>`;
}

function renderKanjiTesQuestion(el) {
    const { deck, idx, score, total } = KANJI_TES;
    if (idx >= total) { renderKanjiTesResult(el); return; }
    const k = deck[idx];
    const q = makeKanjiQuestion(k, KANJI_TES.qtype, KANJI_STATE.cards);
    KANJI_TES.answered = false;
    const pct = Math.round((idx / total) * 100);
    const jp = (s) => /[一-龯぀-ゟ゠-ヿ]/.test(s);
    const grid = q.type !== 'kj-to-id';
    let sub = '';
    if (q.type === 'rd-to-kj') sub = q.promptSub ? `<div class="qz-sub">${escHTML(q.promptSub)}</div>` : '';
    else if (STATE.showFurigana) {
        const r = q.type === 'kj-to-id' ? q.reading : q.promptSub;
        if (r) sub = `<div class="qz-sub jp">${escHTML(r)}</div>`;
    }
    const pl = [...String(q.prompt)].length;
    el.innerHTML = `
      <div class="qz-top">
        <button type="button" class="qz-x" onclick="renderKanjiTes(document.getElementById('kanji-content'))" aria-label="${T('kanji.stop','Berhenti')}">${fcxSvg('x','none',2.2)}</button>
        <div class="qz-bar"><i style="width:${pct}%"></i></div>
        <span class="qz-cnt"><b>${idx+1}/${total}</b></span>
      </div>
      <div class="qz-card">
        <span class="qz-lab">${escHTML(q.promptLabel)}</span>
        <div class="qz-jp${jp(q.prompt)?'':' txt'}${pl>5?' md':''}${pl>9?' sm':''}">${escHTML(q.prompt)}</div>
        ${sub}
      </div>
      <div class="qz-opts${grid?' grid':''}" id="kanji-tes-opts">
        ${q.opts.map((opt,i) => `
          <button type="button" class="qz-opt${grid?' g':''}" id="kto-${i}" data-v="${escHTML(opt).replace(/"/g,'&quot;')}" onclick="answerKanjiTes(${i},'${escJsAttr(opt)}','${escJsAttr(q.answer)}')">
            ${grid ? '' : `<span class="qz-k">${'ABCD'[i]}</span>`}<span class="qz-t${jp(opt)&&grid?' big':''}">${escHTML(opt)}</span>
          </button>`).join('')}
      </div>
      <div id="kanji-tes-fb" class="qz-fb" style="display:none"></div>
      <button type="button" id="kanji-tes-next" onclick="nextKanjiTes()" style="display:none" class="qz-btn pri wide">
        <span>${idx + 1 >= total ? T('kanji.seeResults','Lihat Hasil') : T('kanji.nextQ','Soal Berikutnya')}</span>${fcxSvg('next','none',2.2)}
      </button>`;
}

function answerKanjiTes(i, selected, correct) {
    if (KANJI_TES.answered) return;
    KANJI_TES.answered = true;
    const isRight = selected === correct;
    if (isRight) KANJI_TES.score++;
    else KANJI_TES.wrongList.push(KANJI_TES.deck[KANJI_TES.idx]);
    const box = document.getElementById('kanji-tes-opts');
    if (box) box.classList.add('done');
    document.querySelectorAll('#kanji-tes-opts .qz-opt').forEach((btn, bi) => {
        btn.onclick = null;
        if (btn.dataset.v === correct) btn.classList.add('correct');
        else if (bi === i && !isRight) btn.classList.add('wrong');
    });
    const fb = document.getElementById('kanji-tes-fb');
    if (fb) {
        const k = KANJI_TES.deck[KANJI_TES.idx];
        fb.style.display = '';
        fb.className = 'qz-fb ' + (isRight ? 'ok' : 'bad');
        fb.innerHTML = `<b>${isRight ? T('quiz.right','Benar') : T('kanji.correctAns','Jawaban benar:')}</b><span><em>${k[2]}</em> ${k[3]} · ${escHTML(kanjiMean(k))}</span>`;
    }
    playQuizSound(isRight);
    const nb = document.getElementById('kanji-tes-next');
    if (nb) nb.style.display = '';
}

function nextKanjiTes() {
    KANJI_TES.idx++;
    const el = document.getElementById('kanji-content');
    if (el) renderKanjiTesQuestion(el);
}

function renderKanjiTesResult(el) {
    const { score, total, wrongList } = KANJI_TES;
    el.innerHTML = qzResultHTML({
        score, total,
        retry: `startKanjiTes('${KANJI_TES.qtype}', ${KANJI_TES.total})`,
        back: "renderKanjiTes(document.getElementById('kanji-content'))",
        backLabel: 'Menu'
    }) + (wrongList.length ? `
      <div class="kj-miss">
        <p>${TF('kanji.missed','Yang Salah ({n})',{n:wrongList.length})}</p>
        <div class="kj-list">${wrongList.map(k => `
          <div class="kj-item"><span class="kj-g">${k[2]}</span><span class="kj-i"><b>${kanjiMean(k)}</b><small>${k[3]}</small></span></div>`).join('')}</div>
      </div>` : '');
}

function resetKanjiHafal() {
    if (!confirm(T('kanji.resetConfirm','Reset semua progress hafal kanji set ini?'))) return;
    KANJI_STATE.cards.forEach(k => KANJI_STATE.hafal.delete(k[0]));
    saveKanjiHafal();
    renderKanjiPanel();
}

// ════════════════════════════════════════════════════════
// PROFILE / AUTH SYSTEM (Local — dasar login/logout)
// ════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════
// ══ CENTRALIZED ACCESS CONTROL — CANNOT BE BYPASSED ══
// ════════════════════════════════════════════════════════
const GUEST_KEY   = 'mnn_guest';
const PREMIUM_KEY = 'mnn_premium';

// ════════════════════════════════════════════════════════
// CENTRALIZED PREMIUM CHECK — Firestore-only, no localStorage
// ════════════════════════════════════════════════════════
// isPremiumUser() is the ONLY function that determines premium access.
// Rules:
//   - AUTH_STATE must be "authenticated" (Firebase confirmed + Firestore fetched)
//   - AUTH.user.isPremium must be explicitly true (set by Firestore fetch)
//   - Guest mode is NEVER premium
//   - localStorage CANNOT grant premium
//   - location.protocol / file:// / content:// NEVER affects access
// Log: PREMIUM_STATE_FINAL is emitted after every auth state transition.
function isPremiumUser() {
    // ── SINGLE SOURCE OF TRUTH: AUTH.user from Firestore ONLY ──
    // No caching. No local variables. No snapshots.
    // Every call reads live from AUTH.user.isPremium.
    if (AUTH_STATE !== "authenticated") return false;  // must be Firebase+Firestore confirmed
    if (window._guestMode === true)     return false;  // guests never premium
    if (!AUTH.user)                     return false;  // no user object
    if (AUTH.user.isGuest === true)     return false;  // explicit guest flag
    const result = AUTH.user.isPremium === true;       // Firestore-confirmed, no cache
    console.log('[PREMIUM_CHECK_REALTIME] →', result,
                '| [AUTH_USER_STATE] AUTH_STATE:', AUTH_STATE,
                ', AUTH.user.isPremium:', AUTH.user?.isPremium,
                ', uid:', AUTH.user?.uid,
                ', _guestMode:', window._guestMode,
                '| [FIRESTORE_SOURCE_OF_TRUTH] value reflects last Firestore write');
    return result;
}

// Legacy aliases — all point to isPremiumUser() for consistency
function getAccessLevel() { return isPremiumUser() ? 'premium' : 'free'; }
function isGuest()        { return window._guestMode === true; }
function isPremium()      { return isPremiumUser(); }  // backward compat

// ── Rule definitions ─────────────────────────────────
const ACCESS_RULES = {
    // Chapters: free = 1-3 only
    chapter: (id) => isPremium() || id <= 3,
    // Lesson: free = lesson 1-3 only
    lesson:  (id) => isPremium() || id <= 3,
    // Quiz: free = only chapters 1-3
    quiz:    (chapterIds) => {
        if (isPremium()) return true;
        if (!chapterIds || chapterIds.size === 0) return false;
        if (chapterIds.has('all')) return false; // 'all' includes premium content
        // Only allow if ALL selected chapters are free (id <= 3)
        // chapterIds contains strings like "1Pelajaran 1"
        for (const key of chapterIds) {
            const num = parseInt(key);
            if (isNaN(num) || num > 3) return false;
        }
        return true;
    },
    // Kanji: free = N5 Part 1 only (set index 0)
    kanji:   (setIndex) => isPremium() || setIndex === 0,
    // Kana: fully free
    kana:    () => true,
};

// ── canAccess: single gate function ──────────────────
function canAccess(feature, param) {
    const rule = ACCESS_RULES[feature];
    if (!rule) return isPremium(); // unknown feature → require premium
    return rule(param);
}

function isLessonLocked(lessonId) {
    return !canAccess('lesson', lessonId);
}

// ════════════════════════════════════════════════════════
// renderPremiumGateHTML — inline locked-state UI
// Used inside feature panels when isPremiumUser() = false
// ════════════════════════════════════════════════════════
function renderPremiumGateHTML(featureName, desc) {
    return `<div style="
        display:flex;flex-direction:column;align-items:center;
        text-align:center;padding:36px 20px;gap:14px;
        background:var(--bg-card);border:1.5px dashed var(--border-strong);
        border-radius:24px;margin:8px 0;
    ">
        <div style="display:flex;justify-content:center;color:var(--accent-adj)">${icon('lock',40)}</div>
        <div style="font-size:16px;font-weight:800;color:var(--text-primary)">${featureName}</div>
        <div style="font-size:12px;color:var(--text-muted);line-height:1.6;white-space:pre-line">${desc}</div>
        <button onclick="showPremiumModal()" style="
            padding:12px 24px;border-radius:18px;border:none;
            background:var(--accent-primary);color:#0f0f1e;
            font-size:13px;font-weight:800;cursor:pointer;
            font-family:'DM Sans',sans-serif;
        ">${T('gate.upgradeBtn','Upgrade Premium (Akses Full Materi)')}</button>
    </div>`;
}

// ════════════════════════════════════════════════════════
// ADMIN CONTACT CONFIG — update ADMIN_WA_NUMBER to real number
// Format: 62 + phone (no leading 0). Example: 6281234567890
// ════════════════════════════════════════════════════════
const ADMIN_WA_NUMBER = '6285601381064'; // GANTI dengan nomor WA admin yang sebenarnya
const ADMIN_IG_URL    = 'https://www.instagram.com/rawliet.id?igsh=MWV6Z2p4b3hidjk5NQ==';

// ── Member ID System ─────────────────────────────────────
// Format: MNN-XXXXXX (6-digit random number)
// Stored in: Firestore users/{uid}.memberId  +  localStorage fallback
// ─────────────────────────────────────────────────────────
function generateMemberId() {
    return 'MNN-' + Math.floor(100000 + Math.random() * 900000);
}

async function getOrCreateMemberId() {
    console.log('[MEMBER_ID] getOrCreateMemberId() dipanggil — AUTH.user:', AUTH.user ? { uid: AUTH.user.uid, isGuest: AUTH.user.isGuest, memberId: AUTH.user.memberId } : null);

    // 1. Already in memory
    if (AUTH.user && AUTH.user.memberId) {
        console.log('[MEMBER_ID] Step 1 — sudah ada di memory:', AUTH.user.memberId);
        return AUTH.user.memberId;
    }

    const currentUid = AUTH.user && AUTH.user.uid;

    // 2. localStorage fallback — [FIX] HARUS divalidasi milik uid yang SAMA.
    //    Bug lama: key "mnn_member_id" tersimpan global (bukan per-user), jadi
    //    kalau ada user BARU login/daftar di browser yang sebelumnya dipakai
    //    user LAIN (device testing, dsb), ID lama ke-"warisin" ke user baru —
    //    dan karena function langsung return di sini, Firestore write buat
    //    user baru itu TIDAK PERNAH terjadi (makanya Admin Center kelihatan
    //    kosong). Sekarang cache disimpan sebagai {uid, memberId} dan cuma
    //    dipakai kalau uid-nya cocok persis dengan user yang sedang login.
    try {
        const raw = localStorage.getItem('mnn_member_id');
        if (raw) {
            let parsed = null;
            try { parsed = JSON.parse(raw); } catch(e) { /* format lama (string polos) */ }

            if (parsed && parsed.uid && parsed.memberId) {
                if (currentUid && parsed.uid === currentUid) {
                    if (AUTH.user) AUTH.user.memberId = parsed.memberId;
                    return parsed.memberId;
                }
                // uid tidak cocok (atau belum ada currentUid) — cache ini BUKAN milik
                // user yang sedang login, jangan dipakai. Lanjut ke Firestore/generate baru.
            } else if (raw && !parsed) {
                // Format lama (string polos, dari sebelum fix ini) — tidak bisa
                // dipastikan pemiliknya, buang saja supaya tidak salah pakai.
                try { localStorage.removeItem('mnn_member_id'); } catch(e) {}
            }
        }
    } catch(e) {}

    // 3. Fetch from Firestore (logged-in, non-guest only)
    console.log('[MEMBER_ID] Step 3 — cek syarat baca Firestore:',
                'AUTH.user?', !!AUTH.user, '| isGuest?', AUTH.user?.isGuest, '| uid?', AUTH.user?.uid, '| _fbDb ready?', typeof _fbDb !== 'undefined');
    if (AUTH.user && !AUTH.user.isGuest && AUTH.user.uid && typeof _fbDb !== 'undefined') {
        try {
            const snap = await _fbDb.collection('users').doc(AUTH.user.uid).get();
            console.log('[MEMBER_ID] Step 3 — hasil baca Firestore: exists=', snap.exists, '| memberId=', snap.exists ? snap.data().memberId : null);
            if (snap.exists && snap.data().memberId) {
                const mid = snap.data().memberId;
                AUTH.user.memberId = mid;
                try { localStorage.setItem('mnn_member_id', JSON.stringify({ uid: AUTH.user.uid, memberId: mid })); } catch(e) {}
                console.log('[MEMBER_ID] Loaded from Firestore:', mid);
                return mid;
            }
        } catch(e) { console.warn('[MEMBER_ID] Firestore read failed:', e.code || '', e.message); }
    } else {
        console.warn('[MEMBER_ID] Step 3 DISKIP — syarat di atas tidak terpenuhi, langsung ke generate baru tanpa cek Firestore dulu.');
    }

    // 4. Generate new ID
    const newId = generateMemberId();
    if (AUTH.user) AUTH.user.memberId = newId;
    try { localStorage.setItem('mnn_member_id', JSON.stringify({ uid: currentUid || null, memberId: newId })); } catch(e) {}
    console.log('[MEMBER_ID] Generated new ID:', newId);

    // 5. Save to Firestore (non-blocking, merge so isPremium is safe)
    console.log('[MEMBER_ID] Step 5 — cek syarat tulis Firestore:',
                'AUTH.user?', !!AUTH.user, '| isGuest?', AUTH.user?.isGuest, '| uid?', AUTH.user?.uid, '| _fbDb ready?', typeof _fbDb !== 'undefined');
    if (AUTH.user && !AUTH.user.isGuest && AUTH.user.uid && typeof _fbDb !== 'undefined') {
        _fbDb.collection('users').doc(AUTH.user.uid)
            .set({ memberId: newId }, { merge: true })
            .then(() => console.log('[MEMBER_ID] Saved to Firestore:', newId, '| uid:', AUTH.user.uid))
            .catch(e => console.error('[MEMBER_ID] Firestore save FAILED:', e.code || '', e.message, '| uid:', AUTH.user.uid));
    } else {
        console.warn('[MEMBER_ID] Step 5 DISKIP — syarat di atas tidak terpenuhi, TIDAK PERNAH nulis ke Firestore. Ini kemungkinan besar penyebab bug-nya.');
    }
    return newId;
}

// ── Premium Modal ────────────────────────────────────────
// ── WhatsApp Upgrade Message Builder ─────────────────────
// Builds the pre-filled WA message from Firebase Auth data
function _buildUpgradeMessage(memberId, email) {
    return [
        'Halo Admin MNN Learning,',
        '',
        'Saya ingin upgrade ke Premium. Mohon informasi cara pembayarannya.',
        '',
        `Email: ${email}`,
        `ID Member: ${memberId}`,
        '',
        'Terima kasih.'
    ].join('\n');
}

// ── Konfirmasi pembayaran (tombol "Saya Sudah Bayar") ──────
function _buildPaymentConfirmMessage(memberId, email, name) {
    return [
        'Halo Admin MNN Learning,',
        '',
        'Saya sudah melakukan pembayaran Premium via QRIS (manual). Mohon dibantu verifikasi.',
        '',
        `Nama: ${name || '-'}`,
        `Email: ${email}`,
        `ID Member: ${memberId}`,
        '',
        'Bukti pembayaran saya lampirkan di chat ini.',
        '',
        'Terima kasih.'
    ].join('\n');
}

// ── Pembayaran otomatis sudah berhasil tetapi Premium belum aktif ──
function _buildAutoPaymentStuckMessage(memberId, email) {
    return [
        'Halo Admin MNN Learning,',
        '',
        'Pembayaran Premium saya lewat metode otomatis sudah berhasil, tetapi Premium belum aktif di akun saya. Mohon dibantu aktivasi.',
        '',
        `Email: ${email}`,
        `ID Member: ${memberId}`,
        'No. invoice / referensi: ',
        '',
        'Terima kasih.'
    ].join('\n');
}

// ── Standalone CTA — dapat dipanggil dari mana saja ──────
// Digunakan oleh tombol "Upgrade Premium via WhatsApp" di luar modal
async function openWhatsAppUpgrade() {
    const btn = document.getElementById('wa-upgrade-cta-btn');
    const isRealUser = AUTH.user && !AUTH.user.isGuest && !window._guestMode;

    // Loading state
    if (btn) { btn.disabled = true; btn.classList.add('btn-spin'); btn.textContent = T('pm.preparing','Menyiapkan pesan...'); }

    let memberId = 'Guest';
    let email    = 'Guest';

    if (isRealUser) {
        email = AUTH.user?.email || 'unknown@email.com';
        try {
            memberId = await getOrCreateMemberId();
        } catch(e) {
            memberId = AUTH.user?.uid ? AUTH.user.uid.slice(0,8).toUpperCase() : 'UNKNOWN';
        }
    }

    const msg  = _buildUpgradeMessage(memberId, email);
    const url  = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener');

    // Restore button
    if (btn) { btn.disabled = false; btn.innerHTML = T('pm.waBtn','Upgrade Premium via WhatsApp'); }
}

// ── Tripay: warna badge kasar berdasarkan nama channel (fallback navy kalau tidak dikenali) ──
// Catatan: hex di bawah ini pendekatan warna brand publik masing-masing bank/e-wallet
// (bukan diambil dari brand guideline resmi), cukup buat kebutuhan badge kecil ini.
function _pmColorFor(name) {
    const n = (name || '').toLowerCase();
    // E-wallet & QRIS
    if (n.includes('qris') && n.includes('shopee')) return { bg: '#EE4D2D', fg: '#fff' };
    if (n.includes('qris')) return { bg: '#ffffff', fg: '#c8102e' };
    if (n.includes('ovo')) return { bg: '#4C3494', fg: '#fff' };
    if (n.includes('dana')) return { bg: '#118EEA', fg: '#fff' };
    if (n.includes('gopay') || n.includes('go-pay') || n.includes('go pay')) return { bg: '#00AA13', fg: '#fff' };
    if (n.includes('shopee')) return { bg: '#EE4D2D', fg: '#fff' };
    if (n.includes('linkaja') || n.includes('link aja')) return { bg: '#E9262A', fg: '#fff' };
    // Virtual Account bank
    if (n.includes('cimb')) return { bg: '#ED1C24', fg: '#fff' };
    if (n.includes('bni')) return { bg: '#F37021', fg: '#fff' };
    if (n.includes('bri')) return { bg: '#00529C', fg: '#fff' };
    if (n.includes('mandiri')) return { bg: '#003D79', fg: '#fff' };
    if (n.includes('bca')) return { bg: '#0066B3', fg: '#fff' };
    if (n.includes('permata')) return { bg: '#00A19A', fg: '#fff' };
    if (n.includes('danamon')) return { bg: '#FBB614', fg: '#1a1a1a' };
    if (n.includes('bsi') || n.includes('syariah indonesia')) return { bg: '#00A39D', fg: '#fff' };
    if (n.includes('muamalat')) return { bg: '#00563F', fg: '#fff' };
    return { bg: null, fg: null }; // default navy (kartu kredit, channel lain yang belum dipetakan)
}

// ── Tripay: ambil daftar channel yang BENAR-BENAR aktif di akun, render sebagai grid klik-langsung-bayar ──
function _applyLivePrice(p) {
    const t = 'Rp ' + Math.round(p).toLocaleString('id-ID');
    document.querySelectorAll('[data-live-price]').forEach(el => { el.textContent = t; });
}
async function _loadTripayChannels({ uid, email, amount }) {
    const grid = document.getElementById('pm-channel-grid');
    if (!grid) return;
    grid.innerHTML = '<div style="grid-column:span 2;text-align:center;font-size:11px;color:var(--pm-white-faint);padding:10px 0">' + T('pm.loadingMethods','Memuat metode pembayaran…') + '</div>';
    try {
        const res = await fetch('/api/tripay-payment-methods', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount }),
        });
        const data = await res.json();
        if (!res.ok || !data.methods || !data.methods.length) {
            throw new Error(data.error || T('pay.noMethods','Tidak ada metode pembayaran aktif'));
        }
        if (Number(data.price) > 0) { amount = Number(data.price); window._pmPrice = amount; _applyLivePrice(amount); }
        grid.innerHTML = '';
        const nf = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
        const feeOf = f => { if (f == null) return 0; if (typeof f === 'number') return f; return (Number(f.flat) || 0) + Math.ceil(amount * (Number(f.percent) || 0) / 100); };
        const btn = document.getElementById('pm-confirm-btn'), lbl = document.getElementById('pm-confirm-btn-label');
        window._pmSel = null;
        const _ord = c => (String(c).toUpperCase().startsWith('QRIS') ? 0 : 1);
        const _isVA = c => /VA$/i.test(String(c));
        const mkHead = (txt, sub) => { const h = document.createElement('div'); h.className = 'pm-grp-h'; h.innerHTML = `<b>${txt}</b><span>${sub}</span>`; return h; };
        const vaBox = document.createElement('div'); vaBox.className = 'pm-va-box'; vaBox.style.display = 'none';
        let vaCount = 0;
        grid.appendChild(mkHead(T('pm.autoGrp', 'Nominal terisi otomatis'), T('pm.autoGrpSub', 'QRIS dan e-wallet, tinggal bayar')));
        data.methods.slice().sort((a, b) => _ord(a.code) - _ord(b.code)).forEach(m => {
            const color = _pmColorFor(m.name);
            const fee = feeOf(m.fee);
            const chip = document.createElement('button');
            chip.type = 'button'; chip.className = 'pm-ch';
            const safe = String(m.name).replace(/</g, '&lt;');
            const logo = m.image
                ? `<span class="pm-ch-logo"><img src="${String(m.image).replace(/"/g, '')}" alt="" loading="lazy" onerror="this.parentNode.classList.add('nologo');this.remove()"></span>`
                : `<span class="pm-ch-logo nologo" style="${color.bg ? 'background:' + color.bg + ';color:' + color.fg : ''}">${String(m.code).slice(0, 6)}</span>`;
            chip.innerHTML = `${logo}<span class="pm-ch-name">${safe}</span><span class="pm-ch-fee">${fee ? '+ ' + nf(fee) : T('pm.noFee', 'Tanpa biaya')}</span>` + (_ord(m.code) === 0 ? `<span class="pm-ch-tag">${T('pm.easiest', 'Paling mudah')}</span>` : '');
            chip.onclick = () => {
                grid.querySelectorAll('.pm-ch').forEach(c => c.classList.remove('sel'));
                chip.classList.add('sel');
                window._pmSel = m.code;
                if (btn) {
                    btn.disabled = false; btn.style.opacity = ''; btn.style.cursor = 'pointer';
                    btn.onclick = () => _payWithTripayChannel({ uid, email, amount, code: m.code, chipEl: btn });
                }
                if (lbl) lbl.textContent = TF('pm.payWith', 'Bayar {t} dengan {m}', { t: nf(amount + fee), m: m.name });
            };
            if (_isVA(m.code)) { vaBox.appendChild(chip); vaCount++; } else { chip.dataset.auto = '1'; grid.appendChild(chip); }
        });
        if (vaCount) {
            vaBox.style.display = 'grid';
            grid.appendChild(mkHead(T('pm.vaTitle', 'Transfer Bank (Virtual Account)'), T('pm.vaSub', 'Pilih VA dari bank yang sama dengan aplikasi banking kamu (BCA ke BCA, BRI ke BRI, dst)')));
            grid.appendChild(vaBox);
        }
        const hint = document.createElement('div');
        hint.className = 'pm-ch-hint';
        hint.textContent = T('pm.vaHint', 'Bayar sesuai total yang tertera di tombol (sudah termasuk biaya kanal), bukan harga dasar. VA antarbank sering ditolak aplikasi bank, jadi pakai VA bank yang sama atau QRIS.');
        grid.appendChild(hint);
    } catch (err) {
        console.error('[_loadTripayChannels] Gagal ambil metode pembayaran:', err);
        grid.innerHTML = '<div style="grid-column:span 2;text-align:center;font-size:11px;color:var(--pm-red-dim);padding:10px 0">' + T('pm.loadFail','Gagal memuat metode pembayaran. Coba lagi nanti atau hubungi Admin.') + '</div>';
    }
}

// ── Tripay: channel yang butuh customer_phone buat deep-link ke app e-wallet ──
// (VA nggak butuh ini — cuma nomor rekening tujuan yang penting)
const _TRIPAY_PHONE_REQUIRED_CODES = ['OVO', 'SHOPEEPAY', 'QRIS', 'QRIS2', 'QRIS_SHOPPEEPAY', 'QRISC', 'DANA'];

function _normalizeIdPhone(raw) {
    const digits = (raw || '').replace(/[^\d]/g, '');
    if (!digits) return null;
    if (digits.startsWith('62')) return digits;
    if (digits.startsWith('0')) return '62' + digits.slice(1);
    return '62' + digits; // user ketik tanpa 0 di depan, mis. "812..."
}

// ── Tripay: buat transaksi untuk channel yang diklik, lalu redirect ke halaman pembayaran ──
async function _payWithTripayChannel({ uid, email, amount, code, chipEl }) {
    const phoneInput = document.getElementById('pm-auto-phone');
    const phoneErr = document.getElementById('pm-auto-phone-err');
    const rawPhone = phoneInput ? phoneInput.value.trim() : '';
    const normalizedPhone = _normalizeIdPhone(rawPhone);
    const phoneRequired = _TRIPAY_PHONE_REQUIRED_CODES.includes((code || '').toUpperCase());

    if (phoneRequired && (!normalizedPhone || normalizedPhone.length < 10)) {
        if (phoneErr) phoneErr.style.display = 'block';
        if (phoneInput) { phoneInput.style.borderColor = 'var(--pm-red-dim)'; phoneInput.focus(); }
        return;
    }
    if (phoneErr) phoneErr.style.display = 'none';
    if (phoneInput) phoneInput.style.borderColor = '';

    const originalHTML = chipEl.innerHTML;
    chipEl.style.opacity = '.6';
    chipEl.style.pointerEvents = 'none';
    chipEl.innerHTML = '<span style="width:12px;height:12px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;display:inline-block;animation:pmSpin .7s linear infinite"></span> ' + T('pm.processing','Memproses…');

    try {
        const res = await fetch('/api/tripay-create-transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, email, amount, paymentMethod: code, customerPhone: normalizedPhone || undefined }),
        });
        const data = await res.json();
        if (!res.ok || !data.paymentUrl) {
            throw new Error(data.error || T('pay.txFail','Gagal membuat transaksi'));
        }
        window.open(data.paymentUrl, '_blank', 'noopener');
        closePremiumModal();
    } catch (err) {
        console.error('[_payWithTripayChannel] Error:', err);
        alert(TF('pm.startFail','Gagal memulai pembayaran: {msg}.\nSilakan coba lagi atau hubungi Admin via WhatsApp.',{msg: err.message || T('pm.somethingWrong','terjadi kesalahan')}));
        chipEl.style.opacity = '';
        chipEl.style.pointerEvents = '';
        chipEl.innerHTML = originalHTML;
    }
}


// ── Panel Premium: tabel Gratis vs Premium (angka dihitung dari data, bukan ditulis tangan) ──
function _fillPremiumCompare() {
    const body = document.getElementById('pm-compare-body');
    if (!body) return;
    const nf = n => Number(n).toLocaleString((window.MNN_I18N && MNN_I18N.locale) ? MNN_I18N.locale() : 'id-ID');
    let lessons = 0, vocab = 0, freeVocab = 0, bunpou = 0, freeBunpou = 0, freeLessons = 3, kanji = 0;
    try {
        const all = [].concat(DB.book1 || [], DB.book2 || [], DB.book3 || []);
        lessons = all.length;
        all.forEach(l => {
            vocab += (l.vocab || []).length; bunpou += (l.bunpou || []).length;
            if (l.id <= 3) { freeVocab += (l.vocab || []).length; freeBunpou += (l.bunpou || []).length; }
        });
        kanji = (typeof KANJI !== 'undefined') ? KANJI.length : 0;
    } catch (e) {}
    const yes = T('pm.cmp.yes', 'Ya'), no = '—';
    const rows = [
        [T('pm.cmp.lessons', 'Pelajaran'), freeLessons, nf(lessons)],
        [T('pm.cmp.vocab', 'Kosakata'), nf(freeVocab), nf(vocab)],
        [T('pm.cmp.bunpou', 'Tata bahasa (bunpou)'), nf(freeBunpou), nf(bunpou)],
        [T('pm.cmp.kanji', 'Kanji + urutan goresan'), T('pm.cmp.kanjiFree', 'N5 bagian 1'), nf(kanji)],
        [T('pm.cmp.quiz', 'Quiz, Renshū, flashcard'), T('pm.cmp.ch13', 'Pelajaran 1–3'), T('pm.cmp.allCh', 'Semua pelajaran')],
        [T('pm.cmp.search', 'Cari semua kosakata'), no, yes],
        [T('pm.cmp.dokkai', 'Dokkai (bacaan)'), T('pm.cmp.dokFree', '3 bacaan N5'), 'N5–N1'],
        [T('pm.cmp.exam', 'Simulasi Ujian'), 'N5', (window.MNN_EDITION === 'id' ? 'N5–N1 + JFT' : 'N5, N4 + JFT')],
        ...((window.MNN_EDITION_FLAGS && window.MNN_EDITION_FLAGS.showMoreApps) ? [[T('pm.cmp.bonus', 'Bonus: Kana Learning & JLPT Simulation'), no, T('pm.cmp.free', 'Gratis')]] : []),
        [T('pm.cmp.basics', 'Kana, Josuushi, furigana, romaji, audio, mode gelap, warna tema'), yes, yes],
    ];
    body.innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td class="${r[1] === no ? 'pm2-no' : ''}">${r[1]}</td><td>${r[2]}</td></tr>`).join('');
}

// ── Panel Premium (halaman di navigasi): keuntungan, tabel Gratis vs Premium, harga, tombol upgrade ──
function renderPremiumPage() {
    const box = document.getElementById('premium-page-inner');
    if (!box) return;
    const loc = (window.MNN_I18N && MNN_I18N.locale) ? MNN_I18N.locale() : 'id-ID';
    if (isPremiumUser()) {
        const u = AUTH.user || {};
        box.innerHTML = `
          <div class="pp-card pp-status">
            <div class="pp-title">${T('pm.activeTitle','Premium Aktif')}</div>
            <div class="pp-row"><span>Member ID</span><b>${escHTML(u.memberId || '—')}</b></div>
            <div class="pp-row"><span>Email</span><b>${escHTML(u.email || '—')}</b></div>
          </div>`;
        return;
    }
    const isRealUser = AUTH.user && !AUTH.user.isGuest && !window._guestMode;
    const cta = isRealUser
        ? `<button class="pp-cta" onclick="showPremiumModal()">${T('profile.upgradePremium','Upgrade Premium')}</button>`
        : `<button class="pp-cta" onclick="pmGuestLogin()">${T('pm.loginToUpgrade','Masuk untuk Upgrade')}</button>`;
    let vocab = 0, kanji = 0;
    try { vocab = totalVocab(); } catch (e) {}
    try { kanji = (typeof KANJI !== 'undefined') ? KANJI.length : 352; } catch (e) {}
    const vocabTxt = Number(vocab || 2318).toLocaleString(loc);
    const chk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    const feat = (a, b) => `<li>${chk}<span><b>${a}</b> ${b}</span></li>`;
    box.innerHTML = `
      <div class="pp-card pp-price">
        <div class="pp-eyebrow">${T('pm.lifetimeOnce','Akses Selamanya · Sekali Bayar')}</div>
        <div class="pp-amount" data-live-price>${((window.MNN_EDITION_FLAGS || {}).paymentProvider === 'polar') ? '$9.99' : 'Rp ' + (window._pmPrice || 29000).toLocaleString('id-ID')}</div>
        <div class="pp-note">${T('pm.priceChange','Harga bisa berubah kapan saja.')} ${T('pm.dontMiss','Jangan lewatkan kesempatanmu di harga ini.')}</div>
        ${cta}
        ${isRealUser ? '' : `<div class="pp-sub">${T('pm.guestText','Login terlebih dahulu untuk mendapatkan Member ID dan proses upgrade yang lebih mudah.')}</div>`}
      </div>
      <div class="pp-card">
        <div class="pp-title">${T('pm.youGet','Yang Kamu Dapatkan')}</div>
        <ul class="pp-list">
          ${feat(T('pm.f1','50 Pelajaran Lengkap'), T('pm.f1b','— Buku I & II Minna no Nihongo'))}
          ${feat(vocabTxt + ' ' + T('pm.f2','Kosakata + Quiz'), T('pm.f2b','— semua bab, tanpa batas'))}
          ${feat(kanji + ' Kanji N5–N4', T('pm.f3b','— flashcard, kuis & latihan menulis'))}
          ${feat('Renshū', T('pm.f4b','& latihan tata bahasa lanjutan'))}
          ${feat(T('pm.f5','Roadmap belajar terpandu'), T('pm.f5b','— jalur jelas dari dasar sampai siap ujian'))}
          ${feat(T('pm.f6','Semua update materi mendatang'), T('pm.f6b','— gratis, tanpa biaya tambahan'))}
        </ul>
      </div>
      <div class="pp-card pm2-cmp">
        <div class="pp-title">${T('pm.cmp.title','Gratis vs Premium')}</div>
        <table class="pm2-table">
          <thead><tr><th></th><th>${T('pm.cmp.colFree','Gratis')}</th><th>Premium</th></tr></thead>
          <tbody id="pm-compare-body"></tbody>
        </table>
      </div>
      <div class="pp-card">
        <div class="pp-title">${T('pm.bonusTitle','Bonus 2 Aplikasi Gratis')}</div>
        <p class="pp-text">${T('pm.bonusText','Upgrade sekali, nikmati fitur premium selamanya, dan dapatkan akses gratis ke')} <b>Kana Learning</b> ${T('pm.and','dan')} <b>JLPT Simulation</b>.</p>
        <div class="pp-apps">
          <div class="pp-app"><img src="assets/logo-kana.png" alt="Kana Learning"><b>Kana Learning</b><span>Hiragana &amp; Katakana</span></div>
          <div class="pp-app"><img src="assets/logo-jlpt.png" alt="JLPT Simulation"><b>JLPT Simulation</b><span>${T('pm.jlptSub','Simulasi Ujian N5–N1')}</span></div>
        </div>
      </div>
      ${cta}`;
    try { _fillPremiumCompare(); } catch (e) {}
}

async function showPremiumModal() {
    const m = document.getElementById('premium-modal');
    if (!m) return;
    try { _fillPremiumCompare(); } catch(e) {}

    // Vocab count: dynamic + locale-aware (was hardcoded "2.318" in HTML)
    try {
        const _vc = totalVocab().toLocaleString((window.MNN_I18N && MNN_I18N.locale) ? MNN_I18N.locale() : 'id-ID');
        ['premium-vocab-count','premium-vocab-count-2'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = _vc; });
    } catch(e) {}
    // Show modal immediately, populate identity async
    m.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    // Reset scroll to top (the sheet is the last child of the modal overlay)
    requestAnimationFrame(() => {
        const sheet = m.lastElementChild;
        if (sheet) sheet.scrollTop = 0;
    });

    const midEl        = document.getElementById('pm-member-id');
    const emailEl       = document.getElementById('pm-email');
    const waBtn          = document.getElementById('pm-wa-btn');
    const igBtn          = document.getElementById('pm-ig-btn');
    const confirmBtn    = document.getElementById('pm-confirm-btn');
    const confirmLabel  = document.getElementById('pm-confirm-btn-label');
    const guestNote      = document.getElementById('pm-guest-note');
    const msgPrevWrap    = document.getElementById('pm-msg-preview-wrap');
    const msgPrev        = document.getElementById('pm-msg-preview');
    const manualPayment  = document.getElementById('pm-manual-payment');
    const autoPayment    = document.getElementById('pm-auto-payment');
    const autoStatus     = document.getElementById('pm-auto-status');
    const verifyInfo      = document.getElementById('pm-verify-info');
    const trustInfo        = document.getElementById('pm-trust-info');
    const finePrint      = document.getElementById('pm-fine-print');
    const dividerLabel   = document.getElementById('pm-payment-divider-label');

    // Reset tombol utama ke kondisi default setiap modal dibuka (jaga-jaga sisa state dari mode otomatis sebelumnya)
    if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.style.opacity = '';
        confirmBtn.style.cursor = 'pointer';
    }

    const isRealUser = AUTH.user && !AUTH.user.isGuest && !window._guestMode;

    // ── Tiga keadaan panel: 'premium' (status singkat, tanpa promosi), 'guest' (promosi + tombol masuk dulu),
    //    'free' (login, belum Premium — alur pembayaran seperti biasa) ──
    const pmState = isPremiumUser() ? 'premium' : (isRealUser ? 'free' : 'guest');
    m.dataset.pmState = pmState;
    _pmApplyState(m, pmState);

    if (pmState === 'premium') {
        // Premium aktif: hanya identitas member, tanpa promosi/pembayaran
        if (emailEl) emailEl.textContent = AUTH.user.email || '—';
        if (midEl)   midEl.textContent   = (AUTH.user.memberId || '...');
        if (guestNote) guestNote.style.display = 'none';
        try { const memberId = await getOrCreateMemberId(); if (midEl) midEl.textContent = memberId; } catch (e) {}
        return;
    }


    // ── Tentukan mode: OTOMATIS hanya untuk user yang sudah login
    //    (perlu uid untuk menautkan transaksi). Guest selalu MANUAL. ──
    let mode = 'manual';
    if (isRealUser && typeof PAY_FLAG !== 'undefined') {
        try { mode = await PAY_FLAG.getMode(); } catch (e) { mode = 'manual'; }
    }
    const isAuto = mode === 'auto';

    // Toggle tampilan sesuai mode
    if (manualPayment) manualPayment.style.display = isAuto ? 'none' : 'flex';
    if (autoPayment)   autoPayment.style.display   = isAuto ? 'flex' : 'none';
    if (autoStatus)    autoStatus.style.display    = isAuto ? 'flex' : 'none';
    if (verifyInfo)    verifyInfo.style.display    = isAuto ? 'none' : 'flex';
    if (trustInfo)      trustInfo.style.display      = isAuto ? 'none' : 'flex';
    if (waBtn)          waBtn.style.display          = isAuto ? 'none' : 'flex';
    if (igBtn)          igBtn.style.display          = isAuto ? 'none' : 'flex';
    if (finePrint) {
        finePrint.style.display = isAuto ? 'none' : 'block';
    }
    if (dividerLabel) dividerLabel.textContent = isAuto ? T('pm.payMethods','Metode Pembayaran') : T('pm.payQris','Pembayaran QRIS');
    if (confirmLabel) confirmLabel.textContent = isAuto ? T('pm.continuePay','Lanjutkan ke Pembayaran') : T('pm.iPaid','Saya Sudah Bayar');

    if (isRealUser) {
        const email    = AUTH.user.email || 'unknown@email.com';
        const name     = AUTH.user.displayName || AUTH.user.email?.split('@')[0] || '—';
        const uid      = AUTH.user.uid;
        if (emailEl)  emailEl.textContent = email;
        if (midEl)    midEl.textContent   = '...';
        if (guestNote) guestNote.style.display = 'none';

        try {
            const memberId = await getOrCreateMemberId();
            if (midEl) midEl.textContent = memberId;

            const _why0 = PAY_FLAG.lastReason || '';
            // Dua cara bayar selalu tersedia untuk user login. Otomatis hanya diblokir bila flag memang mati/maintenance
            // (server tetap memvalidasi flag lagi saat transaksi dibuat).
            window._pmCtx = { memberId, email, uid, name, autoAvailable: true, autoBlocked: (!isAuto && (_why0 === 'flag-off' || _why0 === 'maintenance')) ? _why0 : '', autoLoaded: false };
            _pmSetMethod(isAuto ? 'auto' : 'manual');
        } catch(e) {
            if (midEl) midEl.textContent = 'Error';
            if (waBtn) waBtn.href = `https://wa.me/${ADMIN_WA_NUMBER}`;
            const betaWaBtn = document.getElementById('pm-auto-beta-wa');
            if (betaWaBtn) betaWaBtn.href = `https://wa.me/${ADMIN_WA_NUMBER}`;
            if (confirmBtn) {
                confirmBtn.onclick = () => {
                    closePremiumModal();
                    window.open(`https://wa.me/${ADMIN_WA_NUMBER}`, '_blank', 'noopener');
                };
            }
        }
    } else {
        // Guest / not logged in — selalu MANUAL (butuh login untuk mode otomatis)
        const fallbackMsg = _buildUpgradeMessage('Guest', 'Guest');
        const confirmFallback = _buildPaymentConfirmMessage('—', '—', '—');
        if (midEl)    midEl.textContent   = T('pm.loginRequired','Login diperlukan');
        if (emailEl)  emailEl.textContent = '—';
        if (guestNote) guestNote.style.display = 'flex';
        // Tamu TIDAK boleh langsung membayar: tombol utama = masuk/daftar dulu, panel pembayaran disembunyikan.
        if (confirmLabel) confirmLabel.textContent = T('pm.loginToUpgrade', 'Masuk untuk Upgrade');
        if (confirmBtn) confirmBtn.onclick = pmGuestLogin;
        if (waBtn)        waBtn.style.display = 'none';
        if (igBtn)        igBtn.style.display = 'none';
        if (msgPrevWrap)  msgPrevWrap.style.display = 'none';
        if (verifyInfo)   verifyInfo.style.display = 'none';
        if (trustInfo)    trustInfo.style.display = 'none';
        if (finePrint)    finePrint.style.display = 'none';
        if (autoStatus)   autoStatus.style.display = 'none';
    }
}


// ── Pilih metode bayar di modal Premium: 'auto' (Tripay, aktif otomatis) atau 'manual' (QRIS statis, konfirmasi admin) ──
function _pmSetMethod(method) {
    const ctx = window._pmCtx;
    if (!ctx) return;
    const auto = method === 'auto' && ctx.autoAvailable;
    const $ = id => document.getElementById(id);
    const show = (id, on, d) => { const e = $(id); if (e) e.style.display = on ? (d || 'flex') : 'none'; };

    const tabs = $('pm-method-tabs');
    if (tabs) {
        tabs.style.display = ctx.autoAvailable ? 'grid' : 'none';
        tabs.querySelectorAll('[data-pm-method]').forEach(b => b.classList.toggle('active', b.dataset.pmMethod === (auto ? 'auto' : 'manual')));
    }
    show('pm-manual-payment', !auto);
    show('pm-auto-payment', auto);
    show('pm-auto-status', auto);
    show('pm-verify-info', !auto);
    show('pm-trust-info', !auto);
    show('pm-wa-btn', !auto);
    show('pm-ig-btn', !auto);
    show('pm-fine-print', !auto, 'block');

    const divider = $('pm-payment-divider-label');
    if (divider) divider.textContent = auto ? T('pm.payMethods','Metode Pembayaran') : T('pm.payQris','Pembayaran QRIS');

    const confirmBtn = $('pm-confirm-btn'), confirmLabel = $('pm-confirm-btn-label');
    const waBtn = $('pm-wa-btn'), msgPrev = $('pm-msg-preview'), msgPrevWrap = $('pm-msg-preview-wrap');
    if (auto) {
        if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.style.opacity = '.5'; confirmBtn.style.cursor = 'default'; confirmBtn.onclick = null; }
        if (confirmLabel) confirmLabel.textContent = T('pm.pickAbove','Pilih metode pembayaran');
        if (msgPrevWrap) msgPrevWrap.style.display = 'none';
        const blk = ctx.autoBlocked, grid = $('pm-channel-grid');
        if (blk) {
            if (grid) grid.innerHTML = '<div style="grid-column:span 2;text-align:center;font-size:12px;line-height:1.5;padding:12px 4px;color:var(--text-muted)">' + (blk === 'maintenance' ? 'Pembayaran otomatis sedang maintenance. Silakan pakai tab QRIS Manual.' : 'Pembayaran otomatis belum diaktifkan. Silakan pakai tab QRIS Manual.') + '</div>';
        } else if ((window.MNN_EDITION_FLAGS || {}).paymentProvider !== 'polar' && (!ctx.autoLoaded || (grid && !grid.children.length))) {
            ctx.autoLoaded = true;
            _loadTripayChannels({ uid: ctx.uid, email: ctx.email, amount: 29000 });
        }
        const betaWaBtn = $('pm-auto-beta-wa');
        if (betaWaBtn) betaWaBtn.href = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(_buildAutoPaymentStuckMessage(ctx.memberId, ctx.email))}`;
    } else {
        const msg = _buildUpgradeMessage(ctx.memberId, ctx.email);
        if (waBtn) waBtn.href = `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(msg)}`;
        if (confirmBtn) {
            confirmBtn.disabled = false; confirmBtn.style.opacity = ''; confirmBtn.style.cursor = 'pointer';
            const confirmMsg = _buildPaymentConfirmMessage(ctx.memberId, ctx.email, ctx.name);
            confirmBtn.onclick = () => {
                closePremiumModal();
                window.open(`https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(confirmMsg)}`, '_blank', 'noopener');
            };
        }
        if (confirmLabel) confirmLabel.textContent = T('pm.iPaid','Saya Sudah Bayar');
        if (msgPrev) { msgPrev.textContent = msg; if (msgPrevWrap) msgPrevWrap.style.display = 'flex'; }
    }
}

// Atur bagian mana dari panel Premium yang tampil untuk tiap keadaan
function _pmApplyState(m, st) {
    const show = (el, on, d) => { if (el) el.style.display = on ? (d || '') : 'none'; };
    m.querySelectorAll('[data-pm-sec="promo"]').forEach(el => show(el, st !== 'premium', 'contents'));
    m.querySelectorAll('[data-pm-sec="pay"]').forEach(el => show(el, st === 'free', 'contents'));
    show(document.getElementById('pm-identity-card'), st !== 'guest', 'flex');
    show(document.getElementById('pm-hero-stats'), st !== 'premium', 'grid');
    show(document.getElementById('pm-confirm-btn'), st !== 'premium', 'flex');
    if (st === 'premium') {
        ['pm-info-link','pm-auto-status','pm-wa-btn','pm-ig-btn','pm-guest-note','pm-msg-preview-wrap','pm-verify-info','pm-trust-info','pm-fine-print']
            .forEach(id => show(document.getElementById(id), false));
    }
    const title = document.getElementById('pm-hero-title');
    if (title) {
        if (!title.dataset.orig) title.dataset.orig = title.innerHTML;
        title.innerHTML = st === 'premium'
            ? '<span style="color:#ff8a97">' + T('pm.activeTitle', 'Premium Aktif') + '</span>'
            : title.dataset.orig;
    }
    const later = document.getElementById('pm-later-label');
    if (later) {
        if (!later.dataset.orig) later.dataset.orig = later.textContent;
        later.textContent = st === 'premium' ? T('pm.close', 'Tutup') : later.dataset.orig;
    }
}

// Tamu menekan tombol upgrade: arahkan ke login/daftar dulu, lalu buka lagi panel Premium setelah berhasil masuk
function pmGuestLogin() {
    window._pmReopenAfterLogin = true;
    closePremiumModal();
    try { if (typeof _showStatusToast === 'function') _showStatusToast(T('pm.loginFirstToast', 'Masuk dulu untuk upgrade Premium'), 4000); } catch (e) {}
    showAuthChoice(true);
}
function closePremiumModal() {
    const m = document.getElementById('premium-modal');
    if (!m) return;
    m.style.display = 'none';
    // Restore scroll
    document.body.style.overflow = '';
}

// ── Block helper: call at top of guarded functions ───
function _requireAccess(feature, param, label) {
    if (!canAccess(feature, param)) {
        showPremiumModal();
        console.warn(`[ACCESS BLOCKED] ${label || feature} — upgrade to Premium`);
        return false;
    }
    return true;
}

// ════════════════════════════════════════════════════════
// AUTH CHOICE SCREEN LOGIC
// ════════════════════════════════════════════════════════
let _acMode = 'login';

function showAuthChoice(force) {
    // Pemanggilan otomatis (timer/listener yang telat) TIDAK boleh memunculkan layar login di atas sesi
    // yang sudah masuk atau mode tamu — itulah "halaman login hantu" setelah logout lalu pilih Mode Tamu.
    // Pemanggilan sengaja dari tombol (Masuk dari mode tamu, upgrade Premium) memakai force=true.
    if (force !== true) {
        if (window._guestMode === true || AUTH_STATE === 'guest' || (AUTH_STATE === 'authenticated' && AUTH.user && !AUTH.user.isGuest)) {
            console.log('[AUTH] showAuthChoice diabaikan — sesi sudah aktif (' + AUTH_STATE + ')');
            return;
        }
    }
    const el = document.getElementById('auth-choice');
    if (el) { el.style.display = 'flex'; }
    acShowChoices();
}

function hideAuthChoice() {
    const el = document.getElementById('auth-choice');
    if (el) el.style.display = 'none';
}

function acShowChoices() {
    document.getElementById('auth-choice-buttons').style.display = 'flex';
    document.getElementById('auth-choice-form').style.display    = 'none';
    document.getElementById('auth-choice-form').style.flexDirection = '';
}

function acShowForm(mode) {
    _acMode = mode;
    document.getElementById('auth-choice-buttons').style.display = 'none';
    const form = document.getElementById('auth-choice-form');
    form.style.display = 'flex';
    form.style.flexDirection = 'column';

    const nameWrap    = document.getElementById('ac-name-wrap');
    const confirmWrap = document.getElementById('ac-confirm-wrap');
    const title       = document.getElementById('ac-form-title');
    const submit      = document.getElementById('ac-submit');
    const toggleLabel = document.getElementById('ac-toggle-label');
    const toggle      = document.getElementById('ac-toggle');
    const errEl       = document.getElementById('ac-error');
    if (errEl) errEl.style.display = 'none';
    const successEl   = document.getElementById('ac-success');
    if (successEl) successEl.style.display = 'none';
    const forgotWrap  = document.getElementById('ac-forgot-wrap');

    if (mode === 'register') {
        if (nameWrap)    nameWrap.style.display    = '';
        if (confirmWrap) confirmWrap.style.display = '';
        if (title)       title.textContent = T('auth.titleRegister','Daftar Akun');
        if (submit)      submit.textContent = T('auth.submitRegister','Buat Akun');
        if (toggleLabel) toggleLabel.textContent = T('auth.haveAccount','Sudah punya akun?');
        if (toggle)      toggle.textContent = T('auth.toggleLogin','Masuk');
        if (forgotWrap)  forgotWrap.style.display = 'none';
        document.getElementById('ac-password')?.setAttribute('autocomplete','new-password');
    } else {
        if (nameWrap)    nameWrap.style.display    = 'none';
        if (confirmWrap) confirmWrap.style.display = 'none';
        if (title)       title.textContent = T('auth.titleLogin','Masuk');
        if (submit)      submit.textContent = T('auth.submitLogin','Masuk');
        if (toggleLabel) toggleLabel.textContent = T('auth.noAccount','Belum punya akun?');
        if (toggle)      toggle.textContent = T('auth.toggleRegister','Daftar');
        if (forgotWrap)  forgotWrap.style.display = '';
        document.getElementById('ac-password')?.setAttribute('autocomplete','current-password');
    }
    setTimeout(() => document.getElementById('ac-email')?.focus(), 80);
}

function acToggleMode() {
    acShowForm(_acMode === 'login' ? 'register' : 'login');
}

function acShowError(msg) {
    const el = document.getElementById('ac-error');
    if (!el) return;
    el.textContent = msg;
    el.style.display = '';
    // Sembunyikan success jika ada
    const s = document.getElementById('ac-success');
    if (s) s.style.display = 'none';
}

function acShowSuccess(msg) {
    const el = document.getElementById('ac-success');
    if (!el) return;
    el.textContent = msg;
    el.style.display = '';
    // Sembunyikan error jika ada
    const e = document.getElementById('ac-error');
    if (e) e.style.display = 'none';
}

async function acForgotPassword() {
    const email = document.getElementById('ac-email')?.value?.trim();
    if (!email) {
        acShowError(T('auth.enterEmailFirst','Masukkan email kamu dulu, lalu tekan Lupa Password.'));
        return;
    }
    const btn = document.querySelector('#ac-forgot-wrap button');
    if (btn) { btn.disabled = true; btn.classList.add('btn-spin'); btn.textContent = T('auth.sending','Mengirim...'); }
    try {
        await _fbAuth.sendPasswordResetEmail(email);
        acShowSuccess(TF('auth.resetSent','Link reset password dikirim ke {email}. Cek inbox atau folder spam.',{email}));
    } catch(e) {
        acShowError(mapFirebaseError(e.code));
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = T('gate.forgot','Lupa Password?'); }
    }
}

// ── Auth loading state ──────────────────────────────────
// acSetLoading(true)  → disable tombol, mulai safety timer
// acSetLoading(false) → clear timer ONLY (tidak reset form/button text)
//   Form/button reset dilakukan oleh:
//   - _enterApp()                 (login sukses)
//   - _acReleaseLoadingOnError()  (error)
//
// Safety timer rules:
//   - TIDAK fire jika _firebaseInitFired masih false (Firebase belum siap sama sekali)
//   - TIDAK fire jika AUTH_STATE sudah berubah dari "loading" (berarti auth selesai)
//   - TIDAK fire jika btn sudah re-enabled (berarti _enterApp atau error handler sudah jalan)
//   - Timeout 30s — cukup untuk koneksi lambat dan Firestore fetch sekaligus
function acSetLoading(on) {
    const btn = document.getElementById('ac-submit');
    if (!btn) return;
    btn.disabled = on;
    btn.style.opacity = on ? '0.65' : '';
    if (on) {
        btn.classList.add('btn-spin'); btn.textContent = T('auth.processing','Memproses...');
        clearTimeout(window._acLoadingTimer);
        window._acLoadingTimer = setTimeout(() => {
            // Guard 1: Firebase belum pernah fire sama sekali — bukan timeout, masih loading
            if (!_firebaseInitFired) return;
            // Guard 2: Button sudah di-release (sukses atau error sudah ditangani)
            if (!btn.disabled) return;
            // Guard 3: AUTH sudah resolved — berarti _enterApp() yang lambat, bukan network
            if (AUTH_STATE !== "loading") {
                // Silently release — onAuthStateChanged/enterApp sedang proses
                btn.disabled = false;
                btn.style.opacity = '';
                return;
            }
            // Benar-benar timeout: Firebase Auth dan Firestore tidak merespons dalam 30s
            console.warn('[AUTH] LOGIN_TIMEOUT_TRIGGERED — 30s elapsed, no Firebase response');
            _acReleaseLoadingOnError(T('auth.slow','Koneksi lambat atau tidak ada internet. Coba lagi.'));
        }, 30000); // 30s — tolerant of slow connections + Firestore
    } else {
        clearTimeout(window._acLoadingTimer);
    }
}

// Dipanggil HANYA saat ada error — reset UI ke state normal
function _acReleaseLoadingOnError(errMsg) {
    clearTimeout(window._acLoadingTimer);
    const btn = document.getElementById('ac-submit');
    if (btn) {
        btn.disabled = false;
        btn.style.opacity = '';
    }
    acShowForm(_acMode); // restore form dan button text
    if (errMsg) acShowError(errMsg);
}

async function acSubmit() {
    const email    = document.getElementById('ac-email')?.value?.trim();
    const password = document.getElementById('ac-password')?.value;
    const errEl    = document.getElementById('ac-error');
    if (errEl) errEl.style.display = 'none';

    if (!email)    { acShowError(T('auth.enterEmail','Masukkan email kamu.')); return; }
    if (!password) { acShowError(T('auth.enterPassword','Masukkan password kamu.')); return; }

    if (_acMode === 'register') {
        const name    = document.getElementById('ac-name')?.value?.trim();
        const confirm = document.getElementById('ac-confirm')?.value;
        if (!name)             { acShowError(T('auth.enterName','Masukkan nama kamu.')); return; }
        if (password !== confirm) { acShowError(T('auth.pwdMismatch','Password tidak cocok.')); return; }
        if (password.length < 6)  { acShowError(T('auth.pwdMin','Password minimal 6 karakter.')); return; }
        acSetLoading(true);
        try {
            console.log('[AUTH] SIGNIN_REQUEST — mode: register | email:', email);
            const cred = await _fbAuth.createUserWithEmailAndPassword(email, password);
            await cred.user.updateProfile({ displayName: name });
            // Firebase Auth + profile update resolved → clear timer now.
            // onAuthStateChanged will fire → _enterApp() → release loading UI.
            clearTimeout(window._acLoadingTimer);
            const regErrEl = document.getElementById('ac-error');
            if (regErrEl) regErrEl.style.display = 'none';
            console.log('[AUTH] REGISTER_SUCCESS — Firebase Auth resolved, awaiting Firestore');
        } catch(e) {
            _acReleaseLoadingOnError(mapFirebaseError(e.code));
        }
    } else {
        acSetLoading(true);
        try {
            console.log('[AUTH] SIGNIN_REQUEST — mode: login | email:', email);
            await _fbAuth.signInWithEmailAndPassword(email, password);
            // Firebase Auth resolve = login berhasil.
            // Clear timer sekarang — Firestore fetch berjalan di onAuthStateChanged,
            // bukan bagian dari "timeout". _enterApp() yang akan release loading UI.
            clearTimeout(window._acLoadingTimer);
            // Clear error UI yang mungkin masih tampil dari percobaan sebelumnya
            const errEl = document.getElementById('ac-error');
            if (errEl) errEl.style.display = 'none';
            console.log('[AUTH] LOGIN_SUCCESS — Firebase Auth resolved, awaiting Firestore');
        } catch(e) {
            _acReleaseLoadingOnError(mapFirebaseError(e.code));
        }
    }
}

// ── Guest mode badge — show/hide in header ────────────────
// This is the ONLY place guest mode indicator is managed.
function _updateGuestBadge() {
    let badge = document.getElementById('guest-mode-badge');
    if (window._guestMode === true) {
        if (!badge) {
            // Create badge and insert into header-actions
            const headerActions = document.querySelector('.header-actions');
            if (headerActions) {
                badge = document.createElement('div');
                badge.id = 'guest-mode-badge';
                badge.className = 'guest-mode-badge';
                badge.title = T('hdr.guestBadgeTip','Mode Tamu — Bab 1–3 Gratis');
                badge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:11px;height:11px;flex-shrink:0"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> ' + T('hdr.guestBadge','TAMU');
                badge.onclick = () => navigateTo('premium');
                // Insert before the profile button
                const profileBtn = document.getElementById('btn-profile');
                if (profileBtn) {
                    headerActions.insertBefore(badge, profileBtn);
                } else {
                    headerActions.appendChild(badge);
                }
            }
        } else {
            badge.style.display = 'flex';
            badge.title = T('hdr.guestBadgeTip','Mode Tamu — Bab 1–3 Gratis');
            if (badge.lastChild && badge.lastChild.nodeType === 3) badge.lastChild.textContent = ' ' + T('hdr.guestBadge','TAMU');
        }
    } else {
        if (badge) badge.style.display = 'none';
    }
}

function acEnterGuest() {
    // FIX: Don't await signOut — set guest state atomically first,
    // then fire signOut in background. onAuthStateChanged will fire
    // but guestFlag check prevents it from overriding guest state.
    try { localStorage.setItem(GUEST_KEY, '1'); } catch(e) {}
    window._guestMode = true;
    window._pmReopenAfterLogin = false;
    // Batalkan sisa timer logout yang bisa memunculkan layar login lagi
    try { _logoutInFlight = false; clearTimeout(_logoutFailsafeTimer); } catch (e) {}
    AUTH.user = { name: 'Tamu', email: '', avatar: 'T', isGuest: true, isPremium: false, joinedAt: new Date().toISOString() };
    _setAuthState("guest");
    // Sign out any Firebase session silently (non-blocking)
    _fbAuth.currentUser ? _fbAuth.signOut().catch(()=>{}) : Promise.resolve();
    hideAuthChoice();
    _hideSplash();
    updateProfileUI();
    _updateGuestBadge();      // FIX: show TAMU badge in header
    renderChapterListHome();
    renderChapterPicker();    // FIX: re-render chapter picker so locked chapters appear disabled
    // Re-render premium-gated pages so guest mode is reflected immediately.
    // Without this, the containers show stale pre-auth content.
    console.log('[AUTH] KOTOBA_RENDER — triggered from acEnterGuest');
    renderKotobaPage();
    console.log('[AUTH] GRAMMAR_RENDER — triggered from acEnterGuest');
    // FIX v2.6.1: Show upgrade CTA for guest users
    _syncUpgradeUI();
    // Panel Profil dirender saat masih logout (form "Masuk") dan tetap terbuka di balik layar pilihan.
    // Segarkan isinya dan kembali ke Home agar tidak mendarat di halaman login lama setelah Mode Tamu.
    try { const pp = document.getElementById('profile-panel-inner'); if (pp) renderProfilePanel(pp); } catch (e) {}
    try { if (typeof navigateTo === 'function') navigateTo('dashboard'); } catch (e) {}
    console.log('[AUTH] GUEST MODE ENTERED');
}

// ════════════════════════════════════════════════════════
// FIREBASE INIT
// ════════════════════════════════════════════════════════
const firebaseConfig = {
    apiKey: "AIzaSyC7dgAO9-nOdK_p-Z7ZhJms03mjeT5m3eI",
    authDomain: "mnn-learn.firebaseapp.com",
    projectId: "mnn-learn",
    storageBucket: "mnn-learn.firebasestorage.app",
    messagingSenderId: "69394475221",
    appId: "1:69394475221:web:9e4f6c9dea5504f59d1a5c",
    measurementId: "G-L9EVXVYSSQ"
};
console.log('[AUTH] AUTH_INIT_START — initializing Firebase SDK');
firebase.initializeApp(firebaseConfig);
const _fbAuth = firebase.auth();
const _fbDb  = firebase.firestore();   // ← Firestore instance
// [PREMIUM_RESILIENCE] Jaringan seluler/ISP tertentu memutus koneksi streaming Firestore sehingga klien dianggap
// "offline" padahal internet hidup — salah satu penyebab status Premium tidak termuat. Auto-detect long-polling mengatasinya.
try { _fbDb.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch(e) { console.warn('[FIRESTORE] settings:', e.message); }

// [FIX — AUDIT] PAY_FLAG dulu dipanggil di showPremiumModal() tapi TIDAK PERNAH
// didefinisikan di manapun di seluruh file. `typeof PAY_FLAG !== 'undefined'`
// karena itu SELALU false, jadi mode pembayaran otomatis (grid channel
// Duitku/Tripay) TIDAK PERNAH bisa aktif di app yang live — selalu jatuh ke
// mode manual QRIS apapun setting Firestore-nya. Field yang dibaca di sini
// (autoPaymentEnabled/autoPaymentMaintenance) sudah dicek juga di sisi server
// (api/tripay-create-transaction.js) — jadi satu dokumen config yang sama
// ngontrol dua-duanya secara konsisten. Di-cache 60 detik biar gak nge-hit
// Firestore tiap kali modal Premium dibuka.
const PAY_FLAG = {
    _cache: null,
    _cacheTime: 0,
    lastReason: '',   // '' = normal; selain itu = alasan jatuh ke manual (mis. permission-denied, doc-missing, maintenance)
    _on(v) { return v === true || v === 'true' || v === 1 || v === '1'; },
    async getMode() {
        const now = Date.now();
        if (this._cache === 'auto' && (now - this._cacheTime) < 60000) return this._cache;
        try {
            let snap;
            // Utamakan server (hindari data lama dari cache offline); fallback ke cache bila offline.
            try { snap = await _fbDb.collection('config').doc('appSettings').get({ source: 'server' }); }
            catch (e1) { snap = await _fbDb.collection('config').doc('appSettings').get(); this.lastReason = 'cache:' + (e1.code || e1.message); }
            if (!snap.exists) { this.lastReason = 'doc-missing'; console.warn('[PAY_FLAG] config/appSettings tidak ada'); return 'manual'; }
            const st = snap.data() || {};
            const en = this._on(st.autoPaymentEnabled), mt = this._on(st.autoPaymentMaintenance);
            console.log('[PAY_FLAG] appSettings:', { autoPaymentEnabled: st.autoPaymentEnabled, autoPaymentMaintenance: st.autoPaymentMaintenance });
            if (mt) { this.lastReason = 'maintenance'; return 'manual'; }
            if (!en) { this.lastReason = 'flag-off'; return 'manual'; }
            this.lastReason = '';
            this._cache = 'auto'; this._cacheTime = now;
            return 'auto';
        } catch (e) {
            this.lastReason = e.code || e.message || 'error';
            console.warn('[PAY_FLAG] Gagal ambil config appSettings, default ke manual:', this.lastReason);
            return 'manual';
        }
    }
};

// Session persistence: LOCAL (survive page refresh + app reopen)
_fbAuth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(()=>{});

// [FIX — AUDIT] Firestore offline persistence was NEVER enabled. This is the
// root cause of "premium hilang saat offline / harus hapus cache": every
// users/{uid}.get() call had ZERO local fallback when the network was down —
// Firestore doesn't cache anything on its own unless this is turned on, so an
// offline fetch just failed outright every time, no matter what custom cache
// logic existed elsewhere. Enabling this lets Firestore transparently serve
// the last-synced snapshot (including isPremium) from IndexedDB whenever the
// network is unavailable — the normal onAuthStateChanged → fetch code path
// then just works offline instead of needing to fail first.
// synchronizeTabs lets multiple open tabs share one persistence layer instead
// of the 2nd tab silently losing persistence (which used to look exactly like
// "sometimes it works, sometimes it doesn't").
try {
    _fbDb.enablePersistence({ synchronizeTabs: true }).then(() => {
        console.log('[FIRESTORE] OFFLINE_PERSISTENCE_ENABLED');
    }).catch(err => {
        // failed-precondition: multiple tabs without synchronizeTabs support (older SDK) — harmless, just no offline cache in extra tabs.
        // unimplemented: browser doesn't support it (old Safari / private mode) — falls back to our manual offline cache below.
        console.warn('[FIRESTORE] OFFLINE_PERSISTENCE_UNAVAILABLE —', err.code || err.message);
    });
} catch(e) { console.warn('[FIRESTORE] enablePersistence threw:', e.message); }

// [FIX] Ask the browser not to evict storage (IndexedDB holds the Firebase Auth
// session). Some mobile browsers aggressively clear site storage for PWAs that
// haven't been opened in a while, which can silently drop the session and force
// a re-login even though LOCAL persistence was requested. This is best-effort —
// browsers can still say no — but costs nothing to ask.
try {
    if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().then(granted => {
            console.log('[AUTH] STORAGE_PERSIST —', granted ? 'granted' : 'denied by browser');
        }).catch(() => {});
    }
} catch(e) {}
console.log('[AUTH] Firebase SDK initialized');

// ════════════════════════════════════════════════════════
// AUTH OBJECT — backed by Firebase Auth
// Internal structure preserved. Firebase drives state.
// ════════════════════════════════════════════════════════
const AUTH = {
    user: null,   // { name, email, avatar, joinedAt, uid }

    // Populate AUTH.user dari Firebase User object (TANPA isPremium — diisi oleh Firestore)
    _setFromFB(fbUser) {
        if (!fbUser) { this.user = null; return; }
        const cached = this._loadCache();

        // ── STALE-FALSE PREVENTION ──────────────────────────────────────────────
        // During mid-session token refresh, onAuthStateChanged fires again while
        // AUTH_STATE is already "authenticated". If we reset isPremium to false here,
        // there is a race window (300ms–2s) where isPremiumUser() returns false while
        // Firestore is in-flight. Carry over the confirmed value; Firestore will
        // authoritatively overwrite it once the fetch completes.
        // On first login, this.user is null → prevIsPremium = false (correct default).
        //
        // [FIX] SEMUA carry-over (in-memory maupun dari localStorage cache) HARUS
        // divalidasi milik uid yang SAMA dengan fbUser yang sedang login sekarang.
        // Tanpa ini, kalau Firebase Auth pindah dari User A langsung ke User B tanpa
        // lewat status "logged out" (mis. daftar akun baru sementara akun lain masih
        // login), atau kalau localStorage "mnn_user" masih nyimpen sisa sesi lama,
        // data User A (termasuk memberId!) bisa "bocor" ke User B — dan karena
        // getOrCreateMemberId() langsung return kalau AUTH.user.memberId sudah
        // terisi, Firestore User B nggak akan pernah ditulisi memberId sendiri.
        const memPrevMatches = this.user?.uid === fbUser.uid;
        const cacheMatches   = cached?.uid === fbUser.uid;

        const prevIsPremium = memPrevMatches && this.user?.isPremium === true;
        const prevMemberId  = memPrevMatches ? (this.user?.memberId || null) : null;
        const cachedMemberId = cacheMatches ? (cached?.memberId || null) : null;

        this.user = {
            uid:       fbUser.uid,
            email:     fbUser.email || '',
            name:      fbUser.displayName || (cacheMatches ? cached?.name : null) || fbUser.email?.split('@')[0] || 'Pengguna',
            avatar:    (fbUser.displayName || fbUser.email || 'P')[0].toUpperCase(),
            joinedAt:  fbUser.metadata?.creationTime || (cacheMatches ? cached?.joinedAt : null) || new Date().toISOString(),
            isPremium: prevIsPremium,  // carry over; Firestore fetch will authoritatively overwrite
            memberId:  prevMemberId || cachedMemberId || null,  // carry over; Firestore/getOrCreateMemberId will fill
        };
        if (cached && !cacheMatches) {
            console.warn('[AUTH_USER_STATE] Cache uid mismatch (cached:', cached.uid, '≠ current:', fbUser.uid, ') — DIABAIKAN, bukan dipakai.');
        }
        console.log('[AUTH_USER_STATE] _setFromFB — uid:', fbUser.uid,
                    '| prevIsPremium carried:', prevIsPremium,
                    '| AUTH_STATE:', AUTH_STATE);
        // JANGAN simpan cache di sini — tunggu sampai isPremium diisi Firestore
    },

    // Fast localStorage cache — hanya untuk nama/avatar, BUKAN isPremium
    _saveCache() {
        try {
            if (this.user) {
                // Simpan tanpa isPremium — selalu fresh dari Firestore
                const { isPremium, ...safeUser } = this.user;
                localStorage.setItem('mnn_user', JSON.stringify(safeUser));
            }
        } catch(e) {}
    },
    _loadCache() {
        try {
            const s = localStorage.getItem('mnn_user');
            if (!s) return null;
            const data = JSON.parse(s);
            // SECURITY: isPremium is NEVER read from localStorage.
            // It is always fetched fresh from Firestore via onAuthStateChanged.
            // This delete is a belt-and-suspenders guard against stale cache.
            delete data.isPremium;
            return data;
        } catch(e) { return null; }
    },
    _clearCache() {
        try { localStorage.removeItem('mnn_user'); } catch(e) {}
        // [FIX] mnn_member_id juga wajib dibersihkan saat logout — kalau tidak,
        // ID user LAMA bisa "bocor" ke user BARU yang login/daftar di browser
        // yang sama (device testing, warnet, device bersama, dll), dan user
        // baru itu nggak akan pernah dapat memberId sendiri di Firestore.
        try { localStorage.removeItem('mnn_member_id'); } catch(e) {}
    },

    // ── [FIX] Offline premium grace-period cache ─────────────────────────────
    // Deliberately SEPARATE from _saveCache()/_loadCache() above (which never
    // touch isPremium, for security). This one exists purely to survive a truly
    // offline cold start — without it, a paying user who opens the app with zero
    // connectivity gets stuck with isPremium=false forever (Firestore fetch can
    // never succeed offline, so it never gets corrected). It is:
    //   - written ONLY right after a successful, Firestore-CONFIRMED read
    //   - read ONLY as a last resort when a live fetch has failed after retries,
    //     or on a cold start where no fbUser has rehydrated yet
    //   - scoped to the specific uid, and expires after 14 days so a stale
    //     cache can't grant access indefinitely if a subscription lapses while
    //     the device stays offline long-term
    // Worst case if someone hand-edits this in devtools: temporary OFFLINE-only
    // access that self-corrects the moment the app is back online and Firestore
    // is reachable again (Firestore's value always wins when available).
    _savePremiumOfflineCache(uid, isPremiumVal) {
        try {
            localStorage.setItem('mnn_premium_offline_cache', JSON.stringify({
                uid, isPremium: !!isPremiumVal, confirmedAt: Date.now()
            }));
        } catch(e) {}
    },
    _loadPremiumOfflineCache(uid) {
        try {
            const s = localStorage.getItem('mnn_premium_offline_cache');
            if (!s) return null;
            const data = JSON.parse(s);
            if (data.uid !== uid) return null;
            const GRACE_MS = 14 * 24 * 60 * 60 * 1000; // 14 hari
            if (Date.now() - data.confirmedAt > GRACE_MS) return null;
            return data.isPremium;
        } catch(e) { return null; }
    },

    // Legacy shims (kept so existing call-sites don't break)
    load() {
        // No-op: replaced by onAuthStateChanged below
        const cached = this._loadCache();
        if (cached) { this.user = cached; } // fast paint until Firebase resolves
    },
    save() { this._saveCache(); },

    // Logout via Firebase (or clear guest)
    logout() {
        clearTimeout(window._profileAuthTimer); // FIX: clear profile-sheet loading timer if mid-auth
        // [PROGRESS_SYNC v2.7.4] simpan progress sebelum logout
        try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.pushNow(); } catch(e) {}
        if (window._guestMode) {
            window._guestMode = false;
            try { localStorage.removeItem('mnn_guest'); } catch(e) {}
            AUTH.user = null;
            AUTH._clearCache();
            _setAuthState("unauthenticated");
            updateProfileUI();
            closeProfileSheet();
            showAuthChoice();
        } else {
            // ONLY trigger signOut — onAuthStateChanged null-path handles ALL UI updates.
            // No setTimeout here: showAuthChoice() is now called inside the auth listener's
            // mid-session sign-out branch, eliminating the race condition.
            _fbAuth.signOut().catch(e => console.warn('[AUTH] signOut error:', e));
            console.log('[AUTH] SIGNOUT_TRIGGERED — awaiting onAuthStateChanged for UI update');

            // [FIX] Failsafe — di sebagian HP/koneksi, Firebase's onAuthStateChanged
            // kadang telat atau nggak nyala tepat waktu setelah signOut() (jaringan
            // mobile lebih nggak stabil dibanding PC/wifi). Sebelumnya UI transition
            // 100% bergantung ke listener itu doang, jadi kalau dia telat/gagal nyala,
            // user nekan "Keluar" terus KELIHATANNYA nggak kejadian apa-apa sama sekali.
            // Timer ini maksa UI pindah ke layar login kalau listener belum juga nyala
            // dalam 3 detik. Dibatalkan otomatis (lihat onAuthStateChanged paling atas)
            // begitu listener beneran nyala — jadi nggak dobel-eksekusi kalau cuma telat
            // dikit, bukan gagal total.
            _logoutInFlight = true;
            clearTimeout(_logoutFailsafeTimer);
            _logoutFailsafeTimer = setTimeout(() => {
                if (!_logoutInFlight) return; // listener sudah nyala duluan, batal
                console.warn('[AUTH] LOGOUT_FAILSAFE_TRIGGERED — onAuthStateChanged belum nyala setelah 0,7s, maksa transisi UI');
                _logoutInFlight = false;
                window._guestMode = false;
                AUTH._setFromFB(null);
                AUTH._clearCache();
                _setAuthState("unauthenticated");
                updateProfileUI();
                renderChapterListHome();
                renderKotobaPage();
                const _p = document.getElementById('page-profile');
                if (_p?.classList.contains('active')) {
                    renderProfilePanel(document.getElementById('profile-panel-inner'));
                }
                showAuthChoice();
            }, 700);
        }
    },

    isLoggedIn() { return !!this.user; }
};

// [FIX] Failsafe timer state buat AUTH.logout() — lihat penjelasan di dalam logout()
let _logoutFailsafeTimer = null;
let _logoutInFlight = false;

// ════════════════════════════════════════════════════════
// onAuthStateChanged — Splash Gate + single source of truth
// [FIX] Expose AUTH ke window supaya PROGRESS_SYNC._getUid() bisa akses
window.AUTH = AUTH;

// ════════════════════════════════════════════════════════
// ── AUTH STATE MACHINE ─────────────────────────────────
// "loading"         → Firebase onAuthStateChanged has NOT fired yet
// "authenticated"   → Firebase user confirmed + Firestore fetched
// "guest"           → explicit guest mode
// "unauthenticated" → Firebase confirmed no user
//
// _firebaseInitFired: true setelah onAuthStateChanged pertama kali fire.
//   Digunakan oleh acSetLoading timer agar tidak fire "Koneksi lambat"
//   sebelum Firebase punya kesempatan merespons sama sekali.
let AUTH_STATE = "loading";    // public state
let _authResolved = false;     // legacy compat — mirrors AUTH_STATE !== "loading"
let _firebaseInitFired = false; // true setelah onAuthStateChanged fire pertama kali

function _setAuthState(state) {
    AUTH_STATE = state;
    _authResolved = (state !== "loading");
    console.log("[AUTH_STATE] →", state);
}

function _hideSplash() {
    const s = document.getElementById('splash');
    if (!s) return;
    // Smooth splash exit
    s.style.transition = 'opacity .45s cubic-bezier(.4,0,1,1)';
    s.style.opacity = '0';
    setTimeout(() => {
        s.remove();
        // Animate app content in after splash leaves
        document.body.style.opacity = '0';
        document.body.style.transition = 'none';
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                document.body.style.transition = 'opacity .4s cubic-bezier(.2,0,.4,1)';
                document.body.style.opacity = '1';
            });
        });
    }, 420);
}

// ═══════════════════════════════════════════════════════════
//  Tripay return redirect handler (?premium=return&ref=...)
//  PENTING: tombol "Kembali ke Merchant" di halaman checkout Tripay
//  SELALU mengarah ke return_url yang sama — baik user beneran bayar,
//  batal, atau transaksinya expired. Jadi kedatangan ke sini BUKAN
//  berarti sukses — makanya param-nya "return", bukan "success".
//  Kita dengerin status dokumen transactions/{ref} secara langsung
//  (bukan cuma isPremium di users) supaya bisa bedain 3 kondisi:
//  masih pending, sukses (paid), atau gagal/batal/expired.
// ═══════════════════════════════════════════════════════════
// [FIX] Handler buat shortcut ikon PWA (?shortcut=flashcard). Dipanggil dari
// _enterApp() setelah app fully ready — aman manggil navigateTo() di sini.
function _handleShortcutRedirect() {
    const params = new URLSearchParams(window.location.search);
    const shortcut = params.get('shortcut');
    if (!shortcut) return;
    // Bersihkan query string biar rapi & tidak ke-trigger ulang kalau di-refresh
    window.history.replaceState({}, '', window.location.pathname);
    if (shortcut === 'flashcard') {
        navigateTo('kotoba');
    }
}

async function _handlePremiumReturnRedirect() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('premium') !== 'return') return;
    const merchantRef = params.get('ref') || null;

    // Bersihkan query string dari address bar biar rapi & tidak ke-trigger lagi kalau di-refresh
    window.history.replaceState({}, '', window.location.pathname);

    const uid = AUTH.user?.uid;
    if (!uid) return;

    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(4,7,15,.85);backdrop-filter:blur(4px);font-family:"DM Sans",sans-serif';
    overlay.innerHTML = `
      <div style="width:90%;max-width:340px;background:#070c1a;border:1.5px solid #e8384f;border-radius:20px;padding:28px 22px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;color:#f5f7fb">
        <span id="pm-return-spinner" style="width:32px;height:32px;border:3px solid #25355e;border-top-color:#e8384f;border-radius:50%;display:inline-block;animation:pmSpin .8s linear infinite"></span>
        <div id="pm-return-title" style="font-weight:700;font-size:15px">${T('pay.verifying','Memverifikasi pembayaran…')}</div>
        <div id="pm-return-body" style="font-size:12px;color:#aab3c9;line-height:1.6">${T('pay.verifyWait','Mohon tunggu sebentar, kami sedang mengecek status pembayaran kamu.')}</div>
        <div style="display:none;gap:8px" id="pm-return-actions">
          <button id="pm-return-retry" style="display:none;padding:10px 18px;border-radius:12px;border:1.5px solid #e8384f;background:transparent;color:#f5f7fb;font-weight:700;font-size:13px;cursor:pointer">${T('quiz.retry','Coba Lagi')}</button>
          <button id="pm-return-close" style="display:none;padding:10px 20px;border-radius:12px;border:none;background:linear-gradient(135deg,#e8384f,#c11f38);color:#fff;font-weight:700;font-size:13px;cursor:pointer">${T('pay.gotIt','Oke, Mengerti')}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    let _overlayGone = false;
    const _closeOverlay = () => { overlay.remove(); _overlayGone = true; };
    overlay.querySelector('#pm-return-close').onclick = _closeOverlay;
    overlay.querySelector('#pm-return-retry').onclick = () => { _closeOverlay(); showPremiumModal(); };

    // state: 'success' | 'pending' | 'failed'
    const setResult = (state) => {
        if (_overlayGone) return; // overlay sudah ditutup user — jangan sentuh DOM yang udah lepas
        overlay.querySelector('#pm-return-spinner').style.display = 'none';
        overlay.querySelector('#pm-return-actions').style.display = 'flex';
        const title = overlay.querySelector('#pm-return-title');
        const body  = overlay.querySelector('#pm-return-body');
        const retryBtn = overlay.querySelector('#pm-return-retry');
        const closeBtn = overlay.querySelector('#pm-return-close');
        closeBtn.style.display = 'inline-block';
        if (state === 'success') {
            retryBtn.style.display = 'none';
            title.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M12 3v4M12 17v4M5 12H3M21 12h-2M7.05 7.05 5.64 5.64M18.36 18.36l-1.41-1.41M7.05 16.95l-1.41 1.41M18.36 5.64l-1.41 1.41"/><circle cx="12" cy="12" r="3"/></svg> ' + T('pay.active','Premium Aktif!');
            title.style.color = '#4ade80';
            body.textContent = T('pay.successBody','Pembayaran berhasil dan akses Premium kamu sudah aktif. Selamat belajar!');
        } else if (state === 'failed') {
            retryBtn.style.display = 'inline-block';
            title.textContent = T('pay.cancelledTitle','Transaksi Dibatalkan');
            title.style.color = '#f5f7fb';
            body.innerHTML = T('pay.cancelledBody','Sepertinya kamu belum menyelesaikan pembayaran, atau transaksinya sudah kadaluarsa. Nggak masalah — kamu bisa coba lagi kapan aja.');
        } else {
            retryBtn.style.display = 'none';
            title.textContent = T('pay.pendingTitle','Belum Ada Konfirmasi');
            title.style.color = '#f5f7fb';
            body.innerHTML = T('pay.pendingBody','Kalau kamu sudah bayar, kami akan aktifkan Premium otomatis di halaman ini begitu konfirmasinya masuk — boleh tutup jendela ini dan lanjut belajar sambil nunggu.<br>Kalau belum sempat bayar, coba lagi aja lewat menu Upgrade Premium. Kalau sudah bayar tapi lebih dari 30 menit belum aktif, hubungi Admin via WhatsApp.');
        }
    };

    // Kalau overlay sudah ditutup user tapi webhook baru selesai belakangan,
    // tetap kasih tahu lewat toast kecil (bukan modal full-screen lagi).
    function _showPremiumActivatedToast() {
        if (!_overlayGone) return; // overlay masih ada, setResult('success') sudah cukup
        const toast = document.createElement('div');
        toast.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;background:#070c1a;border:1.5px solid #4ade80;border-radius:14px;padding:12px 18px;color:#f5f7fb;font-family:"DM Sans",sans-serif;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.4);display:flex;align-items:center;gap:8px';
        toast.innerHTML = T('premium.activeToast','Premium kamu sudah aktif!');
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 6000);
    }

    // Sudah premium duluan (webhook lebih cepat dari redirect) — langsung tampilkan sukses
    if (AUTH.user?.isPremium) { setResult('success'); return; }

    const activatePremium = () => {
        AUTH.user.isPremium = true;
        setResult('success');
        _showPremiumActivatedToast();
        // Re-render bagian yang gated biar konten kebuka tanpa perlu reload manual
        try {
            _syncUpgradeUI();
            renderChapterListHome();
            renderChapterPicker();
            renderKotobaPage();
        } catch (e) { console.warn('[_handlePremiumReturnRedirect] re-render gagal:', e.message); }
    };

    const FAILED_STATUSES = ['expired', 'failed', 'refund'];

    // ── Jalur utama: kita punya merchantRef, jadi dengerin dokumen transaksi
    // ITU SENDIRI — sinyal paling akurat, karena field `status`-nya cuma
    // berubah kalau webhook Tripay beneran mengonfirmasi paid/expired/failed. ──
    if (merchantRef) {
        let settled = false;
        const unsubTx = _fbDb.collection('transactions').doc(merchantRef).onSnapshot(snap => {
            if (settled || !snap.exists) return;
            const status = snap.data().status;
            if (status === 'paid') {
                settled = true; unsubTx(); clearTimeout(txTimeout); activatePremium();
            } else if (FAILED_STATUSES.includes(status)) {
                settled = true; unsubTx(); clearTimeout(txTimeout); setResult('failed');
            }
            // status === 'pending' → belum ada keputusan, terus dengerin
        }, e => console.warn('[_handlePremiumReturnRedirect] tx listener error:', e.message));
        const txTimeout = setTimeout(() => {
            if (!settled) { unsubTx(); setResult('pending'); }
        }, 5 * 60 * 1000);
        return;
    }

    // ── Jalur fallback (ref tidak ada, mis. link lama yang masih ke-cache) —
    // balik ke cara lama: tebak dari isPremium di dokumen users. ──
    for (let i = 0; i < 6; i++) {
        await new Promise(r => setTimeout(r, 2000));
        try {
            const snap = await _fbDb.collection('users').doc(uid).get();
            if (snap.exists && snap.data().isPremium === true) { activatePremium(); return; }
        } catch (e) {
            console.warn('[_handlePremiumReturnRedirect] polling error:', e.message);
        }
    }
    setResult('pending');
    const unsub = _fbDb.collection('users').doc(uid).onSnapshot(snap => {
        if (snap.exists && snap.data().isPremium === true) {
            unsub();
            clearTimeout(_bgTimeout);
            activatePremium();
        }
    }, e => console.warn('[_handlePremiumReturnRedirect] listener error:', e.message));
    const _bgTimeout = setTimeout(() => unsub(), 5 * 60 * 1000);
}

function _enterApp() {
    console.log('[AUTH] AUTH_READY — state:', AUTH_STATE, '| isPremium:', isPremiumUser());
    console.log('[AUTH] PREMIUM_STATE_FINAL — isPremiumUser():', isPremiumUser(),
                '| AUTH.user.isPremium:', AUTH.user?.isPremium);

    // Cek apakah user baru saja kembali dari halaman pembayaran Tripay
    _handlePremiumReturnRedirect();

    // [FIX] Shortcut ikon PWA (long-press icon app) — dulu "?shortcut=flashcard"
    // nggak pernah ditangani sama sekali, jadi tap shortcut itu cuma buka app
    // biasa tanpa efek apa-apa. Sekarang diarahkan ke halaman Kotoba (tempat
    // mode flashcard-nya ada) begitu app selesai siap — nggak langsung nembak
    // ke satu sesi flashcard spesifik karena state lesson/vocab belum tentu
    // siap di titik ini, jadi diarahkan ke halaman induknya biar aman.
    _handleShortcutRedirect();

    // Pastikan setiap user asli (bukan guest) langsung punya Member ID begitu
    // login/register — jangan tunggu sampai mereka buka modal Upgrade Premium.
    // Ini supaya Admin Center bisa langsung lihat Member ID user baru, bukan
    // cuma email doang.
    console.log('[MEMBER_ID] _enterApp() cek eager-generate — AUTH.user?', !!AUTH.user, '| isGuest?', AUTH.user?.isGuest, '| uid?', AUTH.user?.uid);
    if (AUTH.user && !AUTH.user.isGuest && AUTH.user.uid) {
        getOrCreateMemberId().catch(e => console.error('[MEMBER_ID] Eager generate gagal total:', e.message));
    } else {
        console.warn('[MEMBER_ID] Eager-generate DISKIP di _enterApp() — syarat tidak terpenuhi.');
    }

    // ── 1. Release all loading/timer state ──
    clearTimeout(window._acLoadingTimer);
    clearTimeout(window._profileAuthTimer); // FIX: also clear profile-sheet auth timer
    const acBtn = document.getElementById('ac-submit');
    if (acBtn) {
        acBtn.disabled = false;
        acBtn.style.opacity = '';
        // Restore button text — prevents stale "Memproses..." if auth overlay reopens
        acBtn.textContent = _acMode === 'register' ? T('auth.createAccount','Buat Akun') : T('auth.signInBtn','Masuk');
    }
    setAuthLoading(false);  // second auth form (profile sheet)
    console.log('[AUTH] UI_RENDER — loading state cleared');

    // ── 2. Clear any stale error UI (e.g. from previous failed attempt) ──
    const acErr = document.getElementById('ac-error');
    if (acErr) { acErr.style.display = 'none'; acErr.textContent = ''; }
    const authErr = document.getElementById('auth-error');
    if (authErr) { authErr.style.display = 'none'; authErr.textContent = ''; }
    console.log('[AUTH] ERROR_CLEARED_AFTER_SUCCESS');

    // ── 3. Hide auth UI, show app ──
    hideAuthChoice();
    _hideSplash();

    // ── 4. Personalize greeting ──
    updateProfileUI();
    _updateGuestBadge();   // FIX: sync guest badge every time auth state resolves
    const greetEl = document.getElementById('dashboard-greeting-sub');
    if (greetEl && AUTH.isLoggedIn()) {
        const h = new Date().getHours();
        const sapaan = h < 11 ? 'おはよう' : h < 18 ? 'こんにちは' : 'こんばんは';
        greetEl.textContent = sapaan + '、' + ((AUTH.user.isGuest && AUTH.user.name === 'Tamu') ? T('profile.guestName','Tamu') : AUTH.user.name) + '！ ' + T('dash.greetSuffix','Selamat belajar');
    }

    // ── 5. Re-render ALL premium-gated sections with live isPremiumUser() ──
    _syncUpgradeUI();   // sync upgrade CTA visibility in Settings
    renderChapterListHome();
    // [FIX freeze] renderChapterPicker() & renderKotobaPage() render pages that
    // usually aren't even visible yet right when landing on the dashboard (Materi
    // dropdown & Kosakata list). Running them synchronously here — right as splash
    // hides — blocked the main thread and made the dashboard visible-but-untouchable
    // for a noticeable moment. Deferred one tick so the browser paints + drains the
    // input queue first; content is ready well before the user could navigate there.
    setTimeout(() => {
        renderChapterPicker();
        // Kotoba and Grammar Challenge must re-evaluate gate at render time
        console.log('[AUTH] KOTOBA_RENDER — triggered from _enterApp');
        renderKotobaPage();
        console.log('[AUTH] GRAMMAR_RENDER — triggered from _enterApp');
    }, 0);

    // ── 6. Re-render profile page if it was open (covers mid-session re-login) ──
    const _profilePage = document.getElementById('page-profile');
    if (_profilePage?.classList.contains('active')) {
        renderProfilePanel(document.getElementById('profile-panel-inner'));
    }

    // ── Tamu yang tadi menekan upgrade: buka lagi panel Premium setelah login sukses (Premium aktif = tidak perlu) ──
    if (window._pmReopenAfterLogin) {
        window._pmReopenAfterLogin = false;
        if (AUTH.user && !AUTH.user.isGuest && !window._guestMode && !isPremiumUser()) {
            setTimeout(() => { try { showPremiumModal(); } catch (e) {} }, 450);
        }
    }

    console.log('[AUTH] SOURCE_OF_TRUTH_TRIGGERED — all UI updates routed through auth listener');
    console.log('[AUTH] UI_UPDATED_BY_AUTH_LISTENER — state:', AUTH_STATE, '| isPremium:', isPremiumUser());
}

// ════════════════════════════════════════════════════════
// [FIX] Firestore premium-fetch retry helper
// ────────────────────────────────────────────────────────
// Root cause of "premium hilang tiba-tiba" bug reports: a single transient
// network hiccup (mobile connection drop, momentary offline, slow 3G, tab
// backgrounded mid-request) during the users/{uid} fetch used to fall straight
// into the catch block and hard-set isPremium = false — permanently demoting
// a paying user until their next successful reload. Clearing cache "fixed" it
// only because it forced a fresh retry that happened to succeed.
// This wrapper retries the fetch a few times with backoff before giving up,
// which makes a coincidental blip at exactly page-load time far less likely
// to ever reach the failure path at all.
async function _fetchUserDocWithRetry(uid, maxAttempts = 2) {
    // [PREMIUM_RESILIENCE] source:'server' — jangan pernah menerima snapshot cache lokal sebagai "terkonfirmasi".
    // Dulu get() default bisa mengembalikan salinan lama dari IndexedDB (isPremium belum ada/false) saat koneksi lambat,
    // lalu nilai itu dianggap benar dan ikut menimpa cache offline. Hapus cache browser "memperbaikinya" karena
    // menghapus salinan lama itu. Sekarang hanya data dari server yang boleh mengubah status Premium.
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const snap = await Promise.race([
                _fbDb.collection('users').doc(uid).get({ source: 'server' }),
                new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 7000))
            ]);
            if (attempt > 1) console.log(`[AUTH] FIRESTORE_FETCH_RETRY_SUCCESS — attempt ${attempt}/${maxAttempts}`);
            return { ok: true, snap };
        } catch (err) {
            lastErr = err;
            console.warn(`[AUTH] FIRESTORE_FETCH_ATTEMPT_FAILED — ${attempt}/${maxAttempts}:`, err.message);
            if (attempt < maxAttempts) await new Promise(r => setTimeout(r, 700 * attempt));
        }
    }
    return { ok: false, error: lastErr };
}

// ── [PREMIUM_RESILIENCE] terapkan data users/{uid} yang SUDAH dikonfirmasi server + render ulang bagian yang ter-gate ──
function _applyPremiumFromDoc(uid, data) {
    if (!AUTH.user || AUTH.user.uid !== uid) return false;
    const wasPrem = AUTH.user.isPremium === true;
    const wasSim  = AUTH.user.jlptSimAccess === true;
    const nowPrem = data.isPremium === true;
    const nowSim  = data.jlptSimAccess === true;
    const wasFailed = AUTH._premiumFetchFailed === true || AUTH._usingOfflinePremiumCache === true;
    AUTH.user.isPremium = nowPrem;
    AUTH.user.jlptSimAccess = nowSim;
    if (data.role) AUTH.user.role = data.role;
    AUTH._premiumFetchFailed = false;
    AUTH._usingOfflinePremiumCache = false;
    AUTH._savePremiumOfflineCache(uid, nowPrem);
    if (wasPrem !== nowPrem || wasSim !== nowSim || wasFailed) {
        console.log('[AUTH] PREMIUM_UPDATED_FROM_SERVER — isPremium:', nowPrem);
        try { _syncUpgradeUI(); } catch(e) {}
        try { renderChapterListHome(); renderChapterPicker(); renderKotobaPage(); } catch(e) {}
        try { updateProfileUI(); } catch(e) {}
        try {
            const pp = document.getElementById('page-profile');
            if (pp?.classList.contains('active')) renderProfilePanel(document.getElementById('profile-panel-inner'));
        } catch(e) {}
        try { window.dispatchEvent(new CustomEvent('mnn:premium-changed', { detail: { isPremium: nowPrem } })); } catch(e) {}
        if (nowPrem && !wasPrem && typeof _showStatusToast === 'function') _showStatusToast(T('premium.nowActive', 'Premium aktif. Terima kasih!'), 4500);
    }
    return true;
}
async function _recheckPremiumNow(uid) {
    if (!_fbAuth.currentUser || _fbAuth.currentUser.uid !== uid) return true;
    try {
        const snap = await Promise.race([
            _fbDb.collection('users').doc(uid).get({ source: 'server' }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000))
        ]);
        if (snap.exists) _applyPremiumFromDoc(uid, snap.data());
        else { AUTH._premiumFetchFailed = false; }
        console.log('[AUTH] PREMIUM_RECHECK_OK — isPremium:', AUTH.user?.isPremium);
        return true;
    } catch (e) {
        console.warn('[AUTH] PREMIUM_RECHECK_FAILED:', e.message);
        return false;
    }
}
const _PREMIUM_RECHECK_DELAYS = [6000, 20000, 60000, 180000, 600000];
function _schedulePremiumRecheck(uid, i = 0) {
    clearTimeout(window._premiumRecheckTimer);
    if (i >= _PREMIUM_RECHECK_DELAYS.length) return;
    window._premiumRecheckTimer = setTimeout(async () => {
        if (!AUTH._premiumFetchFailed) return;
        const ok = await _recheckPremiumNow(uid);
        if (!ok) _schedulePremiumRecheck(uid, i + 1);
    }, _PREMIUM_RECHECK_DELAYS[i]);
}
// Saat koneksi kembali / app dibuka lagi: cek ulang segera kalau sebelumnya gagal
window.addEventListener('online', () => { if (AUTH._premiumFetchFailed && AUTH.user?.uid) _recheckPremiumNow(AUTH.user.uid); });
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && AUTH._premiumFetchFailed && AUTH.user?.uid) _recheckPremiumNow(AUTH.user.uid);
});
// Listener realtime: upgrade (atau pencabutan oleh admin) langsung terlihat tanpa reload. Hanya data dari SERVER yang diterapkan.
let _userDocUnsub = null, _userDocUnsubUid = null;
function _detachUserDocListener() {
    try { if (_userDocUnsub) _userDocUnsub(); } catch(e) {}
    _userDocUnsub = null; _userDocUnsubUid = null;
}
function _attachUserDocListener(uid) {
    if (_userDocUnsub && _userDocUnsubUid === uid) return;
    _detachUserDocListener();
    _userDocUnsubUid = uid;
    try {
        _userDocUnsub = _fbDb.collection('users').doc(uid).onSnapshot(snap => {
            if (snap.metadata && snap.metadata.fromCache) return;   // salinan lokal tidak boleh mengubah status
            if (!snap.exists) return;                               // dokumen "hilang" tidak boleh menurunkan Premium
            _applyPremiumFromDoc(uid, snap.data());
        }, err => console.warn('[AUTH] USER_DOC_LISTENER_ERROR —', err.code || err.message));
    } catch(e) { console.warn('[AUTH] USER_DOC_LISTENER_FAILED —', e.message); }
}
// Dipakai tombol "Segarkan Status Premium" di Setelan
async function MNN_refreshPremium() {
    const u = AUTH.user;
    if (!u || u.isGuest || !u.uid) return 'guest';
    try {
        const snap = await Promise.race([
            _fbDb.collection('users').doc(u.uid).get({ source: 'server' }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))
        ]);
        if (snap.exists) _applyPremiumFromDoc(u.uid, snap.data());
        return (AUTH.user && AUTH.user.isPremium === true) ? 'premium' : 'free';
    } catch (e) { window._premiumRefreshErr = (e && (e.code || e.message)) || 'unknown'; return 'error'; }
}
window.MNN_refreshPremium = MNN_refreshPremium;

_fbAuth.onAuthStateChanged(async fbUser => {
    // Mark Firebase as having fired at least once — acSetLoading timer guard uses this
    _firebaseInitFired = true;

    // [FIX] Listener beneran nyala (apapun hasilnya) — batalin failsafe logout() kalau
    // ada yang lagi jalan, supaya nggak dobel-eksekusi pas cuma telat dikit (bukan gagal).
    if (_logoutInFlight) {
        clearTimeout(_logoutFailsafeTimer);
        _logoutInFlight = false;
    }

    console.log('[AUTH] STATE_CHANGED — fbUser:', fbUser ? fbUser.uid : 'null',
                '| authResolved:', _authResolved, '| AUTH_STATE:', AUTH_STATE);

    console.log('[AUTH] AUTH_INIT_START — fbUser:', fbUser ? fbUser.uid : 'null',
                '| authResolved:', _authResolved);

    const guestFlag = (() => { try { return localStorage.getItem('mnn_guest') === '1'; } catch(e) { return false; } })();

    if (fbUser) {
        console.log('[AUTH] FIREBASE USER DETECTED — uid:', fbUser.uid);

        // Clear guest state — Firebase user takes precedence
        window._guestMode = false;
        try { localStorage.removeItem('mnn_guest'); } catch(e) {}

        AUTH._setFromFB(fbUser);  // populate AUTH.user without isPremium

        // ── FIRESTORE SYNC: fetch isPremium from users/{uid} ──────────────────
        console.log('[AUTH] FIRESTORE_FETCH — starting fetch for users/' + fbUser.uid);
        console.log('[AUTH] Fetching Firestore users/' + fbUser.uid + '...');
        const fetchResult = await _fetchUserDocWithRetry(fbUser.uid);

        if (fetchResult.ok) {
            const snap = fetchResult.snap;
            if (snap.exists) {
                const data = snap.data();
                console.log('[AUTH] FIRESTORE FETCH DONE — data:', JSON.stringify(data));
                console.log('[FIRESTORE_SOURCE_OF_TRUTH] Writing isPremium:', data.isPremium === true,
                            '| raw value:', data.isPremium, '| uid:', fbUser.uid);
                AUTH.user.isPremium = data.isPremium === true;
                // [FIX] Cache this Firestore-confirmed value for offline grace-period fallback.
                AUTH._savePremiumOfflineCache(fbUser.uid, AUTH.user.isPremium);
                // Load role (untuk Feature Flag AI Sensei)
                AUTH.user.role = data.role || 'user';
                console.log('[AUTH] ROLE_LOADED —', AUTH.user.role, '| uid:', fbUser.uid);
                // Load memberId if it exists in Firestore
                if (data.memberId) {
                    AUTH.user.memberId = data.memberId;
                    try { localStorage.setItem('mnn_member_id', JSON.stringify({ uid: fbUser.uid, memberId: data.memberId })); } catch(e) {}
                    console.log('[MEMBER_ID] Loaded from Firestore on auth:', data.memberId);
                }
                // [PROGRESS_SYNC v2.7.4] Restore progress dari Firestore cloud backup
                // Ini fix untuk progress hilang saat ganti domain / device baru
                try {
                    const restored = PROGRESS_SYNC.pull(data);
                    if (restored) console.log('[PROGRESS_SYNC] Progress restored from cloud backup');
                } catch(psErr) { console.warn('[PROGRESS_SYNC] pull error:', psErr.message); }

                // ── BACKFILL: email & createdAt (read by MNN Admin Center) ──────────
                // users/{uid} historically only ever got partial fields merged in, so
                // many docs are missing `email`/`createdAt` for the admin panel to read.
                // Fill in ONLY whichever of those two is missing — isPremium, memberId,
                // and role are never touched here. Fire-and-forget: never blocks app entry.
                (function backfillAdminFields() {
                    const need = {};
                    if (!data.email) need.email = fbUser.email || '';
                    if (!data.createdAt) {
                        const created = fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime) : new Date();
                        need.createdAt = firebase.firestore.Timestamp.fromDate(created);
                    }
                    if (Object.keys(need).length > 0) {
                        _fbDb.collection('users').doc(fbUser.uid).set(need, { merge: true })
                            .then(() => console.log('[AUTH] BACKFILL_OK —', Object.keys(need).join(', ')))
                            .catch(e => console.warn('[AUTH] BACKFILL_FAIL —', e.message));
                    }
                })();
            } else {
                // Doc genuinely doesn't exist (confirmed by a successful read, not a failed one)
                // — false here is correct, this is a real new/unregistered account.
                console.warn('[AUTH] FIRESTORE FETCH DONE — doc not found, isPremium = false');
                console.log('[FIRESTORE_SOURCE_OF_TRUTH] Doc not found — writing isPremium: false | uid:', fbUser.uid);
                AUTH.user.isPremium = false;
                AUTH._savePremiumOfflineCache(fbUser.uid, false);

                // ── BACKFILL: email, createdAt & memberId for users with no Firestore doc yet ──
                // [FIX 24 Jul] Sebelumnya memberId ditulis TERPISAH lewat panggilan
                // getOrCreateMemberId() eager di _enterApp(), yang balapan sama backfill
                // ini — dan race itu yang bikin write memberId kena "permission-denied"
                // (nyender ke evaluasi rule create vs update yang nggak konsisten kalau
                // dua write nembak dokumen yang sama nyaris bersamaan). Sekarang memberId
                // langsung DIGABUNG ke satu-satunya write pembuatan dokumen ini — jadi
                // dokumen user baru LANGSUNG lahir dengan email + createdAt + memberId
                // sekaligus, tidak ada write kedua yang perlu balapan sama sekali.
                const newMemberId = generateMemberId();
                AUTH.user.memberId = newMemberId;
                try { localStorage.setItem('mnn_member_id', JSON.stringify({ uid: fbUser.uid, memberId: newMemberId })); } catch(e) {}
                console.log('[MEMBER_ID] Digabung ke backfill dokumen baru:', newMemberId, '| uid:', fbUser.uid);

                (function backfillAdminFields() {
                    const created = fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime) : new Date();
                    _fbDb.collection('users').doc(fbUser.uid).set({
                        email: fbUser.email || '',
                        createdAt: firebase.firestore.Timestamp.fromDate(created),
                        memberId: newMemberId,
                    }, { merge: true })
                        .then(() => console.log('[AUTH] BACKFILL_OK —', 'email, createdAt, memberId (new doc)'))
                        .catch(e => console.error('[AUTH] BACKFILL_FAIL —', e.code || '', e.message));
                })();
            }
        } else {
            // [FIX] All retry attempts failed — this is a genuine network/connectivity
            // problem, NOT confirmation that the user isn't premium. Previously this
            // hard-set isPremium = false here, which is what caused premium status to
            // "disappear" for users on flaky connections even though Firestore had
            // isPremium:true the whole time. Now we keep whatever value AUTH.user.isPremium
            // already carries (prevIsPremium from _setFromFB — true only if this session
            // already confirmed it earlier) and schedule a background re-check instead of
            // silently demoting a paying user.
            console.error('[AUTH] FIRESTORE FETCH GAGAL after retries:', fetchResult.error?.message,
                          '— keeping previous isPremium:', AUTH.user.isPremium, '(NOT forcing false)');
            // [FIX — AUDIT] Cold-start case: if this is the FIRST resolution this
            // session (prevIsPremium had nothing to carry over, so AUTH.user.isPremium is
            // still false here), fall back to the last Firestore-confirmed value for this
            // uid instead of staying stuck on false. Previously this only ran when
            // `navigator.onLine === false`, but that flag is unreliable — many browsers
            // report `true` even with zero real connectivity (captive portals, weak wifi,
            // DNS failures), so the exact users this fallback exists for often never
            // triggered it. A live fetch failing after 3 retries is itself already strong
            // enough evidence of no connectivity — no need to gate it further.
            if (!_authResolved) {
                const offlineVal = AUTH._loadPremiumOfflineCache(fbUser.uid);
                if (offlineVal !== null) {
                    AUTH.user.isPremium = offlineVal;
                    AUTH._usingOfflinePremiumCache = true;
                    console.log('[AUTH] OFFLINE_PREMIUM_FALLBACK — using last confirmed value:', offlineVal);
                }
            }
            console.log('[FIRESTORE_SOURCE_OF_TRUTH] Fetch failed after retries — preserving prior value:',
                        AUTH.user.isPremium, '| uid:', fbUser.uid);
            AUTH._premiumFetchFailed = true;
            // Retry again shortly in the background (covers "just reconnected" cases)
            // without blocking app entry — user isn't stuck waiting on a spinner.
            clearTimeout(window._premiumRecheckTimer);
            window._premiumRecheckTimer = setTimeout(() => {
                if (_fbAuth.currentUser && _fbAuth.currentUser.uid === fbUser.uid) {
                    _fbDb.collection('users').doc(fbUser.uid).get().then(snap => {
                        if (snap.exists) {
                            const data = snap.data();
                            AUTH.user.isPremium = data.isPremium === true;
                            AUTH._premiumFetchFailed = false;
                            console.log('[AUTH] PREMIUM_RECHECK_OK — isPremium:', AUTH.user.isPremium);
                            // Re-render gated UI now that we have a confirmed value
                            try { renderChapterPicker(); renderChapterListHome(); } catch(e) {}
                        }
                    }).catch(e => console.warn('[AUTH] PREMIUM_RECHECK_FAILED:', e.message));
                }
            }, 8000);
        }

        console.log('[AUTH] FIRESTORE_USER_LOADED — isPremium:', AUTH.user.isPremium);
        console.log('[AUTH] USER_LOADED — uid:', AUTH.user.uid, '| name:', AUTH.user.name,
                    '| isPremium:', AUTH.user.isPremium, '| AUTH_STATE will →', _authResolved ? 'authenticated(mid)' : 'authenticated(first)');
        console.log('[AUTH] PREMIUM_STATE_FINAL — isPremiumUser():', isPremiumUser());

        // Save cache AFTER isPremium is set (isPremium itself excluded from cache)
        AUTH._saveCache();
        _attachUserDocListener(fbUser.uid);   // [PREMIUM_RESILIENCE] realtime, server-confirmed

        if (!_authResolved) {
            // ── First-time auth resolution: enter app ──
            _setAuthState("authenticated");
            console.log('[AUTH] AUTH_READY — entering app (first resolution)');
            _enterApp();  // handles all re-renders + error clear + loading release
            console.log('[AUTH] UI RENDER COMPLETE');
        } else {
            // ── Mid-session: re-login after logout or token refresh ──────────────
            // SINGLE RENDER PATH: _enterApp() is now the only place that updates UI.
            // No inline duplicates here — Firebase auth listener is the sole controller.
            _setAuthState("authenticated");
            console.log('[AUTH] SOURCE_OF_TRUTH_TRIGGERED — mid-session re-auth, routing to _enterApp');
            _enterApp();
            console.log('[AUTH] UI RENDER COMPLETE (mid-session via _enterApp)');
        }

    } else if (!_authResolved && AUTH._loadCache()) {
        // ── [FIX — AUDIT] Cold start, fbUser not resolved yet, but this device has
        // a previously logged-in session cached ─────────────────────────────────
        // Firebase's very first onAuthStateChanged callback can occasionally fire
        // with fbUser=null for a brief moment while it's still rehydrating the
        // cached session from IndexedDB. This is a LOCAL STORAGE READ timing
        // issue, not a connectivity issue — it happens online too, not just
        // offline. Previously this fallback only ran when `navigator.onLine ===
        // false`, so on a normal online cold start that transient null went
        // straight through to the final else-branch below and showed the login
        // screen immediately — that's the exact "halaman login kedip lalu
        // ke-refresh sekali" symptom: login screen flashes, then Firebase's real
        // rehydrated user arrives a beat later and the app swaps back in. Same
        // root cause was also silently forcing some users to log in again after
        // the app had been closed a while. Removing the onLine gate means EVERY
        // cold start with a cached session gets this brief grace window before
        // we conclude the user is genuinely logged out — fixing the flicker,
        // the "harus login ulang" complaints, and the offline case all at once.
        console.log('[AUTH] COLD_START — fbUser null but cached session exists, waiting briefly for rehydration...');
        setTimeout(() => {
            // If Firebase has since rehydrated the real session, it will have already
            // fired onAuthStateChanged again on its own with the real user (that's
            // just how the SDK works) — in which case AUTH_STATE is no longer
            // "unresolved" and this fallback should do nothing.
            if (AUTH_STATE !== "unauthenticated" && _authResolved) return;
            console.log('[AUTH] COLD_START — still no user after wait, entering offline mode with cached identity');
            const cached = AUTH._loadCache();
            if (!cached) { window._guestMode = false; _setAuthState("unauthenticated"); setTimeout(showAuthChoice, 80); return; }
            AUTH.user = {
                uid: cached.uid, name: cached.name || 'Pengguna', email: cached.email || '',
                avatar: cached.avatar || 'P', joinedAt: cached.joinedAt || new Date().toISOString(),
                isPremium: AUTH._loadPremiumOfflineCache(cached.uid) === true,
                memberId: cached.memberId || null, isOfflineSession: true,
            };
            AUTH._usingOfflinePremiumCache = true;
            window._guestMode = false;
            _setAuthState("authenticated");
            _enterApp();
        }, 400);

    } else if (guestFlag && !fbUser) {
        // ── Guest mode ─────────────────────────────────────────────────────
        console.log('[AUTH] GUEST MODE — localStorage flag detected');
        window._guestMode = true;
        if (!AUTH.user || AUTH.user.uid) {
            AUTH.user = { name: 'Tamu', email: '', avatar: 'T', isGuest: true, isPremium: false, joinedAt: new Date().toISOString() };
        }
        if (!_authResolved) {
            _setAuthState("guest");
            console.log('[AUTH] AUTH_READY — guest mode');
            _enterApp();
        } else {
            // FIX: Mid-session re-entry into guest mode (e.g., after offline reconnect
            // or back-button from a premium page). Must still update UI.
            _setAuthState("guest");
            console.log('[AUTH] SOURCE_OF_TRUTH_TRIGGERED — mid-session guest re-entry');
            _enterApp();
        }

    } else {
        // ── No user, not guest → show auth screen ──────────────────────────
        console.log('[AUTH] AUTH_READY. No user — ' + (_authResolved ? 'logged out' : 'initial load'));
        window._guestMode = false;
        AUTH._setFromFB(null);
        AUTH._clearCache();
        _detachUserDocListener();
        // [PREMIUM_RESILIENCE] Perangkat ini pernah mengonfirmasi Premium tapi sesi login hilang (mis. penyimpanan browser dibersihkan OS).
        // Beri tahu jelas, jangan diam-diam tampil seperti akun gratis.
        if (!_authResolved) {
            try {
                if (localStorage.getItem('mnn_premium_offline_cache') && !localStorage.getItem('mnn_explicit_logout')) {
                    setTimeout(() => { if (typeof _showStatusToast === 'function') _showStatusToast(T('premium.sessionEnded', 'Sesi login berakhir. Masuk lagi dengan akun yang sama untuk mengaktifkan Premium.'), 8000); }, 1200);
                }
            } catch(e) {}
        }
        if (!_authResolved) {
            _setAuthState("unauthenticated");
            // Release any in-flight loading state WITHOUT showing an error
            // (this is normal initial state, not a network failure)
            _acReleaseLoadingOnError(null);
            setAuthLoading(false);
            _hideSplash();
            setTimeout(showAuthChoice, 80);
        } else {
            // Mid-session sign-out — auth listener is the ONLY controller of post-logout UI.
            // showAuthChoice() is called HERE, not in AUTH.logout(). This eliminates the
            // race condition where logout()'s setTimeout raced with onAuthStateChanged.
            _setAuthState("unauthenticated");
            console.log('[AUTH] SOURCE_OF_TRUTH_TRIGGERED — mid-session sign-out');
            console.log('[AUTH] UI_UPDATED_BY_AUTH_LISTENER — post-signout cleanup');
            updateProfileUI();
            renderChapterListHome();
            renderKotobaPage();
            // [FIX] Re-render profile page kalau lagi kebuka — dulu ini nggak ada,
            // jadi kalau proses re-render lain di atas gagal/telat, halaman profil
            // masih nampilin tombol "Keluar" versi lama (masih logged-in) yang
            // bisa dipencet ulang → memicu bug yang sama berkali-kali (looping).
            const _profilePageEl = document.getElementById('page-profile');
            if (_profilePageEl?.classList.contains('active')) {
                renderProfilePanel(document.getElementById('profile-panel-inner'));
            }
            setTimeout(showAuthChoice, 80);
        }
    }
});

function updateProfileUI() {
    const btn    = document.getElementById('btn-profile');
    const icon   = document.getElementById('profile-avatar-icon');
    const dot    = document.getElementById('profile-online-dot');
    if (!btn) return;
    if (AUTH.isLoggedIn()) {
        btn.classList.add('is-logged-in');
        btn.style.background = window._guestMode ? '' : 'var(--accent-primary)';
        if (icon) {
            icon.textContent  = AUTH.user.avatar;
            icon.style.color  = window._guestMode ? '' : '#0f0f1e';
            icon.style.fontWeight = '800';
            icon.style.fontSize   = '14px';
        }
        if (dot) dot.style.display = window._guestMode ? 'none' : 'block';
    } else {
        btn.classList.remove('is-logged-in');
        btn.style.background = '';
        if (icon) {
            icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
            icon.style.color = ''; icon.style.fontWeight = ''; icon.style.fontSize = '';
        }
        if (dot) dot.style.display = 'none';
    }
    // FIX: always sync guest badge whenever profile UI is updated
    if (typeof _updateGuestBadge === 'function') _updateGuestBadge();
}

function openProfileSheet() {
    const panel = document.getElementById('profile-panel-inner');
    if (!panel) return;
    navigateTo('profile');
    renderProfilePanel(panel);
}

function closeProfileSheet() {
    navigateTo('dashboard');
}

function renderProfilePanel(panel) {
    if (AUTH.isLoggedIn()) {
        const u = AUTH.user;
        const learnedCount = STATE.learnedCards ? STATE.learnedCards.size : 0;
        const totalKataCount = totalVocab(); // same source as Dashboard's "Kosakata" stat — no async load-timing risk
        const pct = totalKataCount ? Math.round((learnedCount/totalKataCount)*100) : 0;
        const _loc = (window.MNN_I18N && MNN_I18N.locale) ? MNN_I18N.locale() : 'id-ID';
        const joined = u.joinedAt ? new Date(u.joinedAt).toLocaleDateString(_loc,{day:'numeric',month:'long',year:'numeric'}) : '—';
        const _dispName = (u.isGuest && u.name === 'Tamu') ? T('profile.guestName','Tamu') : u.name;
        const isPrem = isPremiumUser();
        const _isGuestU = !!u.isGuest;
        const _ach = (typeof GAMIFY !== 'undefined' && GAMIFY.getAchievementCounts) ? GAMIFY.getAchievementCounts() : null;
        const memberIdText = (u.memberId) ? `<div style="font-size:10px;color:var(--text-muted);text-align:left;font-family:monospace;letter-spacing:.04em">${escHTML(u.memberId)}</div>` : '';
        const premBadge = isPrem
            ? `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 12px;border-radius:99px;background:var(--mnn-red);border:1px solid var(--mnn-red-dark);box-shadow:0 2px 10px rgba(var(--mnn-red-rgb),.45);font-size:11px;font-weight:700;color:#fff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px;flex-shrink:0"><path d="M2 20h20"/><path d="m5 17-2-9 5 4 4-7 4 7 5-4-2 9"/></svg> ${T('profile.premiumMember','Member Premium')}</div>`
            : `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 12px;border-radius:99px;background:rgba(251,146,60,.12);border:1px solid rgba(251,146,60,.3);font-size:11px;font-weight:700;color:#fb923c"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px;flex-shrink:0"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg> ${T('profile.freeMode','Mode Gratis')}</div>`;
        // Use GAMIFY SVG avatar if available, fallback to text avatar
        const _gfyAvatarHtml = (typeof GAMIFY !== 'undefined' && GAMIFY.getAvatarSvg && GAMIFY.getSelectedAvatarId)
            ? `<div class="profile-avatar-big" style="font-size:0">${GAMIFY.getAvatarSvg(GAMIFY.getSelectedAvatarId())}</div>`
            : `<div class="profile-avatar-big">${escHTML(u.avatar)}</div>`;
        // Baris Premium sederhana: info lengkap & pembayaran ada di panel Premium (showPremiumModal)
        const upgradeCTA = `
            <button class="profile-action-item profile-premium-row" onclick="${isPrem ? 'showPremiumModal()' : `navigateTo('premium')`}">
              <span class="profile-action-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></span>
              <div style="flex:1;min-width:0">
                <div class="profile-action-label">${isPrem ? T('pm.activeTitle','Premium Aktif') : T('profile.upgradePremium','Upgrade Premium')}</div>
                <div class="profile-action-sub">${isPrem ? T('profile.premiumInfoActive','Lihat info Premium') : T('profile.premiumInfo','Lihat keuntungan & upgrade')}</div>
              </div>
              ${isPrem ? '<span class="profile-action-chevron">›</span>' : `<span class="profile-premium-cta">${T('profile.upgradeBtn','Upgrade →')}</span>`}
            </button>`;
        panel.innerHTML = `
          <div class="profile-hero">
            <div class="profile-premium-badge-float">${premBadge}</div>
            ${_gfyAvatarHtml}
            <div class="profile-hero-text">
              <div class="profile-name">${escHTML(_dispName)}</div>
              <div class="profile-email">${escHTML(u.email)}</div>
              ${memberIdText}
            </div>
          </div>
          <div class="profile-stats-row">
            <div class="profile-stat-box">
              <div class="profile-stat-icon-badge" style="background:var(--mnn-red);color:#fff">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
              </div>
              <div class="profile-stat-val">${learnedCount}</div>
              <div class="profile-stat-lbl">${T('profile.learned','Dipelajari')}</div>
            </div>
            <div class="profile-stat-box">
              <div class="profile-stat-icon-badge" style="background:#10b981;color:#fff">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
              </div>
              <div class="profile-stat-val">${pct}%</div>
              <div class="profile-stat-lbl">${T('profile.progress','Progress')}</div>
            </div>
            <div class="profile-stat-box">
              <div class="profile-stat-icon-badge" style="background:var(--mnn-navy-fg);color:#fff">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
              </div>
              <div class="profile-stat-val">${totalKataCount.toLocaleString(_loc)}</div>
              <div class="profile-stat-lbl">${T('profile.totalWords','Total Kata')}</div>
            </div>
          </div>
          <!-- Gamification Stats -->
          <div id="gfy-profile-inject" style="width:100%"></div>
          <div class="profile-action-card">
            <div class="profile-action-list">
              ${upgradeCTA}
              ${_isGuestU ? `<button class="profile-action-item" onclick="closeProfileSheet();showAuthChoice(true);">
                <span class="profile-action-icon" style="background:var(--accent-primary);color:#fff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
                <div><div class="profile-action-label">${T('profile.signInCta','Masuk / Daftar')}</div><div class="profile-action-sub">${T('profile.signInCtaSub','Simpan progress belajarmu')}</div></div>
                <span class="profile-action-chevron">›</span>
              </button>` : `<button class="profile-action-item" onclick="renderProfileEdit(document.getElementById('profile-panel-inner'))">
                <span class="profile-action-icon" style="background:var(--accent-primary);color:#fff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></span>
                <div><div class="profile-action-label">${T('profile.editProfile','Edit Profil')}</div><div class="profile-action-sub">${T('profile.editProfileSub','Ubah nama & email')}</div></div>
                <span class="profile-action-chevron">›</span>
              </button>`}
              <button class="profile-action-item" onclick="closeProfileSheet();navigateTo('kotoba')">
                <span class="profile-action-icon" style="background:#10b981;color:#fff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></span>
                <div><div class="profile-action-label">${T('profile.vocabEncyclopedia','Ensiklopedia Kosakata')}</div><div class="profile-action-sub">${T('profile.vocabEncyclopediaSub','Semua kata dari Buku I, II & III')}</div></div>
                <span class="profile-action-chevron">›</span>
              </button>
              <button class="profile-action-item" onclick="closeProfileSheet();navigateTo('achievements')">
                <span class="profile-action-icon" style="background:var(--mnn-red);color:#fff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></span>
                <div><div class="profile-action-label">${T('profile.achievements','Achievement')}</div><div class="profile-action-sub">${_ach ? TF('profile.achievementsSub','{n} dari {t} di-unlock',{n:_ach.got,t:_ach.total}) : ''}</div></div>
                <span class="profile-action-chevron">›</span>
              </button>
              <button class="profile-action-item" onclick="closeProfileSheet();navigateTo('settings')">
                <span class="profile-action-icon" style="background:#f59e0b;color:#fff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></span>
                <div><div class="profile-action-label">${T('profile.settings','Pengaturan')}</div><div class="profile-action-sub">${T('profile.settingsSub','Atur preferensi aplikasi')}</div></div>
                <span class="profile-action-chevron">›</span>
              </button>
              ${_isGuestU ? '' : `<button class="profile-action-item danger" onclick="if(confirm(T('profile.logoutConfirm','Yakin keluar?'))){AUTH.logout();}">
                <span class="profile-action-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></span>
                <div><div class="profile-action-label">${T('profile.logout','Keluar')}</div><div class="profile-action-sub">${T('profile.logoutSub','Logout dari akun ini')}</div></div>
                <span class="profile-action-chevron">›</span>
              </button>`}
            </div>
          </div>
          ${(_isGuestU || joined === '—') ? '' : `<p style="font-size:10px;color:var(--text-muted);text-align:center;margin-top:6px;margin-bottom:4px">${T('profile.joinedSince','Bergabung sejak')} ${joined}</p>`}`;
        // Inject gamification stats section
        const _gfyInj = panel.querySelector('#gfy-profile-inject');
        if (_gfyInj && typeof GAMIFY !== 'undefined') _gfyInj.innerHTML = GAMIFY.getProfileSection();
    } else {
        panel.innerHTML = `
          <div class="profile-avatar-big"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
          <div class="profile-name" id="auth-form-title">Masuk</div>
          <div class="profile-email" id="auth-form-sub" style="margin-top:-8px">Masuk untuk menyimpan progress belajarmu</div>

          <div class="profile-login-form" id="profile-login-form">
            <!-- Register-only field -->
            <div id="field-name-wrap" style="display:none">
              <input class="profile-input" id="login-name" placeholder="${T('profile.fullNameLong','Nama lengkap kamu')}" autocomplete="name" />
            </div>
            <input class="profile-input" id="login-email" placeholder="Email" type="email" autocomplete="email" inputmode="email" />
            <div style="position:relative">
              <input class="profile-input" id="login-password" placeholder="Password" type="password" autocomplete="current-password" style="padding-right:44px" />
              <button onclick="togglePwdVisibility('login-password',this)"
                style="position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:16px;color:var(--text-muted)">👁</button>
            </div>
            <!-- Confirm password — register only -->
            <div id="field-confirm-wrap" style="display:none">
              <div style="position:relative">
                <input class="profile-input" id="login-confirm" placeholder="${T('gate.confirmPassword','Konfirmasi password')}" type="password" autocomplete="new-password" style="padding-right:44px" />
                <button onclick="togglePwdVisibility('login-confirm',this)"
                  style="position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:16px;color:var(--text-muted)">👁</button>
              </div>
            </div>

            <!-- Error display -->
            <div id="auth-error" style="display:none;padding:10px 14px;border-radius:16px;background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.3);font-size:12px;color:var(--accent-danger);font-weight:600;text-align:center"></div>

            <!-- Submit button -->
            <button class="btn-primary-full" id="auth-submit-btn" onclick="doAuthSubmit()" style="margin-top:4px">
              Masuk
            </button>

            <!-- Toggle register/login -->
            <div style="text-align:center">
              <span style="font-size:12px;color:var(--text-muted)">${T('auth.noAccountSp','Belum punya akun? ')}</span>
              <button id="auth-toggle-btn" onclick="toggleAuthMode()"
                style="background:none;border:none;color:var(--accent-primary);font-size:12px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif">
                Daftar sekarang
              </button>
            </div>
          </div>`;
        // Default mode = login
        window._authMode = window._authMode || 'login';
        applyAuthMode(window._authMode);
        setTimeout(() => document.getElementById('login-email')?.focus(), 100);
    }
}

function renderProfileEdit(panel) {
    const u = AUTH.user;
    panel.innerHTML = `
      <div style="font-size:18px;font-weight:700;color:var(--text-primary);text-align:center;display:flex;align-items:center;justify-content:center;gap:6px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg> ${T('profile.editProfile','Edit Profil')}</div>
      <div class="profile-login-form">
        <input class="profile-input" id="edit-name" value="${escHTML(u.name)}" placeholder="${T('profile.displayName','Nama tampilan')}" autocomplete="name" />
        <div style="padding:10px 14px;border-radius:16px;background:var(--bg-elevated);border:1px solid var(--border)">
          <div style="font-size:10px;font-weight:700;color:var(--text-muted);letter-spacing:.06em;text-transform:uppercase;margin-bottom:3px">${T('profile.emailLocked','Email (tidak bisa diubah)')}</div>
          <div style="font-size:13px;color:var(--text-secondary)">${escHTML(u.email || '—')}</div>
        </div>
        <button class="btn-primary-full" onclick="doEditSave()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> ${T('profile.saveName','Simpan Nama')}</button>
        <button class="btn-ghost" style="width:100%;justify-content:center" onclick="renderProfilePanel(document.getElementById('profile-panel-inner'))">${T('profile.back','← Kembali')}</button>
      </div>`;
}

// ════════════════════════════════════════════════════════
// FIREBASE AUTH UI HELPERS
// ════════════════════════════════════════════════════════

function togglePwdVisibility(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.type = inp.type === 'password' ? 'text' : 'password';
    btn.innerHTML = inp.type === 'password' ? icon('eye',16) : icon('eyeOff',16);
}

function applyAuthMode(mode) {
    window._authMode = mode;
    const nameWrap    = document.getElementById('field-name-wrap');
    const confirmWrap = document.getElementById('field-confirm-wrap');
    const title       = document.getElementById('auth-form-title');
    const sub         = document.getElementById('auth-form-sub');
    const submitBtn   = document.getElementById('auth-submit-btn');
    const toggleBtn   = document.getElementById('auth-toggle-btn');
    const pwdInput    = document.getElementById('login-password');
    const errEl       = document.getElementById('auth-error');
    if (errEl) errEl.style.display = 'none';

    if (mode === 'register') {
        if (nameWrap)    nameWrap.style.display    = '';
        if (confirmWrap) confirmWrap.style.display = '';
        if (title)       title.textContent = T('auth.titleRegister','Daftar Akun');
        if (sub)         sub.textContent = T('auth.subRegister','Buat akun untuk menyimpan progress belajarmu');
        if (submitBtn)   submitBtn.textContent = T('auth.submitRegister','Buat Akun');
        if (toggleBtn)   toggleBtn.textContent = T('auth.toggleToLogin','Masuk ke akun yang sudah ada');
        if (pwdInput)    pwdInput.setAttribute('autocomplete','new-password');
    } else {
        if (nameWrap)    nameWrap.style.display    = 'none';
        if (confirmWrap) confirmWrap.style.display = 'none';
        if (title)       title.textContent = T('auth.titleLogin','Masuk');
        if (sub)         sub.textContent = T('auth.subLogin','Masuk untuk menyimpan progress belajarmu');
        if (submitBtn)   submitBtn.textContent = T('auth.submitLogin','Masuk');
        if (toggleBtn)   toggleBtn.textContent = T('auth.toggleToRegister','Daftar sekarang');
        if (pwdInput)    pwdInput.setAttribute('autocomplete','current-password');
    }
}

function toggleAuthMode() {
    const next = window._authMode === 'login' ? 'register' : 'login';
    applyAuthMode(next);
}

function showAuthError(msg) {
    const el = document.getElementById('auth-error');
    if (!el) return;
    el.textContent = msg;
    el.style.display = '';
}

function setAuthLoading(loading) {
    const btn = document.getElementById('auth-submit-btn');
    if (!btn) return;
    btn.disabled = loading;
    if (loading) {
        btn.classList.add('btn-spin'); btn.textContent = T('auth.processing','Memproses...');
        btn.style.opacity = '0.7';
        // FIX: safety timeout — release button if Firebase hangs (APK WebView)
        clearTimeout(window._profileAuthTimer);
        window._profileAuthTimer = setTimeout(() => {
            if (!btn.disabled) return; // already released
            btn.disabled = false;
            btn.style.opacity = '';
            applyAuthMode(window._authMode);
            const errEl = document.getElementById('auth-error');
            if (errEl) {
                errEl.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg> ' + T('auth.slow','Koneksi lambat atau tidak ada internet. Coba lagi.');
                errEl.style.display = '';
            }
            console.warn('[AUTH] PROFILE_AUTH_TIMEOUT — 20s elapsed, releasing profile sheet button');
        }, 20000);
    } else {
        clearTimeout(window._profileAuthTimer);
        btn.style.opacity = '';
        applyAuthMode(window._authMode); // restore text
    }
}

function mapFirebaseError(code) {
    const map = {
        'auth/invalid-email':                    T('auth.err.invalidEmail','Format email tidak valid.'),
        'auth/user-not-found':                   T('auth.err.userNotFound','Akun tidak ditemukan. Coba daftar dulu.'),
        'auth/wrong-password':                   T('auth.err.wrongPassword','Password salah. Coba lagi.'),
        'auth/email-already-in-use':             T('auth.err.emailInUse','Email sudah digunakan. Coba masuk.'),
        'auth/weak-password':                    T('auth.pwdMin','Password minimal 6 karakter.'),
        'auth/too-many-requests':                T('auth.err.tooMany','Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'),
        'auth/network-request-failed':           T('auth.err.network','Tidak ada koneksi internet. Periksa jaringanmu.'),
        'auth/invalid-credential':               T('auth.err.invalidCred','Email atau password salah.'),
        'auth/user-disabled':                    T('auth.err.disabled','Akun ini dinonaktifkan. Hubungi admin.'),
        'auth/operation-not-allowed':            T('auth.err.notAllowed','Login dinonaktifkan sementara. Coba lagi nanti.'),
        'auth/requires-recent-login':            T('auth.err.recentLogin','Sesi kadaluarsa. Silakan masuk ulang.'),
        'auth/popup-closed-by-user':             T('auth.err.popupClosed','Login dibatalkan. Coba lagi.'),
        'auth/account-exists-with-different-credential': T('auth.err.differentCred','Email sudah digunakan dengan metode login lain.'),
        'auth/missing-email':                    T('auth.enterEmail','Masukkan email kamu.'),
        'auth/internal-error':                   T('auth.err.internal','Kesalahan server. Coba lagi dalam beberapa saat.'),
    };
    return map[code] || T('auth.err.generic','Terjadi kesalahan. Coba lagi.');
}

async function doAuthSubmit() {
    const email    = document.getElementById('login-email')?.value?.trim();
    const password = document.getElementById('login-password')?.value;
    const errEl    = document.getElementById('auth-error');
    if (errEl) errEl.style.display = 'none';

    if (!email)    { showAuthError(T('auth.enterEmail','Masukkan email kamu.')); return; }
    if (!password) { showAuthError(T('auth.enterPassword','Masukkan password kamu.')); return; }

    if (window._authMode === 'register') {
        const name    = document.getElementById('login-name')?.value?.trim();
        const confirm = document.getElementById('login-confirm')?.value;
        if (!name)            { showAuthError(T('auth.enterName','Masukkan nama kamu.')); return; }
        if (!confirm)         { showAuthError(T('auth.confirmPwd','Konfirmasi password kamu.')); return; }
        if (password !== confirm) { showAuthError(T('auth.pwdMismatchLong','Password dan konfirmasi tidak cocok.')); return; }
        if (password.length < 6)  { showAuthError(T('auth.pwdMin','Password minimal 6 karakter.')); return; }

        setAuthLoading(true);
        try {
            console.log('[AUTH] SIGNIN_REQUEST — mode: register (profile sheet) | email:', email);
            const cred = await _fbAuth.createUserWithEmailAndPassword(email, password);
            // Set displayName
            await cred.user.updateProfile({ displayName: name });
            // onAuthStateChanged fires → _enterApp() → ALL UI updates from auth listener only.
            // Do NOT touch UI here — loading release and sheet re-render happen in _enterApp().
            console.log('[AUTH] REGISTER_REQUEST_SENT — awaiting onAuthStateChanged for UI update');
        } catch(e) {
            setAuthLoading(false);
            showAuthError(mapFirebaseError(e.code));
        }

    } else {
        // LOGIN
        setAuthLoading(true);
        try {
            console.log('[AUTH] SIGNIN_REQUEST — mode: login (profile sheet) | email:', email);
            await _fbAuth.signInWithEmailAndPassword(email, password);
            // onAuthStateChanged fires → _enterApp() → ALL UI updates from auth listener only.
            // Do NOT touch UI here — loading release and sheet re-render happen in _enterApp().
            console.log('[AUTH] LOGIN_REQUEST_SENT — awaiting onAuthStateChanged for UI update');
        } catch(e) {
            setAuthLoading(false);
            showAuthError(mapFirebaseError(e.code));
        }
    }
}

// Legacy shim — kept so old call-sites (if any) don't break
function doLogin() { doAuthSubmit(); }

function doEditSave() {
    const name  = document.getElementById('edit-name')?.value?.trim();
    if (!name) return;
    // Update Firebase displayName (async, fire-and-forget)
    const fbUser = _fbAuth.currentUser;
    if (fbUser) {
        fbUser.updateProfile({ displayName: name }).then(() => {
            AUTH._setFromFB(_fbAuth.currentUser);
            AUTH._saveCache();
            updateProfileUI();
            renderProfilePanel(document.getElementById('profile-panel-inner'));
        }).catch(e => console.warn('[AUTH] updateProfile error:', e));
    } else {
        // Fallback for local-only (shouldn't normally happen)
        if (AUTH.user) {
            AUTH.user.name   = name;
            AUTH.user.avatar = name[0].toUpperCase();
            AUTH._saveCache();
        }
        updateProfileUI();
        renderProfilePanel(document.getElementById('profile-panel-inner'));
    }
}

function getAllVocabCount() {
    let n = 0;
    // [FIX] book3 berisi hasil merge master_kotoba.json (v2.7.5) — harus ikut
    // dihitung, sebelumnya cuma book1+book2 sehingga total kosakata yang
    // ditampilkan (mis. di card Upgrade Premium) salah/understated (767,
    // padahal seharusnya 2.318).
    ['book1','book2','book3'].forEach(b => { if (DB[b]) DB[b].forEach(l => { n += (l.vocab||[]).length; }); });
    return n;
}

// ════════════════════════════════════════════════════════
// KOTOBA PAGE — Ensiklopedia Kosakata Lengkap
// v2.0: master_kotoba.json integration (1949 kata)
// ════════════════════════════════════════════════════════

// ── Global master data store ──────────────────────────
window.MASTER_KOTOBA      = [];   // loaded async from master_kotoba.json
window.MASTER_KOTOBA_READY = false;

// ── Kotoba flashcard state ────────────────────────────
const KOTOBA_STATE = {
    cat: 'all', book: 'all', lesson: 'all',   // [ADD] lesson: 'all' | '1'..'50'
    mastery: 'all',    // [ADD] 'all' | 'learned' | 'unlearned'
    flashMode: null,   // null | 'belajar' | 'review' | 'favorite'
    flashIdx: 0, flashPool: [], flashFlipped: false,
    page: 0, pageSize: 50,          // pagination
};

// ─── Favorites (localStorage) ────────────────────────
function kotobaFavKey(v) { return 'kfav_' + (v.id || v._id || (v.jp||v.kanji||v.kana) + v.arti); }

function isKotobaFav(v) {
    try { return !!localStorage.getItem(kotobaFavKey(v)); } catch(e) { return false; }
}
function toggleKotobaFav(v) {
    try {
        const k = kotobaFavKey(v);
        if (localStorage.getItem(k)) localStorage.removeItem(k);
        else localStorage.setItem(k, '1');
        // [CLOUD_SAVE v3.0] sync favorites ke Firestore
        try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
    } catch(e) {}
}
function getAllFavIds() {
    const ids = [];
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('kfav_')) ids.push(k.slice(5));
        }
    } catch(e) {}
    return new Set(ids);
}

// ── Load master_kotoba.json async ─────────────────────
async function loadMasterKotoba() {
    // [v2.7.5] Disabled — data sudah di-merge ke data.js book3
    window.MASTER_KOTOBA_READY = true;
    window.MASTER_KOTOBA = [];
    return;
    if (window.MASTER_KOTOBA_READY) return;
    try {
        const resp = await fetch('./master_kotoba.json');
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const raw = await resp.json();

        // Dedup: build sets from existing DB vocab
        const existingIds  = new Set();
        const existingKeys = new Set();
        ['book1','book2'].forEach(bk => {
            if (!DB[bk]) return;
            DB[bk].forEach(lesson => {
                (lesson.vocab || []).forEach(v => {
                    if (v.id) existingIds.add(v.id);
                    existingKeys.add((v.kana||v.kanji||'') + '§' + (v.jp||v.kanji||v.kana||''));
                });
            });
        });

        window.MASTER_KOTOBA = raw.filter(item => {
            if (existingIds.has(item.id))  return false;
            const key = (item.kana||'') + '§' + (item.jp||'');
            if (existingKeys.has(key))     return false;
            return true;
        }).map(item => ({
            ...item,
            // Normalize: jp = kanji form, kana = reading, no romaji
            kanji : item.jp || '',
            kana  : item.kana || '',
            romaji: '',
            arti  : item.arti || '',
            _id   : item.id,
            _src  : 'master',
        }));

        window.MASTER_KOTOBA_READY = true;

        // Refresh kotoba page if it's currently open
        const kotobaSec = document.getElementById('page-kotoba');
        if (kotobaSec && kotobaSec.classList.contains('active')) {
            renderKotobaPage();
        }
        // Update subtitle count
        const sub = document.getElementById('kotoba-subtitle-text');
        const _totalKosakata = window.MASTER_KOTOBA.length + getAllVocabCount();
        if (sub) {
            sub.textContent = TF('kotoba.availableCount','{n} kosakata tersedia',{n:_totalKosakata.toLocaleString()});
        }
        // [FIXED by request] Angka kosakata di modal Premium sengaja TIDAK lagi
        // disinkronkan dari sini — dibiarkan statis "2.318" di HTML.
    } catch(err) {
        console.warn('[KOTOBA] Gagal load master_kotoba.json:', err);
        window.MASTER_KOTOBA_READY = true; // don't block UI
    }
}

// ── Categorization for master_kotoba items ────────────
function detectKotobaDetailCat(v) {
    const kana = v.kana || '';
    const jp   = v.jp || v.kanji || '';
    const arti = (v.arti || '').toLowerCase();

    // kata_kerja_3: suru/kuru verbs
    if (kana.endsWith('します') || kana.endsWith('する') ||
        kana === 'きます' || kana === 'くる') return 'kata_kerja_3';

    // kata_kerja (ます ending)
    if (kana.endsWith('ます')) {
        const stem = kana.slice(0, -2);
        // kata_kerja_3 compound: ends with します
        if (kana.endsWith('します')) return 'kata_kerja_3';
        // kata_kerja_2: ichidan - stem ends in i/e row vowel kana
        const g2 = ['き','ぎ','し','じ','ち','に','び','み','り','い','え','け','せ','て','ね','め','れ','べ','で'];
        const g1exc = ['かえります','はいります','はしります','きります','はります','おります'];
        if (g2.includes(stem.slice(-1)) && !g1exc.includes(kana)) return 'kata_kerja_2';
        return 'kata_kerja_1';
    }

    // kata_sifat_i: ends in い, not ない
    if ((jp.endsWith('い') || kana.endsWith('い')) &&
        !kana.endsWith('ない') && !kana.endsWith('たい')) {
        const na_na = ['きれい','ぎらい'];
        if (!na_na.some(n => kana.includes(n))) return 'kata_sifat_i';
    }

    // kata_sifat_na: known na-adj readings or markers
    const naList = ['きれい','べんり','しずか','にぎやか','ゆうめい','すき','きらい',
                    'じょうず','へた','たいせつ','しんせつ','げんき','たいへん','ひま',
                    'だいじょうぶ','かんたん','ていねい','りっぱ','まじめ','ざんねん',
                    'ふくざつ','らく','とくい','にがて','あんぜん','じゆう','とても'];
    if (naList.some(n => kana === n || kana.startsWith(n))) return 'kata_sifat_na';
    if (arti.includes('(な)') || arti.includes('na-adj') || arti.includes('(na)')) return 'kata_sifat_na';

    return 'kata_benda';
}

// Map detail cat → existing UI cat (verb/adj/noun/other)
function detailCatToUICat(dc) {
    if (dc.startsWith('kata_kerja')) return 'verb';
    if (dc.startsWith('kata_sifat')) return 'adj';
    if (dc === 'kata_benda')        return 'noun';
    return 'other';
}

// ── detectCat — backward compat for DB vocab ─────────
function detectCat(v) {
    if (v._src === 'master') return detailCatToUICat(detectKotobaDetailCat(v));
    if (v.cat)  return v.cat;
    const a = (v.arti || '').toLowerCase();
    const r = (v.romaji || '').toLowerCase();
    if (v.kana && (v.kana.endsWith('ます') || v.kana.endsWith('する'))) return 'verb';
    if (a.includes('ます→') || r.endsWith('masu') || r.endsWith('shimasu')) return 'verb';
    if (a.includes('(い-adj)') || a.includes('い-adj') || a.includes('(na)') || a.includes('-adj')) return 'adj';
    if (a.match(/\b(sifat|adj)\b/i)) return 'adj';
    return 'noun';
}

function catColor(cat) {
    return cat === 'verb' ? 'var(--accent-verb)' :
           cat === 'adj'  ? 'var(--accent-adj)'  :
           cat === 'noun' ? 'var(--accent-noun)'  : 'var(--text-muted)';
}
function catLabel(cat) {
    return cat === 'verb' ? '動' : cat === 'adj' ? '形' : cat === 'noun' ? '名' : '他';
}

// ── getKotobaAllVocab — merged DB + master (for kotoba page) ──
let _kotobaAllVocabCache = null;
function getKotobaAllVocab() {
    // [FIX freeze] Ini sebelumnya bikin ARRAY BARU (~2000+ objek, masing-masing
    // di-spread {...v}) dari NOL setiap kali dipanggil — dan dipanggil 3x dalam
    // satu renderKotobaPage() (lewat getKotobaFilteredVocab + getKotobaGrandTotalVocab
    // x2). Itu jadi blocking main thread lumayan berat pas dijalankan sinkron tepat
    // saat dashboard baru muncul (splash baru ilang). DB statis & gak pernah berubah
    // saat runtime, jadi aman di-cache sekali dan dipakai ulang terus.
    if (_kotobaAllVocabCache) return _kotobaAllVocabCache;
    const results = [];

    // 1. From lesson DB
    ['book1','book2','book3'].forEach(bookKey => {
        if (!DB[bookKey]) return;
        DB[bookKey].forEach(lesson => {
            (lesson.vocab || []).forEach(v => {
                results.push({
                    ...v,
                    _book: bookKey, _lesson: lesson.id, _lessonTitle: lessonTitle(lesson),
                    _cat: detectCat(v), _src: 'db',
                });
            });
        });
    });

    // 2. [DISABLED v2.7.5] master_kotoba.json sudah di-merge ke data.js book3
    //    Tidak perlu load lagi untuk hindari duplikat
    // if (window.MASTER_KOTOBA_READY) { ... }

    _kotobaAllVocabCache = results;
    return results;
}

// Keep old getAllVocab usable for lesson-based systems
// (DO NOT rename — flashcard/quiz systems call this)

// ── [ADD] Filter kosakata terpusat: JLPT + akses premium + buku + kategori + pelajaran ──
// Dipakai bareng oleh renderKotobaPage() (list) dan buildFlashPool() (Flashcard/Review/Favorit/Acak),
// supaya Flashcard dkk selalu mengikuti filter Buku/Kategori/Pelajaran yang lagi aktif di halaman Kotoba.
function getKotobaFilteredVocab() {
    const isFullAccess = isPremiumUser();
    let vocab = getKotobaAllVocab();

    // v2.5: JLPT filter
    if (typeof JLPT_MODULE !== 'undefined' && JLPT_MODULE.getActiveFilter() !== 'all') {
        vocab = vocab.filter(v => JLPT_MODULE.matchesFilter(v));
    }

    // Access control
    if (!isFullAccess) {
        vocab = vocab.filter(v => v._src === 'db' && v._book === 'book1' && v._lesson <= 3);
    } else {
        // Book filter
        if (KOTOBA_STATE.book === 'book1')  vocab = vocab.filter(v => v._book === 'book1');
        else if (KOTOBA_STATE.book === 'book2')  vocab = vocab.filter(v => v._book === 'book2');
        else if (KOTOBA_STATE.book === 'book3') vocab = vocab.filter(v => v._book === 'book3');
        // 'all' includes everything
    }

    // Category filter
    if (KOTOBA_STATE.cat !== 'all') {
        vocab = vocab.filter(v => {
            if (KOTOBA_STATE.cat === 'other') return !['verb','adj','noun'].includes(v._cat);
            return v._cat === KOTOBA_STATE.cat;
        });
    }

    // [ADD] Pelajaran filter — hanya berlaku utk vocab dari DB (yg punya nomor pelajaran)
    if (KOTOBA_STATE.lesson && KOTOBA_STATE.lesson !== 'all') {
        const lessonNum = parseInt(KOTOBA_STATE.lesson, 10);
        vocab = vocab.filter(v => v._src === 'db' && v._lesson === lessonNum);
    }

    // [ADD] Filter Sudah Hafal / Belum Hafal — pakai STATE.learnedCards yg sama dgn Materi
    if (KOTOBA_STATE.mastery === 'learned') {
        vocab = vocab.filter(v => STATE.learnedCards && STATE.learnedCards.has(learnedKey(v)));
    } else if (KOTOBA_STATE.mastery === 'unlearned') {
        vocab = vocab.filter(v => !(STATE.learnedCards && STATE.learnedCards.has(learnedKey(v))));
    }

    return vocab;
}

// [ADD] Total "keseluruhan ensiklopedia" — cuma dibatasi akses premium + JLPT,
// TIDAK ikut filter Buku/Kategori/Pelajaran/Hafal yg lagi aktif.
// Dipakai utk subtitle hero card & progress ring "Dipelajari/Tersisa".
function getKotobaGrandTotalVocab() {
    const isFullAccess = isPremiumUser();
    let vocab = getKotobaAllVocab();
    if (typeof JLPT_MODULE !== 'undefined' && JLPT_MODULE.getActiveFilter() !== 'all') {
        vocab = vocab.filter(v => JLPT_MODULE.matchesFilter(v));
    }
    if (!isFullAccess) {
        vocab = vocab.filter(v => v._src === 'db' && v._book === 'book1' && v._lesson <= 3);
    }
    return vocab;
}

// ── Filter & search helpers ───────────────────────────
// ── Romaji → Hiragana converter (for search) ─────────
// Allows typing "tabemasu" to find "たべます" even when
// Android IME hasn't committed kana yet.
function romajiToHiragana(str) {
    const map = [
        // 3-char first (greedy)
        ['shi','し'],['chi','ち'],['tsu','つ'],['tchi','っち'],
        ['kya','きゃ'],['kyu','きゅ'],['kyo','きょ'],
        ['sha','しゃ'],['shu','しゅ'],['sho','しょ'],
        ['cha','ちゃ'],['chu','ちゅ'],['cho','ちょ'],
        ['tya','ちゃ'],['tyu','ちゅ'],['tyo','ちょ'],
        ['nya','にゃ'],['nyu','にゅ'],['nyo','にょ'],
        ['hya','ひゃ'],['hyu','ひゅ'],['hyo','ひょ'],
        ['mya','みゃ'],['myu','みゅ'],['myo','みょ'],
        ['rya','りゃ'],['ryu','りゅ'],['ryo','りょ'],
        ['gya','ぎゃ'],['gyu','ぎゅ'],['gyo','ぎょ'],
        ['ja','じゃ'], ['ju','じゅ'], ['jo','じょ'],
        ['jya','じゃ'],['jyu','じゅ'],['jyo','じょ'],
        ['bya','びゃ'],['byu','びゅ'],['byo','びょ'],
        ['pya','ぴゃ'],['pyu','ぴゅ'],['pyo','ぴょ'],
        // 2-char
        ['ka','か'],['ki','き'],['ku','く'],['ke','け'],['ko','こ'],
        ['sa','さ'],['si','し'],['su','す'],['se','せ'],['so','そ'],
        ['ta','た'],['ti','ち'],['te','て'],['to','と'],
        ['na','な'],['ni','に'],['nu','ぬ'],['ne','ね'],['no','の'],
        ['ha','は'],['hi','ひ'],['fu','ふ'],['hu','ふ'],['he','へ'],['ho','ほ'],
        ['ma','ま'],['mi','み'],['mu','む'],['me','め'],['mo','も'],
        ['ya','や'],['yu','ゆ'],['yo','よ'],
        ['ra','ら'],['ri','り'],['ru','る'],['re','れ'],['ro','ろ'],
        ['wa','わ'],['wi','ゐ'],['we','ゑ'],['wo','を'],
        ['ga','が'],['gi','ぎ'],['gu','ぐ'],['ge','げ'],['go','ご'],
        ['za','ざ'],['zi','じ'],['zu','ず'],['ze','ぜ'],['zo','ぞ'],
        ['da','だ'],['di','ぢ'],['du','づ'],['de','で'],['do','ど'],
        ['ba','ば'],['bi','び'],['bu','ぶ'],['be','べ'],['bo','ぼ'],
        ['pa','ぱ'],['pi','ぴ'],['pu','ぷ'],['pe','ぺ'],['po','ぽ'],
        ['ji','じ'],
        // 1-char vowels
        ['a','あ'],['i','い'],['u','う'],['e','え'],['o','お'],
        ['n','ん'],
    ];
    const s = str.toLowerCase();
    let result = '';
    let i = 0;
    while (i < s.length) {
        // Double consonant → っ (e.g. "tt" before consonant)
        if (i + 1 < s.length && s[i] !== 'n' && s[i] === s[i+1] &&
            'bcdfghjklmnpqrstvwxyz'.includes(s[i])) {
            result += 'っ';
            i++;
            continue;
        }
        let matched = false;
        for (const [rom, hira] of map) {
            if (s.slice(i, i + rom.length) === rom) {
                result += hira;
                i += rom.length;
                matched = true;
                break;
            }
        }
        if (!matched) { result += s[i]; i++; }
    }
    return result;
}

function kotobaMatchesSearch(v, query) {
    if (!query) return true;
    const q = query.toLowerCase().trim();
    // Direct field matching
    if ((v.kana   || '').toLowerCase().includes(q)) return true;
    if ((v.kanji  || v.jp || '').toLowerCase().includes(q)) return true;
    if ((v.arti   || '').toLowerCase().includes(q)) return true;
    if ((v.arti_en || '').toLowerCase().includes(q)) return true;
    if ((v.romaji || '').toLowerCase().includes(q)) return true;
    // Katakana ↔ Hiragana normalization
    const qAsHira = q.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
    if ((v.kana || '').toLowerCase().includes(qAsHira)) return true;
    const qAsKata = q.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
    if ((v.kana || '').includes(qAsKata)) return true;
    // Romaji → Hiragana: "tabemasu" → "たべます"
    // Handles Android IME composing state (text still in romaji)
    const qHiraFromRomaji = romajiToHiragana(q);
    if (qHiraFromRomaji !== q) {
        if ((v.kana  || '').includes(qHiraFromRomaji)) return true;
        if ((v.kanji || v.jp || '').includes(qHiraFromRomaji)) return true;
    }
    return false;
}

// ── Verb group detection (unchanged) ─────────────────
function detectVerbGroup(v) {
    if (v.cat !== 'verb' && detectCat(v) !== 'verb') return null;
    const kana = v.kana || '';
    if (kana === 'します' || kana === 'きます') return 3;
    if (kana.endsWith('します')) return 3;
    if (!kana.endsWith('ます')) return null;
    const stem = kana.slice(0, -2);
    if (!stem) return null;
    const g2 = ['き','ぎ','し','じ','ち','に','び','み','り','い','え','け','せ','て','ね','へ','め','れ','べ','で','げ','ぜ','ぺ'];
    const g1exc = ['かえります','はいります','はしります','しります','きります','はります','おります','あびます'];
    if (g2.includes(stem.slice(-1))) {
        if (g1exc.some(e => kana === e)) return 1;
        return 2;
    }
    return 1;
}
function verbGroupLabel(group) {
    if (group === 1) return { label: 'G1', title: 'Golongan 1 (五段動詞)', color: 'var(--accent-verb)' };
    if (group === 2) return { label: 'G2', title: 'Golongan 2 (一段動詞)', color: 'var(--accent-t1)' };
    if (group === 3) return { label: 'G3', title: 'Golongan 3 (不規則動詞)', color: 'var(--accent-adj)' };
    return null;
}

// ── Render single vocab item ──────────────────────────
function renderKotobaItem(v, showLesson = false) {
    const mainWord = v.kanji || v.jp || v.kana;
    const furigana = ((v.kanji || v.jp) && v.kana && (v.kanji || v.jp) !== v.kana) ? v.kana : '';
    const cat      = v._cat || detectCat(v);
    const learned  = STATE.learnedCards && STATE.learnedCards.has(learnedKey(v));
    const isFav    = isKotobaFav(v);
    const favId    = JSON.stringify({ id: v._id || v.id, jp: v.jp || v.kanji, kana: v.kana, arti: v.arti });

    let badge = '';
    if (cat === 'verb') {
        const grp = detectVerbGroup(v);
        if (grp) { const g = verbGroupLabel(grp); badge = `<span class="kt-badge" title="${g.title}">${g.label}</span>`; }
    }

    const _kvid = 'kv_' + (v._id||v.id||Math.random().toString(36).slice(2));
    if (!window._kvmap) window._kvmap = {};
    window._kvmap[_kvid] = v;
    const speakText = (v.kana || v.kanji || v.jp || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
    const sub = [ (STATE.showRomaji && v.romaji) ? v.romaji : '', (showLesson && v._lessonTitle) ? v._lessonTitle : '' ].filter(Boolean).join(' · ');
    const ck = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.6 4.4 4.4L19 7.4"/></svg>';

    return `<div class="kt-item${learned?' is-learned':''}" id="ki-${v._id||v.id||''}"
      data-kvid="${_kvid}" onclick="if(!event.target.closest('button'))showKotobaDetail(this.dataset.kvid)">
      <div class="kt-w">
        ${furigana ? `<span class="kt-f">${escHTML(furigana)}</span>` : ''}
        <b class="kt-k">${escHTML(mainWord)}</b>
        ${sub ? `<span class="kt-r">${escHTML(sub)}</span>` : ''}
      </div>
      <div class="kt-m"><span>${escHTML(vocabArti(v))}</span>${badge}</div>
      <div class="kt-a">
        <button type="button" class="kt-ic" onclick="event.stopPropagation();speakKotobaWord('${speakText}')" aria-label="${T('common.listen','Dengarkan')}">${fcxSvg('voice','none',1.9)}</button>
        <button type="button" class="kt-ic kt-fav${isFav?' on':''}" onclick="event.stopPropagation();toggleKotobaFavUI(this,'${favId.replace(/"/g,'&quot;')}')" aria-label="${T('kotoba.favAdd','Favorit')}">${fcxSvg('save', isFav?'currentColor':'none',1.9)}</button>
        <button type="button" class="kt-ck${learned?' on':''}" data-key="${escHTML(learnedKey(v))}" onclick="event.stopPropagation();toggleKotobaLearnedRow(this.dataset.key)" aria-label="${learned?T('kotoba.unmark','Tandai belum hafal'):T('kotoba.mark','Tandai sudah hafal')}">${ck}</button>
      </div>
    </div>`;
}

// [ADD v3.8] TTS singkat untuk tiap baris kosakata di list Kotoba — pola sama dengan kotobaFlashTTS
function speakKotobaWord(text) {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = 'ja-JP';
    utt.rate = 0.85;
    window.speechSynthesis.speak(utt);
}

// ── Kotoba Detail Bottom Sheet ────────────────────────
function showKotobaDetail(kvid) {
    const v = window._kvmap && window._kvmap[kvid];
    if (!v) return;

    const mainWord = v.kanji || v.jp || v.kana || '';
    const reading  = ((v.kanji || v.jp) && v.kana && (v.kanji||v.jp) !== v.kana) ? v.kana : '';

    // Verb conjugation data
    let verbEntry = null, verbForms = null, verbKanaForms = null;
    if (typeof VERB_ENGINE !== 'undefined') {
        verbEntry = VERB_ENGINE.lookup(v.kanji || v.kana);
        if (verbEntry) {
            verbForms     = VERB_ENGINE.conjugate(verbEntry.dict, verbEntry.type, verbEntry.label);
            verbKanaForms = VERB_ENGINE.deriveKanaForms(v.kana, verbEntry.type);
        }
    }

    let sheet = document.getElementById('kotoba-detail-sheet');
    if (!sheet) {
        sheet = document.createElement('div');
        sheet.id = 'kotoba-detail-sheet';
        document.body.appendChild(sheet);
    }

    // ── Overlay ───────────────────────────────────────
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2000;display:flex;align-items:flex-end';

    // ── Panel ─────────────────────────────────────────
    const panel = document.createElement('div');
    panel.style.cssText = 'width:100%;background:var(--bg-card);border-radius:26px 26px 0 0;max-height:85vh;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;box-shadow:0 -10px 30px rgba(0,0,0,.25)';

    // ── Hero header band — navy + ornamen (konsisten dgn hero/book card) ──
    const heroWrap = document.createElement('div');
    heroWrap.style.cssText = 'position:relative;overflow:hidden;background:linear-gradient(135deg, var(--mnn-navy) 0%, var(--mnn-navy-dark) 100%);padding:14px 18px 20px;border-radius:26px 26px 0 0';

    const heroOrnament = document.createElement('div');
    heroOrnament.style.cssText = 'position:absolute;inset:0;background-image:var(--mnn-ornament-bg);background-size:cover;background-position:80% center;opacity:.35;pointer-events:none';
    heroWrap.appendChild(heroOrnament);

    // Handle bar
    const handle = document.createElement('div');
    handle.style.cssText = 'position:relative;z-index:1;width:36px;height:4px;background:rgba(255,255,255,.35);border-radius:2px;margin:0 auto 16px';
    heroWrap.appendChild(handle);

    // ── Header: furigana + big word + romaji ──────────
    const headerDiv = document.createElement('div');
    headerDiv.style.cssText = 'position:relative;z-index:1;text-align:center;margin-bottom:0';

    const readingEl = document.createElement('div');
    readingEl.style.cssText = "font-family:'Noto Sans JP',sans-serif;font-size:13px;color:rgba(255,255,255,.6);margin-bottom:2px;min-height:18px";
    readingEl.textContent = reading;

    const wordEl = document.createElement('div');
    wordEl.style.cssText = "font-family:'Noto Sans JP',sans-serif;font-size:38px;font-weight:700;color:#fff;line-height:1.2;transition:opacity .15s";
    wordEl.textContent = mainWord;

    const romajiEl = document.createElement('div');
    romajiEl.style.cssText = 'font-size:13px;color:rgba(255,255,255,.55);margin-top:4px;font-style:italic';
    romajiEl.textContent = v.romaji || '';
    romajiEl.style.display = (v.romaji && STATE.showRomaji) ? 'block' : 'none';

    headerDiv.append(readingEl, wordEl, romajiEl);
    heroWrap.appendChild(headerDiv);
    panel.appendChild(heroWrap);

    // ── Body wrap — konten normal di bawah hero band ──
    const bodyWrap = document.createElement('div');
    bodyWrap.style.cssText = 'padding:16px 18px 28px';
    panel.appendChild(bodyWrap);

    // ── Kartu arti ────────────────────────────────────
    const meaningBox = document.createElement('div');
    meaningBox.className = 'kd-meaning';

    const meaningK = document.createElement('div');
    meaningK.className = 'kd-k';
    meaningK.textContent = T('kd.meaning','Arti');

    const meaningEl = document.createElement('div');
    meaningEl.className = 'kd-meaning-t';
    meaningEl.textContent = vocabArti(v);

    const lessonEl = document.createElement('div');
    lessonEl.className = 'kd-lesson';
    lessonEl.innerHTML = v._lessonTitle ? icon('bookOpen', 12) + '<span>' + escHTML(v._lessonTitle) + '</span>' : '';
    lessonEl.style.display = v._lessonTitle ? 'inline-flex' : 'none';

    meaningBox.append(meaningK, meaningEl, lessonEl);
    bodyWrap.appendChild(meaningBox);

    // ── Contoh kalimat (dari data kata; hanya tampil bila ada) ──
    if (v.ex) {
        const exBox = document.createElement('div');
        exBox.className = 'kd-example';
        const _en = (typeof MNN_I18N !== 'undefined' && MNN_I18N.getLang() === 'en' && v.ex_en);
        exBox.innerHTML =
            '<div class="kd-k">' + T('kd.example','Contoh') + '</div>' +
            '<div class="kd-ex-jp">' + escHTML(v.ex) + '</div>' +
            ((v.ex_romaji && STATE.showRomaji) ? '<div class="kd-ex-ro">' + escHTML(v.ex_romaji) + '</div>' : '') +
            ((_en ? v.ex_en : v.ex_id) ? '<div class="kd-ex-tr">' + escHTML(_en ? v.ex_en : v.ex_id) + '</div>' : '');
        bodyWrap.appendChild(exBox);
    }

    // ── Verb Engine: interactive rows ─────────────────
    if (verbForms) {
        const isEn = MNN_I18N.getLang() === 'en';
        const TYPE_LABELS = isEn ? {
            'ichidan':        'Group 2 · Ichidan · る-verb',
            'godan':          'Group 1 · Godan · う-verb',
            'irregular-suru': 'Irregular · する',
            'irregular-kuru': 'Irregular · 来る (kuru)',
        } : {
            'ichidan':        'Kelompok 2 · Ichidan · る動詞',
            'godan':          'Kelompok 1 · Godan · う動詞',
            'irregular-suru': 'Irregular · する',
            'irregular-kuru': 'Irregular · 来る (くる)',
        };

        // English glosses are stored as "to eat" — strip "to " for cleaner labels.
        const baseArti = vocabArti(v);
        const bareEn = baseArti.replace(/^to\s+/i, '');

        const FORM_DEFS = isEn ? [
            { key:'dict',  label:'辞書形',  color:'var(--text-secondary)', bg:'rgba(148,163,184,.12)', meaning:`${bareEn} (dictionary form)` },
            { key:'masu',  label:'ます形',  color:'var(--mnn-red)',        bg:'rgba(var(--mnn-red-rgb),.1)',  meaning:`${bareEn} (polite)` },
            { key:'masen', label:'ません形',color:'#f97316',               bg:'rgba(249,115,22,.12)',  meaning:`${bareEn} (polite negative)` },
            { key:'nai',   label:'ない形',  color:'#ec4899',               bg:'rgba(236,72,153,.12)',  meaning:`${bareEn} (casual negative)` },
            { key:'ta',    label:'た形',    color:'var(--accent-verb)',     bg:'rgba(16,185,129,.12)',  meaning:`${bareEn} (past tense)` },
            { key:'te',    label:'て形',    color:'#f59e0b',               bg:'rgba(245,158,11,.12)',  meaning:`${bareEn} (て-form — connector)` },
        ] : [
            { key:'dict',  label:'辞書形',  color:'var(--text-secondary)', bg:'rgba(148,163,184,.12)', meaning:`${v.arti} (bentuk dasar)` },
            { key:'masu',  label:'ます形',  color:'var(--mnn-red)',        bg:'rgba(var(--mnn-red-rgb),.1)',  meaning:`${v.arti}` },
            { key:'masen', label:'ません形',color:'#f97316',               bg:'rgba(249,115,22,.12)',  meaning:`tidak ${v.arti}` },
            { key:'nai',   label:'ない形',  color:'#ec4899',               bg:'rgba(236,72,153,.12)',  meaning:`tidak ${v.arti} (kasual)` },
            { key:'ta',    label:'た形',    color:'var(--accent-verb)',     bg:'rgba(16,185,129,.12)',  meaning:`(telah) ${v.arti}` },
            { key:'te',    label:'て形',    color:'#f59e0b',               bg:'rgba(245,158,11,.12)',  meaning:`${v.arti} (て形)` },
        ];

        const verbSection = document.createElement('div');
        verbSection.style.cssText = 'margin-top:12px;border-top:1px solid var(--border);padding-top:12px';

        // Label row
        const verbHeader = document.createElement('div');
        verbHeader.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap';
        verbHeader.innerHTML = `
            <span style="font-size:10px;font-weight:800;color:var(--mnn-red);letter-spacing:.05em;display:inline-flex;align-items:center;gap:4px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> ${isEn ? 'VERB FORMS' : 'BENTUK KATA KERJA'}</span>
            <span style="font-size:9px;color:var(--text-muted);background:var(--bg-base);border:1px solid var(--border);border-radius:6px;padding:2px 7px;white-space:nowrap">${TYPE_LABELS[verbEntry.type]||verbEntry.type}</span>
            <span style="font-size:9px;color:var(--text-muted);opacity:.7">${isEn ? '↓ tap a form to see details' : '↓ ketuk bentuk untuk lihat detail'}</span>`;
        verbSection.appendChild(verbHeader);

        // 2-column grid
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';

        let activeRow = null;

        FORM_DEFS.forEach(def => {
            const form     = verbForms[def.key];
            const kanaForm = verbKanaForms ? verbKanaForms[def.key] : '';
            if (!form) return;

            const row = document.createElement('div');
            // Tag di atas, kata besar di bawah — bukan baris label|value yg mepet
            row.style.cssText = `background:var(--bg-card-hover);border:1.5px solid var(--border);
                border-radius:14px;padding:9px 11px;display:flex;flex-direction:column;gap:5px;
                align-items:flex-start;cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s`;

            row.innerHTML = `
                <span style="font-size:9px;font-weight:800;color:${def.color};background:${def.bg};padding:2px 7px;border-radius:6px;letter-spacing:.02em">${def.label}</span>
                <span style="font-family:'Noto Sans JP',sans-serif;font-size:16px;font-weight:700;color:var(--text-primary);line-height:1.25">${form}</span>`;

            // Default: highlight ます形
            if (def.key === 'masu') {
                row.style.borderColor = def.color;
                row.style.background  = def.bg;
                row.style.boxShadow   = `0 2px 8px rgba(var(--mnn-red-rgb),.15)`;
                activeRow = row;
            }

            // Tap handler
            row.addEventListener('click', () => {
                // Dehighlight previous
                if (activeRow) {
                    activeRow.style.borderColor = 'var(--border)';
                    activeRow.style.background  = 'var(--bg-card-hover)';
                    activeRow.style.boxShadow   = 'none';
                }
                // Highlight this
                row.style.borderColor = def.color;
                row.style.background  = def.bg;
                row.style.boxShadow   = `0 2px 8px rgba(0,0,0,.08)`;
                activeRow = row;

                // Animate flash on word
                wordEl.style.opacity  = '0';
                meaningEl.style.opacity = '0';
                setTimeout(() => {
                    // Update big word
                    wordEl.textContent = form;

                    // Update reading: show kana if different from kanji form
                    if (kanaForm && kanaForm !== form) {
                        readingEl.textContent = kanaForm;
                    } else {
                        readingEl.textContent = '';
                    }
                    // Romaji: hide for conjugated forms
                    romajiEl.style.display = 'none';

                    // Update meaning
                    meaningEl.textContent = def.meaning;
                    // Hide lesson tag while browsing forms
                    lessonEl.style.display = 'none';

                    wordEl.style.opacity  = '1';
                    meaningEl.style.opacity = '1';
                }, 100);
            });

            // Touch ripple feel
            row.addEventListener('pointerdown', () => { row.style.transform = 'scale(.97)'; });
            row.addEventListener('pointerup',   () => { row.style.transform = 'scale(1)'; });
            row.addEventListener('pointerleave',() => { row.style.transform = 'scale(1)'; });

            grid.appendChild(row);
        });

        verbSection.appendChild(grid);
        bodyWrap.appendChild(verbSection);
    }

    // ── Tombol aksi: utama (Flashcard) + dua toggle (Favorit, Hafal) ──
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'kd-actions';

    const flashBtn = document.createElement('button');
    flashBtn.type = 'button';
    flashBtn.className = 'kd-btn kd-primary';
    flashBtn.innerHTML = icon('bookOpen', 16) + '<span>' + T('kd.flash','Flashcard kata ini') + '</span>';
    flashBtn.addEventListener('click', e => {
        e.stopPropagation();
        closeKotobaDetail();
        KOTOBA_STATE.flashMode    = 'belajar';
        KOTOBA_STATE.flashPool    = [v];
        KOTOBA_STATE.flashIdx     = 0;
        KOTOBA_STATE.flashFlipped = false;
        renderKotobaFlash();
        const flashEl = document.getElementById('kotoba-flash-panel');
        if (flashEl) setTimeout(() => flashEl.scrollIntoView({behavior:'smooth', block:'start'}), 80);
    });


    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    function _setFavState(on) {
        favBtn.className = 'kd-btn kd-toggle' + (on ? ' on' : '');
        favBtn.innerHTML = icon('bookmark', 16) + '<span>' + (on ? T('kd.faved','Favorit') : T('kd.fav','Favoritkan')) + '</span>';
        favBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    _setFavState(isKotobaFav(v));
    favBtn.addEventListener('click', e => {
        e.stopPropagation();
        toggleKotobaFav(v);
        _setFavState(isKotobaFav(v));
        if (KOTOBA_STATE.flashMode === 'favorite') startKotobaFlash('favorite');
    });

    // Tandai hafal langsung dari sheet; ikut memicu misi harian "Pelajari 10 kosakata baru".
    const hafalBtn = document.createElement('button');
    hafalBtn.type = 'button';
    function _setHafalBtnState(isLearned) {
        hafalBtn.className = 'kd-btn kd-toggle' + (isLearned ? ' on' : '');
        hafalBtn.innerHTML = icon('check', 16, 2.6) + '<span>' + (isLearned ? T('kd.learned','Hafal') : T('kd.markLearned','Tandai hafal')) + '</span>';
        hafalBtn.setAttribute('aria-pressed', isLearned ? 'true' : 'false');
    }
    _setHafalBtnState(!!(STATE.learnedCards && STATE.learnedCards.has(learnedKey(v))));
    hafalBtn.addEventListener('click', e => {
        e.stopPropagation();
        const key = learnedKey(v);
        if (!STATE.learnedCards) STATE.learnedCards = new Set();
        const _szBefore = STATE.learnedCards.size;
        if (STATE.learnedCards.has(key)) {
            STATE.learnedCards.delete(key);
        } else {
            STATE.learnedCards.add(key);
        }
        STATE.save();
        const isNowLearned = STATE.learnedCards.has(key);
        // Track misi harian vocab hanya saat kata baru ditambahkan (bukan di-untoggle)
        if (STATE.learnedCards.size > _szBefore && typeof MISSIONS !== 'undefined') {
            MISSIONS.incrementProgress('vocab', 1);
        }
        _setHafalBtnState(isNowLearned);
        // Refresh tombol hafal pada baris list Kotoba (kalau lagi kebuka di background)
        const rowEl = document.getElementById('ki-' + (v._id || v.id || ''));
        if (rowEl) {
            rowEl.classList.toggle('is-learned', isNowLearned);
            const hafalRowBtn = rowEl.querySelector('.kt-ck');
            if (hafalRowBtn) hafalRowBtn.classList.toggle('on', isNowLearned);
        }
        // Refresh counter dashboard & progress ring
        if (typeof updateProgressRing  === 'function') updateProgressRing();
        if (typeof renderChapterListHome === 'function') renderChapterListHome();
    });

    const rowTog = document.createElement('div');
    rowTog.className = 'kd-row2';
    rowTog.append(favBtn, hafalBtn);
    actionsDiv.append(flashBtn, rowTog);
    bodyWrap.appendChild(actionsDiv);

    // Tombol tutup (X) di pojok hero
    const xBtn = document.createElement('button');
    xBtn.type = 'button'; xBtn.className = 'kd-x'; xBtn.setAttribute('aria-label', T('common.close','Tutup'));
    xBtn.innerHTML = icon('x', 18);
    xBtn.addEventListener('click', closeKotobaDetail);
    heroWrap.appendChild(xBtn);

    overlay.addEventListener('click', closeKotobaDetail);
    panel.addEventListener('click', e => e.stopPropagation());
    overlay.appendChild(panel);

    sheet.innerHTML = '';
    sheet.appendChild(overlay);
    sheet.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeKotobaDetail() {
    const s = document.getElementById('kotoba-detail-sheet');
    if (s) s.style.display = 'none';
    document.body.style.overflow = '';
}

function toggleKotobaFavUI(btn, favJson) {
    try {
        const v = JSON.parse(favJson);
        toggleKotobaFav(v);
        const isFav = isKotobaFav(v);
        btn.classList.toggle('on', isFav);
        const _p = btn.querySelector('svg'); if (_p) _p.setAttribute('fill', isFav ? 'currentColor' : 'none');
        btn.title         = isFav ? T('kotoba.favRemove','Hapus dari favorit') : T('kotoba.favAdd','Tambah ke favorit');
        // If in favorite flash mode, refresh
        if (KOTOBA_STATE.flashMode === 'favorite') startKotobaFlash('favorite');
    } catch(e) {}
}

// ── MAIN RENDER ───────────────────────────────────────
function setKotobaFilter(cat, el) {
    KOTOBA_STATE.cat  = cat;
    KOTOBA_STATE.page = 0;
    document.querySelectorAll('.kotoba-chip').forEach(c => c.classList.remove('active'));
    if (el) el.classList.add('active');
    renderKotobaPage();
}

// Selector Jenis kata: baris ringkasan, ketuk untuk membuka/menutup pilihan di tempat
function toggleKotobaCats(force) {
    const box = document.getElementById('kt-cats-collapse');
    const btn = document.getElementById('kt-cat-trigger');
    if (!box || !btn) return;
    const open = (typeof force === 'boolean') ? force : !box.classList.contains('open');
    box.classList.toggle('open', open);
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    const t = document.getElementById('kt-cat-trigger-act-txt');
    if (t) t.textContent = open ? T('kotoba.catClose','Tutup') : T('kotoba.catChange','Ubah');
}

// Hitung jumlah kata per jenis (mengikuti filter Buku/Pelajaran/Hafal yang aktif, kecuali jenis itu sendiri)
function updateKotobaCatUI() {
    const btnVal = document.getElementById('kt-cat-trigger-val');
    if (!btnVal) return;
    const prev = KOTOBA_STATE.cat;
    let base = [];
    try { KOTOBA_STATE.cat = 'all'; base = getKotobaFilteredVocab(); } finally { KOTOBA_STATE.cat = prev; }
    const cnt = { all: base.length, verb: 0, adj: 0, noun: 0, other: 0 };
    base.forEach(v => { const c = v._cat; if (c === 'verb' || c === 'adj' || c === 'noun') cnt[c]++; else cnt.other++; });
    document.querySelectorAll('.kt-cats .kt-cat').forEach(chip => {
        const k = chip.dataset.cat;
        let n = chip.querySelector('.kt-n');
        if (!n) { n = document.createElement('span'); n.className = 'kt-n'; chip.appendChild(n); }
        n.textContent = cnt[k] != null ? cnt[k] : 0;
        chip.classList.toggle('kt-zero', k === 'other' && !cnt.other && prev !== 'other');
    });
    const labels = { all: T('common.all','Semua'), verb: T('kotoba.cat.verb','Kata Kerja'), adj: T('kotoba.cat.adj','Kata Sifat'), noun: T('kotoba.cat.noun','Kata Benda'), other: T('kotoba.cat.other','Lainnya') };
    btnVal.textContent = labels[prev] || labels.all;
    const nEl = document.getElementById('kt-cat-trigger-n');
    if (nEl) nEl.textContent = ' · ' + (cnt[prev] != null ? cnt[prev] : cnt.all);
}

function setKotobaBook(book, el) {
    // ── FIX: dulu user gratisan bisa "pilih" Buku II/III (tombol jadi highlight)
    // tapi renderKotobaPage() diam-diam tetap nampilin Buku I lesson 1-3 saja,
    // jadi user bingung kenapa listnya gak berubah. Sekarang kasih tahu jelas.
    if (book !== 'book1' && book !== 'all' && !isPremiumUser()) {
        showPremiumModal();
        return;
    }
    KOTOBA_STATE.book = book;
    KOTOBA_STATE.page = 0;
    document.querySelectorAll('.kotoba-book-btn').forEach(b => b.classList.remove('active'));
    if (el) el.classList.add('active');
    renderKotobaPage();
}

// [ADD] Filter Pelajaran (1-50) — dipanggil dari <select> hidden #kotoba-lesson-filter
// (nilainya sendiri diubah lewat picker sheet, lihat choosePickerOption())
function setKotobaLesson(lesson) {
    if (lesson !== 'all' && !isPremiumUser()) {
        showPremiumModal();
        const lessonEl = document.getElementById('kotoba-lesson-filter');
        if (lessonEl) lessonEl.value = 'all';
        syncPickerTriggerLabels();
        return;
    }
    KOTOBA_STATE.lesson = lesson;
    KOTOBA_STATE.page = 0;
    syncPickerTriggerLabels();
    renderKotobaPage();
}

// [ADD] Filter "Semua / Belum Hafal / Sudah Hafal" — dipanggil dari chip #kotoba-mastery-chips
function setKotobaMasteryFilter(mode) {
    KOTOBA_STATE.mastery = mode;
    KOTOBA_STATE.page = 0;
    document.querySelectorAll('#kotoba-mastery-chips .kotoba-mastery-chip').forEach(el => {
        el.classList.toggle('active', el.dataset.mode === mode);
    });
    renderKotobaPage();
}

// [ADD] Toggle tombol "Sudah Hafal" di card kosakata — pakai STATE.learnedCards yg sama dgn Materi
function toggleKotobaLearnedRow(key) {
    if (!STATE.learnedCards) STATE.learnedCards = new Set();
    if (STATE.learnedCards.has(key)) STATE.learnedCards.delete(key);
    else STATE.learnedCards.add(key);
    STATE.save();
    renderKotobaPage();
}

function renderKotobaPage() {
    window._kvmap = {}; // reset vocab tap map on each render
    try { updateKotobaCatUI(); } catch (e) {}
    const listEl   = document.getElementById('kotoba-list');
    const countEl  = document.getElementById('kotoba-count');
    const subEl    = document.getElementById('kotoba-subtitle-text');
    const searchEl = document.getElementById('kotoba-search');
    const sortEl   = document.getElementById('kotoba-sort');
    if (!listEl) return;

    const isFullAccess = isPremiumUser();
    const searchIconEl = document.getElementById('kotoba-search-icon');
    const upgradeBtnEl = document.getElementById('kotoba-upgrade-btn');
    const lessonEl = document.getElementById('kotoba-lesson-filter');
    const lessonTriggerEl = document.getElementById('kotoba-lesson-filter-trigger');
    if (!isFullAccess) {
        if (searchEl) { searchEl.disabled = true; searchEl.placeholder = T('kotoba.upgradeToSearch','Upgrade untuk cari semua kosakata'); }
        if (sortEl)   sortEl.disabled = true;
        if (lessonEl) { lessonEl.disabled = true; lessonEl.value = 'all'; KOTOBA_STATE.lesson = 'all'; }
        if (lessonTriggerEl) { lessonTriggerEl.disabled = true; lessonTriggerEl.style.opacity = '.55'; lessonTriggerEl.style.pointerEvents = 'none'; }
        if (searchIconEl) searchIconEl.innerHTML = icon('search',15);
        if (upgradeBtnEl) upgradeBtnEl.style.display = 'flex';
    } else {
        if (searchEl) { searchEl.disabled = false; searchEl.placeholder = T('kotoba.searchPh','Cari kata (Jepang / Indonesia / Kana)...'); }
        if (sortEl)   sortEl.disabled = false;
        if (lessonEl) lessonEl.disabled = false;
        if (lessonTriggerEl) { lessonTriggerEl.disabled = false; lessonTriggerEl.style.opacity = '1'; lessonTriggerEl.style.pointerEvents = 'auto'; }
        if (searchIconEl) searchIconEl.innerHTML = icon('search',15);
        if (upgradeBtnEl) upgradeBtnEl.style.display = 'none';
    }
    syncPickerTriggerLabels();
    // ── Kasih tanda PRO yang jelas di tombol Buku II/III kalau belum premium ──
    document.querySelectorAll('.kotoba-book-btn[data-book="book2"], .kotoba-book-btn[data-book="book3"]')
        .forEach(btn => btn.classList.toggle('locked', !isFullAccess));

    const query = (searchEl && !searchEl.disabled ? searchEl.value.trim().toLowerCase() : '');
    const sort  = sortEl && !sortEl.disabled ? sortEl.value : 'lesson';

    // If not loaded yet, show spinner
    if (!window.MASTER_KOTOBA_READY) {
        listEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('clock')}</div><div class="empty-state-text">${T('kotoba.loadingDb','Memuat database kosakata...')}</div></div>`;
        return;
    }

    let vocab = getKotobaFilteredVocab();

    // Real-time search (jp + kana + arti, case insensitive) — hanya utk tampilan list, tidak ikut ke flashcard pool
    if (query) {
        vocab = vocab.filter(v => kotobaMatchesSearch(v, query));
        KOTOBA_STATE.page = 0; // reset page on new search
    }

    // Sort
    if (isFullAccess) {
        if (sort === 'az') vocab.sort((a,b) => (a.kana||a.kanji||'').localeCompare(b.kana||b.kanji||''));
        else if (sort === 'za') vocab.sort((a,b) => (b.kana||b.kanji||'').localeCompare(a.kana||a.kanji||''));
        else {
            // lesson sort: DB first (book1→book2 by lesson), then master
            vocab.sort((a,b) => {
                if (a._book === 'book3' && b._book !== 'book3') return 1;
                if (a._book !== 'book3' && b._book === 'book3') return -1;
                if (a._src === 'db' && b._src === 'db')
                    return a._book.localeCompare(b._book) || (a._lesson - b._lesson);
                return 0;
            });
        }
    } else {
        vocab.sort((a,b) => a._lesson - b._lesson);
    }

    const totalFiltered = vocab.length;

    // ── Pagination ──────────────────────────────────────
    const page     = KOTOBA_STATE.page || 0;
    const pageSize = KOTOBA_STATE.pageSize;
    const sliced   = vocab.slice(0, (page + 1) * pageSize);
    const hasMore  = sliced.length < totalFiltered;

    // Update count & subtitle
    if (countEl) {
        const dbCount     = getAllVocabCount();
        countEl.textContent = totalFiltered.toLocaleString() +
            (isFullAccess ? '' : `/${getAllVocabCount()}`) + ' ' + T('kotoba.wordsUnit','kata');
    }
    const grandTotalVocab = getKotobaGrandTotalVocab();
    if (subEl) {
        if (isFullAccess) {
            subEl.textContent = `${grandTotalVocab.length.toLocaleString()} ${T('kotoba.vocabAvailable','kosakata tersedia')}`;
        } else {
            subEl.innerHTML = T('kotoba.freeChapters','Bab 1–3 Gratis') + ' · <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:11px;height:11px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg> ' + T('kotoba.upgradeAllWords','Upgrade untuk semua kata');
        }
    }

    // [ADD] Progress ring "Dipelajari / % / Tersisa" — dihitung dari grand total (bukan hasil filter)
    const progLearnedEl = document.getElementById('kotoba-progress-learned');
    const progRemainEl  = document.getElementById('kotoba-progress-remaining');
    const progPctEl     = document.getElementById('kotoba-progress-pct');
    const progRingFg    = document.getElementById('kotoba-progress-ring-fg');
    if (progLearnedEl && progRemainEl && progPctEl && progRingFg) {
        const grandTotal   = grandTotalVocab.length;
        const learnedCount = STATE.learnedCards
            ? grandTotalVocab.filter(v => STATE.learnedCards.has(learnedKey(v))).length
            : 0;
        const remaining = Math.max(0, grandTotal - learnedCount);
        const pct = grandTotal ? Math.round((learnedCount / grandTotal) * 100) : 0;
        progLearnedEl.textContent = learnedCount.toLocaleString();
        progRemainEl.textContent  = remaining.toLocaleString();
        progPctEl.textContent     = pct + '%';
        const circumference = 169.6; // 2 * PI * r(27)
        progRingFg.setAttribute('stroke-dasharray', circumference.toFixed(1));
        progRingFg.setAttribute('stroke-dashoffset', (circumference * (1 - pct / 100)).toFixed(1));
    }

    if (!sliced.length) {
        listEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon('search')}</div><div class="empty-state-text">${T('kotoba.noMatch','Tidak ada kata yang cocok.')}</div></div>`;
        return;
    }

    // Render with group headers (lesson sort only)
    let html = '';
    const isLessonSort = !isFullAccess || sort === 'lesson';
    let lastGroup = '';

    sliced.forEach(v => {
        if (isLessonSort) {
            let group;
            if (v._book === 'book3') {
                group = T('materi.bookIII','Buku III') + ' — ' + (v._lessonTitle || '');
            } else {
                group = (v._book === 'book1' ? T('materi.bookI','Buku I') : T('materi.bookII','Buku II')) + ' — ' + (v._lessonTitle || '');
            }
            if (group !== lastGroup) {
                lastGroup = group;
                html += `<div class="kotoba-group-header">${escHTML(group)}</div>`;
            }
        }
        html += renderKotobaItem(v, !isLessonSort);
    });

    // Load more button
    if (hasMore) {
        html += `<button onclick="kotobaLoadMore()" style="width:100%;margin-top:10px;padding:12px;border-radius:16px;border:1px solid var(--border);background:var(--bg-card);color:var(--accent-primary);font-size:13px;font-weight:700;cursor:pointer">
            ⬇ ${TF('kotoba.loadMore','Tampilkan lebih banyak ({n} kata lagi)',{n:totalFiltered - sliced.length})}
        </button>`;
    }

    // Free user upsell
    if (!isFullAccess) {
        html += `<div style="margin:16px 0 8px;padding:14px 16px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.25);border-radius:16px;text-align:center">
            <div style="font-size:13px;font-weight:700;color:#f59e0b;margin-bottom:4px;display:flex;align-items:center;gap:5px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg> Upgrade Premium</div>
            <div style="font-size:12px;color:var(--text-muted)">${TF('kotoba.upsell','Akses {n} kata + pencarian & flashcard lengkap.',{n:(1949).toLocaleString(MNN_I18N.locale())})}</div>
        </div>`;
    }

    listEl.innerHTML = html;
}

function kotobaLoadMore() {
    KOTOBA_STATE.page = (KOTOBA_STATE.page || 0) + 1;
    renderKotobaPage();
}

// ── KOTOBA FLASHCARD MODE ─────────────────────────────
function buildFlashPool(mode) {
    // [FIX] dulu selalu ambil SEMUA kosakata (2318) walau user udah pilih Buku/Kategori/Pelajaran.
    // Sekarang ikut filter yang lagi aktif di halaman Kotoba.
    let vocab = getKotobaFilteredVocab();
    if (mode === 'belajar') {
        // Unlearned first, random order
        const learned = vocab.filter(v => STATE.learnedCards && STATE.learnedCards.has(learnedKey(v)));
        const fresh   = vocab.filter(v => !STATE.learnedCards || !STATE.learnedCards.has(learnedKey(v)));
        vocab = [...shuffleArr(fresh), ...shuffleArr(learned)];
    } else if (mode === 'review') {
        // Only learned items
        vocab = vocab.filter(v => STATE.learnedCards && STATE.learnedCards.has(learnedKey(v)));
        vocab = shuffleArr(vocab);
        if (!vocab.length) return null;
    } else if (mode === 'favorite') {
        const favIds = getAllFavIds();
        vocab = vocab.filter(v => {
            const k = kotobaFavKey(v).slice(5); // remove 'kfav_'
            return favIds.has(k);
        });
        vocab = shuffleArr(vocab);
        if (!vocab.length) return null;
    } else {
        vocab = shuffleArr(vocab);
    }
    if (!vocab.length) return null;
    return vocab;
}

function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function startKotobaFlash(mode) {
    const pool = buildFlashPool(mode);
    if (!pool) {
        alert(mode === 'review'   ? T('kotoba.noneReview','Belum ada kata yang sudah dipelajari.')
            : mode === 'favorite' ? T('kotoba.noneFav','Belum ada kata favorit. Tandai bintang ★ dulu!')
            : T('kotoba.noData','Tidak ada data kosakata.'));
        return;
    }
    KOTOBA_STATE.flashMode    = mode;
    KOTOBA_STATE.flashPool    = pool;
    KOTOBA_STATE.flashIdx     = 0;
    KOTOBA_STATE.flashFlipped = false;
    renderKotobaFlash();
}

function stopKotobaFlash() {
    KOTOBA_STATE.flashMode = null;
    KOTOBA_STATE.flashPool = [];
    renderKotobaFlashPanel('');
}

// ── KOTOBA FLASHCARD — redesain ala Materi (kartu besar, prev/next, shuffle, hafal, review) ──
function renderKotobaFlash() {
    const pool = KOTOBA_STATE.flashPool;
    if (!pool.length) {
        renderKotobaFlashPanel(`<div class="empty-state"><div class="empty-state-icon">${icon('bookOpen')}</div><div class="empty-state-text">${T('kotoba.noCardsMode','Tidak ada kartu untuk mode ini.')}</div>
            <button onclick="stopKotobaFlash()" style="margin-top:10px;padding:8px 18px;border-radius:12px;border:1px solid var(--border);background:transparent;color:var(--text-secondary);font-size:12px;cursor:pointer">✕ Tutup</button>
        </div>`);
        return;
    }
    // Jaga idx tetap valid (wrap)
    if (KOTOBA_STATE.flashIdx >= pool.length) KOTOBA_STATE.flashIdx = 0;
    if (KOTOBA_STATE.flashIdx < 0) KOTOBA_STATE.flashIdx = pool.length - 1;

    const idx     = KOTOBA_STATE.flashIdx;
    const v       = pool[idx];
    const total   = pool.length;
    const flipped = KOTOBA_STATE.flashFlipped;
    const cat     = v._cat || detectCat(v);
    const catLabels  = { noun:T('kotoba.cat.noun','Kata Benda'), verb:T('kotoba.cat.verb','Kata Kerja'), adj:T('kotoba.cat.adj','Kata Sifat') };
    const catTagCls  = cat === 'noun' ? 'tag-noun' : cat === 'verb' ? 'tag-verb' : cat === 'adj' ? 'tag-adj' : 'tag-other';
    const catTagLbl  = catLabels[cat] || T('kotoba.cat.other','Lainnya');

    const mainWord = v.kanji || v.jp || v.kana;
    const reading  = (v.kanji || v.jp) && v.kana && (v.kanji||v.jp) !== v.kana ? v.kana : '';
    const learned  = STATE.learnedCards && STATE.learnedCards.has(learnedKey(v));
    const isFav    = isKotobaFav(v);
    const modeLabel = { belajar:T('kotoba.mode.learn','Belajar'), review:'Review', favorite:T('kotoba.favorite','Favorit'), random:T('kotoba.shuffle2','Acak') };

    // FRONT: kanji/kana, dengan furigana ala <ruby> jika toggle furigana aktif
    let frontMain;
    if (reading && STATE.showFurigana) {
        frontMain = `<ruby>${escHTML(mainWord)}<rt>${escHTML(reading)}</rt></ruby>`;
    } else {
        frontMain = escHTML(mainWord);
    }

    // BACK: contoh kalimat — logika sama dengan Materi (getVocabExample: w.ex → bunpou → placeholder)
    // PENTING: pakai lesson ASLI milik kata ini (v._book/_lesson), bukan lesson yang sedang
    // aktif di tab Materi — sebelumnya ini menyebabkan hampir semua kata di Kotoba tidak
    // pernah menemukan contoh kalimatnya karena bunpou yang dicocokkan salah pelajaran.
    const vocabLesson = (typeof getLessonForVocab === 'function') ? getLessonForVocab(v) : null;
    const exData = (typeof getVocabExample === 'function') ? getVocabExample(v, vocabLesson) : { ex: v.ex||'', ex_romaji: v.ex_romaji||'', ex_id: v.ex_id||'', ex_en: v.ex_en||'' };
    const exIsEmpty = !!(exData && exData.source === 'empty');
    const hasEx = !!(exData && exData.ex);
    const exJpStyle = exIsEmpty ? 'color:var(--text-muted);font-style:italic;font-size:13px' : '';
    const exTranslation = (MNN_I18N.getLang() === 'en' && exData.ex_en) ? exData.ex_en : exData.ex_id;
    const exHtml = hasEx ? `
        <div class="cb-divider"></div>
        <div class="cb-example-wrap">
          <div class="cb-ex-jp" style="${exJpStyle}">${escHTML(exData.ex)}</div>
          ${(exData.ex_romaji && !exIsEmpty) ? `<div class="cb-ex-romaji">${escHTML(exData.ex_romaji)}</div>` : ''}
          ${(exTranslation && !exIsEmpty) ? `<div class="cb-ex-id">${escHTML(exTranslation)}</div>` : ''}
        </div>` : '';

    const html = `
    <div class="kotoba-flash-wrap" style="margin-bottom:12px">
      <!-- Header gaya Quiz: keluar + progres + hitungan; baris mode + lapor -->
      ${qzTopHTML('stopKotobaFlash()', ((idx+1)/total)*100, '<b>'+(idx+1)+'</b>/'+total)}
      <div class="kt-fc-meta">
        <span class="kt-fc-mode">${modeLabel[KOTOBA_STATE.flashMode]||''}</span>
        <button type="button" class="kt-fc-report" onclick="reportKotobaError()" aria-label="Laporkan kesalahan terjemahan" title="Laporkan kesalahan terjemahan">${fcxSvg('flag','none',2)}<span>Lapor</span></button>
      </div>
      <!-- Card -->
      <div class="flashcard-scene" id="kt-flashcard-scene" data-cat="${cat}">
        <div class="flashcard-flipper${flipped?' is-flipped':''}" id="kt-flashcard-flipper" role="button" aria-label="Flashcard — click to flip" tabindex="0" onclick="kotobaFlipCard()">
          <!-- FRONT -->
          <div class="card-face card-front">
            <span class="card-category-tag ${catTagCls}">${catTagLbl}</span>
            <span class="card-known-badge" style="display:${learned?'block':'none'}">${T('kotoba.alreadyLearned','Hafal')}</span>
            <div class="card-kanji-wrap">
              <div class="card-main-text">${frontMain}</div>
            </div>
            <span class="card-hint-mazii">${T('kotoba.tapToFlip','Ketuk untuk membalik')}</span>
          </div>
          <!-- BACK -->
          <div class="card-face card-back">
            <div class="cb-furigana">${escHTML(reading || mainWord)}</div>
            <div class="cb-romaji" style="display:${(v.romaji && STATE.showRomaji)?'block':'none'}">${escHTML(v.romaji||'')}</div>
            <div class="cb-arti-label">${T('kotoba.meaningLabel','ARTI (INDONESIA / INGGRIS)')}</div>
            <div class="cb-arti-id">${escHTML(vocabArti(v)||'—')}</div>
            <div class="cb-arti-en" style="display:${v.en?'block':'none'}">${escHTML(v.en||'')}</div>
            ${exHtml}
          </div>
        </div>
      </div>
      ${fcxHTML({
        prev:'kotobaFlashNav(-1)', next:'kotobaFlashNav(1)',
        tools:[
          {fn:'kotobaFlashShuffle()', ic:'shuffle', label:T('kotoba.shuffle2','Acak'), aria:'Acak kartu'},
          {fn:'kotobaFlashToggleFav()', ic:'save', label:T('fcx.save','Simpan'), aria:'Favorit', on:isFav, id:'kt-btn-star'},
          {fn:'kotobaFlashTTS()', ic:'voice', label:T('fcx.voice','Suara'), aria:'Dengarkan pengucapan'},
          {fn:'kotobaFlashQuickReview()', ic:'review', label:T('fcx.review','Review'), aria:'Review unlearned cards'}
        ],
        learn:{fn:'kotobaFlashToggleLearned()', on:learned, id:'kt-btn-learned'}
      })}
    </div>`;
    renderKotobaFlashPanel(html);
}

// ═══════════════════════════════════════════════════════════
//  Laporkan Kesalahan Terjemahan (Kotoba flashcard)
//  User bisa laporkan kalau arti/kalimat contoh terlihat salah.
//  Laporan masuk ke Firestore collection "vocabReports" —
//  bisa direview & diperbaiki lewat Admin Center.
// ═══════════════════════════════════════════════════════════
function reportKotobaError() {
    const pool = KOTOBA_STATE.flashPool;
    const v = pool && pool[KOTOBA_STATE.flashIdx];
    if (!v) return;

    const mainWord = v.kanji || v.jp || v.kana;

    const overlay = document.createElement('div');
    overlay.id = 'report-error-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);backdrop-filter:blur(3px);padding:20px;box-sizing:border-box';
    overlay.innerHTML = `
      <div style="width:100%;max-width:360px;background:var(--bg-elevated);border:1px solid var(--border-strong);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:12px;color:var(--text-primary);font-family:'DM Sans',sans-serif">
        <div style="font-weight:700;font-size:15px;display:flex;align-items:center;gap:6px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg> ${T('report.title','Laporkan Kesalahan')}</div>
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:13px">
          <div style="font-weight:700">${escHTML(mainWord)} <span style="font-weight:400;color:var(--text-muted)">(${escHTML(v.kana||'')})</span></div>
          <div style="color:var(--text-secondary);margin-top:2px">${T('report.current','Arti sekarang:')} <strong>${escHTML((typeof vocabArti === 'function' ? vocabArti(v) : v.arti)||'—')}</strong></div>
        </div>
        <textarea id="report-error-note" placeholder="${T('report.note','Jelaskan apa yang salah (opsional) — misal: seharusnya artinya apa')}" style="width:100%;min-height:70px;border-radius:12px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-primary);padding:10px;font-size:13px;font-family:inherit;box-sizing:border-box;resize:vertical"></textarea>
        <div style="display:flex;gap:8px">
          <button onclick="document.getElementById('report-error-modal').remove()" style="flex:1;padding:11px;border-radius:12px;border:1px solid var(--border);background:transparent;color:var(--text-secondary);font-weight:600;font-size:13px;cursor:pointer">${T('ui.cancel','Batal')}</button>
          <button id=\"report-error-submit\" onclick="_submitKotobaReport()" style="flex:1;padding:11px;border-radius:12px;border:none;background:var(--mnn-red);color:#fff;font-weight:700;font-size:13px;cursor:pointer"> ${T('report.send','Kirim Laporan')}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
}

async function _submitKotobaReport() {
    const pool = KOTOBA_STATE.flashPool;
    const v = pool && pool[KOTOBA_STATE.flashIdx];
    const btn = document.getElementById('report-error-submit');
    const noteEl = document.getElementById('report-error-note');
    if (!v || typeof _fbDb === 'undefined') {
        alert(T('report.fail','Gagal mengirim laporan. Coba lagi nanti.'));
        return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Mengirim…'; }

    try {
        await _fbDb.collection('vocabReports').add({
            wordId: v.id || null,
            kanji: v.kanji || v.jp || null,
            kana: v.kana || null,
            romaji: v.romaji || null,
            arti: v.arti || null,
            ex: v.ex || null,
            ex_id: v.ex_id || null,
            note: (noteEl && noteEl.value.trim()) || null,
            reportedBy: (AUTH.user && !AUTH.user.isGuest) ? (AUTH.user.uid || null) : null,
            reportedByEmail: (AUTH.user && !AUTH.user.isGuest) ? (AUTH.user.email || null) : null,
            status: 'open',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });

        const overlay = document.getElementById('report-error-modal');
        if (overlay) {
            overlay.querySelector('div').innerHTML = `
              <div style="text-align:center;padding:10px 0;display:flex;flex-direction:column;gap:8px;align-items:center">
                <div style="color:var(--accent-verb)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:28px;height:28px;display:inline;vertical-align:-2px;flex-shrink:0"><polyline points="20 6 9 17 4 12"/></svg></div>
                <div style="font-weight:700;font-size:14px">${T('report.thanks','Terima kasih!')}</div>
                <div style="font-size:12px;color:var(--text-secondary)">${T('report.sent','Laporan kamu sudah dikirim ke Admin.')}</div>
                <button onclick="document.getElementById('report-error-modal').remove()" style="margin-top:6px;padding:9px 22px;border-radius:12px;border:none;background:var(--mnn-red);color:#fff;font-weight:700;font-size:13px;cursor:pointer">${T('report.close','Tutup')}</button>
              </div>`;
        }
    } catch (err) {
        console.error('[_submitKotobaReport] Error:', err);
        alert(T('report.fail','Gagal mengirim laporan. Coba lagi nanti.'));
        if (btn) { btn.disabled = false; btn.textContent = T('report.send','Kirim Laporan'); }
    }
}

function renderKotobaFlashPanel(html) {
    const el = document.getElementById('kotoba-flash-panel');
    if (el) el.innerHTML = html;
}

// Balik kartu — toggle class langsung (animasi flip), tanpa render ulang seluruh panel
function kotobaFlipCard() {
    KOTOBA_STATE.flashFlipped = !KOTOBA_STATE.flashFlipped;
    const flipper = document.getElementById('kt-flashcard-flipper');
    if (flipper) flipper.classList.toggle('is-flipped', KOTOBA_STATE.flashFlipped);
}

// Navigasi prev (-1) / next (+1) — siklik
function kotobaFlashNav(dir) {
    const pool = KOTOBA_STATE.flashPool;
    if (!pool.length) return;
    KOTOBA_STATE.flashIdx = (KOTOBA_STATE.flashIdx + dir + pool.length) % pool.length;
    KOTOBA_STATE.flashFlipped = false;
    renderKotobaFlash();
}

// Acak ulang urutan kartu pada pool aktif
function kotobaFlashShuffle() {
    if (!KOTOBA_STATE.flashPool.length) return;
    KOTOBA_STATE.flashPool = shuffleArr(KOTOBA_STATE.flashPool);
    KOTOBA_STATE.flashIdx = 0;
    KOTOBA_STATE.flashFlipped = false;
    renderKotobaFlash();
}

// Tandai / batalkan status hafal untuk kartu aktif
function kotobaFlashToggleLearned() {
    const v = KOTOBA_STATE.flashPool[KOTOBA_STATE.flashIdx];
    if (!v) return;
    const k = learnedKey(v);
    if (!STATE.learnedCards) STATE.learnedCards = new Set();
    if (STATE.learnedCards.has(k)) STATE.learnedCards.delete(k);
    else STATE.learnedCards.add(k);
    STATE.save();
    if (typeof updateProgressRing === 'function') updateProgressRing();
    if (typeof renderChapterListHome === 'function') renderChapterListHome();
    renderKotobaFlash();
}

// Toggle favorit untuk kartu aktif
function kotobaFlashToggleFav() {
    const v = KOTOBA_STATE.flashPool[KOTOBA_STATE.flashIdx];
    if (!v) return;
    toggleKotobaFav({ id: v._id || v.id, jp: v.jp || v.kanji, kana: v.kana, arti: v.arti });
    renderKotobaFlash();
}

// Baca kartu aktif dengan Web Speech API (ja-JP)
function kotobaFlashTTS() {
    const v = KOTOBA_STATE.flashPool[KOTOBA_STATE.flashIdx];
    if (!v) return;
    // [FIX TTS] Selalu gunakan kana supaya bacaan benar (kanji bisa multi-reading)
    const text = v.kana || v.kanji || v.jp || '';
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = 'ja-JP';
    utt.rate = 0.85;
    window.speechSynthesis.speak(utt);
}

// Lompat ke kartu yang belum hafal secara acak (dalam pool aktif)
function kotobaFlashQuickReview() {
    const pool = KOTOBA_STATE.flashPool;
    if (!pool.length) return;
    const unlearned = pool.map((w, i) => ({ w, i }))
        .filter(({ w }) => !(STATE.learnedCards && STATE.learnedCards.has(learnedKey(w))));
    if (!unlearned.length) { alert(T('kotoba.allLearnedAlert','Semua kartu sudah hafal!')); return; }
    const pick = unlearned[Math.floor(Math.random() * unlearned.length)];
    KOTOBA_STATE.flashIdx = pick.i;
    KOTOBA_STATE.flashFlipped = false;
    renderKotobaFlash();
}

// ── Init ──────────────────────────────────────────────
function initKotobaPage() {
    // Load master data (async, non-blocking)
    if (!window.MASTER_KOTOBA_READY) {
        loadMasterKotoba().then(() => renderKotobaPage());
    }
    renderKotobaPage();

    // FIX v2.6.5 (revised): IME-aware search with debounce for Android Gboard
    // Android does not reliably fire compositionstart, so guard-based approach fails.
    // Strategy: debounce input 200ms + immediate fire on compositionend.
    const _ks = document.getElementById('kotoba-search');
    if (_ks && !_ks._imeFixed) {
        _ks._imeFixed = true;
        let _ksTimer = null;
        _ks.addEventListener('compositionend', () => {
            clearTimeout(_ksTimer);
            // Small delay so input value is fully updated before reading
            setTimeout(renderKotobaPage, 30);
        });
        _ks.addEventListener('input', () => {
            clearTimeout(_ksTimer);
            _ksTimer = setTimeout(renderKotobaPage, 200);
        });
    }
}


function navigateTo(page, opts) {
    if (page === 'dokkai' && window.MNN_EDITION_FLAGS && !window.MNN_EDITION_FLAGS.showDokkai) return;
    opts = opts || {};
    // ── BACK BUTTON FIX: daftarkan page ke browser/PWA history ──
    // Tanpa ini, tombol back Android akan langsung keluar dari PWA
    // karena tiap ganti page cuma toggle class, gak nambah history entry.
    // fromPopstate=true berarti navigasi ini DIPICU oleh tombol back,
    // jadi jangan push state baru lagi (biar gak dobel/nyangkut).
    if (!opts.fromPopstate) {
        try {
            if (page !== STATE.currentPage || !history.state) {
                history.pushState({ mnnPage: page }, '', location.href);
            }
        } catch (e) {}
    }
    STATE.currentPage = page;
    document.querySelectorAll('.page').forEach(p => {
        p.classList.toggle('active', p.id === 'page-' + page);
    });

    document.querySelectorAll('.nav-item').forEach(n => {
        n.classList.toggle('active', n.dataset.page === page);
    });
    { const _c = document.getElementById('btn-premium-top'); if (_c) _c.classList.toggle('on', page === 'premium'); }
    // [FIX delay] Heavy content-population work for each tab used to run
    // synchronously right here, in the SAME click handler as the panel-switch
    // class toggle above — so the browser couldn't paint the tab switch itself
    // until all that rendering finished, which is exactly what showed up as
    // "delay pindah panel" (worst on Materi: 4 render calls, one of them
    // duplicated). Deferring one frame lets the panel switch paint first;
    // content fills in ~16ms later, imperceptible, but input never blocks.
    requestAnimationFrame(() => {
        if (STATE.currentPage !== page) return; // user already navigated elsewhere
        if (page === 'premium') { try { renderPremiumPage(); } catch (e) { console.warn('[PREMIUM_PAGE]', e); } }
        if (page === 'materi') {
            // ── ACCESS CONTROL: pastikan lesson aktif tidak premium ──
            const _materiLessons = getLessons(STATE.activeBook);
            const _activeLessonId = _materiLessons[STATE.currentLesson]?.id;
            if (_activeLessonId && !canAccess('lesson', _activeLessonId)) {
                STATE.currentLesson = 0;
                STATE.currentCard = 0;
            }
            renderFlashcard();
            // [FIX] renderVocabList() dihapus dari sini — switchSubTab() di bawah
            // sudah nge-render vocab list kalau sub-tab aktifnya 'kosakata'. Sebelumnya
            // ini render 2x tiap buka Materi pas lagi di tab Kosakata (dan render
            // sia-sia kalau bukan di tab itu — hasilnya gak kelihatan sama sekali).
            renderChapterPicker();
            renderBookPicker();
            switchSubTab(STATE.currentTab);
        }
        if (page === 'dashboard') {
            renderChapterListHome();
            updateProgressRing();
            updateRoadmapMenuCard();
            const greetEl = document.getElementById('dashboard-greeting-sub');
            if (greetEl && AUTH.isLoggedIn()) {
                const h = new Date().getHours();
                const sapaan = h < 11 ? 'おはよう' : h < 15 ? 'こんにちは' : h < 18 ? 'こんにちは' : 'こんばんは';
                greetEl.textContent = sapaan + '、' + ((AUTH.user.isGuest && AUTH.user.name === 'Tamu') ? T('profile.guestName','Tamu') : AUTH.user.name) + '！ ' + T('dash.greetSuffix','Selamat belajar');
            }
        }
        if (page === 'quiz') {
            initQuizPage();
        }
        if (page === 'kana') {
            updateKanaStats();
        }
        if (page === 'kotoba') {
            // initKotobaPage calls renderKotobaPage which has gate inside
            initKotobaPage();
        }
    }); // end requestAnimationFrame — see [FIX delay] note above
    // v2.5 new pages
    if (page === 'roadmap') {
        if (typeof ROADMAP_MODULE !== 'undefined') setTimeout(ROADMAP_MODULE.render, 50);
    }
    if (page === 'stats') {
        if (typeof STATS_MODULE !== 'undefined') setTimeout(STATS_MODULE.renderPage, 50);
    }
    if (page === 'review') {
        if (typeof REVIEW_QUEUE !== 'undefined') setTimeout(REVIEW_QUEUE.renderList, 50);
    }
    // ── Josuushi (Satuan Bilangan) ──
    if (page === 'josuushi') {
        if (typeof JOSUUSHI_MODULE !== 'undefined') setTimeout(JOSUUSHI_MODULE.init, 50);
    }
    // ── Dokkai (Latihan Membaca Mandiri) ──
    if (page === 'dokkai') {
        if (typeof DOKKAI_MODULE !== 'undefined') setTimeout(DOKKAI_MODULE.init, 50);
    }
}

// ═══════════════════════════════════════════════════════════
// ✏️ RENSHU — Latihan Module
// ═══════════════════════════════════════════════════════════

// ── localStorage helper ─────────────────────────────────
function renshuKey(mode) {
    return 'mnn_renshu_' + STATE.activeBook + '_' + STATE.currentLesson + '_' + mode;
}
function renshuSaveBest(mode, score, total) {
    try {
        const k = renshuKey(mode);
        const prev = JSON.parse(localStorage.getItem(k) || 'null');
        const pct  = total ? Math.round((score / total) * 100) : 0;
        if (!prev || pct > prev.pct) {
            localStorage.setItem(k, JSON.stringify({ score, total, pct }));
            // [CLOUD_SAVE v3.0] sync renshu score ke Firestore
            try { if (window.PROGRESS_SYNC) window.PROGRESS_SYNC.push(); } catch(e) {}
        }
    } catch(e) {}
}
function renshuGetBest(mode) {
    try {
        return JSON.parse(localStorage.getItem(renshuKey(mode)) || 'null');
    } catch(e) { return null; }
}

// ── Utility ─────────────────────────────────────────────
function renshuShuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ── Home: pilih mode ─────────────────────────────────────
function renderRenshuHome() {
    const panel = document.getElementById('renshu-panel');
    if (!panel) return;
    const lesson = getCurrentLesson();
    if (!lesson) return;

    // ── PREMIUM GATE ──
    if (isLessonLocked(lesson.id)) {
        panel.innerHTML = renderPremiumGateHTML(
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg> Renshū',
            T('gate.renshu','Latihan interaktif untuk bab ini tersedia di Premium.\nUpgrade untuk akses semua mode latihan.')
        );
        return;
    }

    // Determine available modes based on lesson content
    const hasBunpou  = lesson.bunpou && lesson.bunpou.length > 0;
    const hasVocab   = lesson.vocab && lesson.vocab.length >= 3;
    const hasVerbs   = lesson.vocab.some(v => v.cat === 'verb' || (v.arti && (v.arti.includes('ます') || v.arti.includes('kan') || v.romaji?.endsWith('masu'))));
    const isEarlyLes = lesson.id <= 5;

    // Build mode list dynamically per chapter
    const isEn = MNN_I18N.getLang() === 'en';
    const modes = isEn ? [
        { id:'partikel', icon:'kana:は', title:'Guess the Particle',
          desc: hasBunpou ? `Choose the particle for ${lesson.vocab.length} example sentences on ${lessonTopic(lesson)}` : 'Choose the correct particle in the sentence',
          available: hasBunpou },
        { id:'susun',    icon:'list', title:'Arrange the Sentence',
          desc: hasBunpou ? `Arrange words from the pattern ${bunpouTitleDisp(lesson.bunpou[0]).slice(0,20)}…` : 'Arrange scrambled words into a sentence',
          available: hasBunpou },
        { id:'isi',      icon:'edit', title:'Fill in the Blank',
          desc: `Type the translation for ${lesson.vocab.length} vocab words from ${lessonTitle(lesson)}`,
          available: hasVocab },
        { id:'vocab',    icon:'repeat', title:'English → Japanese',
          desc: `Translate ${Math.min(10,lesson.vocab.length)} randomly picked words into Japanese`,
          available: hasVocab },
        { id:'matching', icon:'link', title:'Match the Words',
          desc: `Match ${Math.min(8,lesson.vocab.length)} Japanese words with their meanings`,
          available: hasVocab && lesson.vocab.length >= 4 },
        { id:'soal',     icon:'helpCircle', title:'Multiple Choice Quiz',
          desc: `Random multiple-choice questions from ${lesson.vocab.length} vocab words on ${lessonTopic(lesson)}`,
          available: hasVocab && lesson.vocab.length >= 4 },
    ] : [
        { id:'partikel', icon:'kana:は', title:'Tebak Partikel',
          desc: hasBunpou ? `Pilih partikel untuk ${lesson.vocab.length} contoh kalimat ${lesson.topic}` : 'Pilih partikel yang tepat dalam kalimat',
          available: hasBunpou },
        { id:'susun',    icon:'list', title:'Susun Kalimat',
          desc: hasBunpou ? `Rangkai kata dari pola ${lesson.bunpou[0]?.title?.slice(0,20)}…` : 'Susun kata acak menjadi kalimat',
          available: hasBunpou },
        { id:'isi',      icon:'edit', title:'Isi Kalimat',
          desc: `Ketik terjemahan ${lesson.vocab.length} kata kosakata ${lesson.title}`,
          available: hasVocab },
        { id:'vocab',    icon:'repeat', title:'Indonesia → Jepang',
          desc: `Terjemahkan ${Math.min(10,lesson.vocab.length)} kata pilihan acak ke Jepang`,
          available: hasVocab },
        { id:'matching', icon:'link', title:'Pasangkan Kata',
          desc: `Cocokkan ${Math.min(8,lesson.vocab.length)} kata Jepang dengan artinya`,
          available: hasVocab && lesson.vocab.length >= 4 },
        { id:'soal',     icon:'helpCircle', title:'Kuis Pilihan Ganda',
          desc: `Soal pilihan ganda acak dari ${lesson.vocab.length} kosakata ${lesson.topic}`,
          available: hasVocab && lesson.vocab.length >= 4 },
    ];

    const availableModes = modes.filter(m => m.available);

    panel.innerHTML = `
      <div style="margin-bottom:16px">
        <p class="section-label" style="margin-bottom:4px">${T('renshu.interactive','Latihan Interaktif')}</p>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <h3 style="font-size:17px;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:7px">${icon('edit',18)} Renshū — ${escHTML(lessonTitle(lesson))}</h3>
        </div>
        <p style="font-size:12px;color:var(--text-muted);margin-top:3px">
          ${lessonTopic(lesson)} · ${lesson.vocab.length} ${T('renshu.vocabCount','kosakata')} · ${(lesson.bunpou||[]).length} ${T('renshu.grammarCount','pola grammar')}
        </p>
      </div>
      <div class="renshu-modes">
        ${availableModes.map(m => {
            const best = renshuGetBest(m.id);
            const iconHtml = m.icon.startsWith('kana:')
                ? `<span style="font-family:'Noto Sans JP',sans-serif;font-weight:800;font-size:22px;line-height:1">${m.icon.slice(5)}</span>`
                : icon(m.icon, 22);
            return `<button class="renshu-mode-btn" onclick="renshuStart('${m.id}')">
              <span class="renshu-mode-icon renshu-mode-icon-${m.id}">${iconHtml}</span>
              <div class="renshu-mode-info">
                <div class="renshu-mode-title">${m.title}</div>
                <div class="renshu-mode-desc">${escHTML(m.desc)}</div>
                ${best ? `<div style="margin-top:5px"><span class="renshu-best-score"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg> Terbaik: ${best.score}/${best.total} (${best.pct}%)</span></div>` : ''}
              </div>
              <span class="renshu-mode-arrow">›</span>
            </button>`;
        }).join('')}
      </div>`;
}

// ── Dispatcher ──────────────────────────────────────────
function renshuStart(mode) {
    const isMatching = mode === 'matching';
    const options = isMatching ? [4, 6, 8, 10] : [5, 10, 15, 20];
    showCountPicker(options, (count) => window._renshuStartMode(mode, count));
}

// [v3.6.3 / v3.7.1] Picker jumlah soal GENERIC — dipakai Renshu, Quiz Kosakata, dan Kanji Tes.
// "Semua" pakai angka besar (999), tiap fungsi start udah otomatis Math.min() ke jumlah
// soal yang tersedia, jadi aman gak akan error walau pool-nya lebih kecil dari itu.
function showCountPicker(options, onPick) {
    const overlay = document.getElementById('renshu-count-overlay');
    if (!overlay) { onPick(null); return; } // fallback kalau markup belum ke-load
    window._countPickerOnPick = onPick;
    overlay.querySelector('.renshu-count-grid').innerHTML = options.map(n =>
        `<button class="renshu-count-opt" onclick="_countPickerConfirm(${n})">${TF('ui.nQuestions','{n} Soal',{n:n})}</button>`
    ).join('') + `<button class="renshu-count-opt renshu-count-opt-all" onclick="_countPickerConfirm(999)">${T('ui.allQuestions','Semua')}</button>`;
    overlay.classList.add('open');
    try { history.pushState({ mnnOverlay: 'renshu-count' }, '', location.href); } catch(e) {}
}
window.closeRenshuCountPicker = () => {
    const overlay = document.getElementById('renshu-count-overlay');
    if (overlay) overlay.classList.remove('open');
};
window._countPickerConfirm = (count) => {
    closeRenshuCountPicker();
    if (typeof window._countPickerOnPick === 'function') window._countPickerOnPick(count);
};
window._renshuStartMode = (mode, count) => {
    if (mode === 'partikel')      startRenshuPartikel(count);
    else if (mode === 'susun')    startRenshuSusun(count);
    else if (mode === 'isi')      startRenshuIsi(count);
    else if (mode === 'vocab')    startRenshuVocab(count);
    else if (mode === 'matching') startRenshuMatching(count);
    else if (mode === 'soal')     startRenshuSoal(count);
};

// ════════════════════════════════════════════════════════
// LATIHAN 4 — KOSAKATA → JEPANG (Indonesia ke Jepang)
// ════════════════════════════════════════════════════════
function startRenshuVocab(count) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const vocab = lesson.vocab.filter(v => v.kana && v.romaji && v.arti);
    if (!vocab.length) {
        document.getElementById('renshu-panel').innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
          </div>
          <div class="empty-state"><div class="empty-state-icon">${icon('bookOpen')}</div>
          <div class="empty-state-text">${T('renshu.noVocabLesson','Tidak ada kosakata di pelajaran ini.')}</div></div>`;
        return;
    }

    const deck = renshuShuffle(vocab).slice(0, Math.min(count || 10, vocab.length)).map(v => ({
        q: vocabArti(v),
        answer: v.kana,
        romaji: v.romaji,
        kanji: v.kanji || '',
        hint: `${T('renshu.hintJp','ヒント')}: ${v.romaji}`,
        tr: ''
    }));

    let idx = 0, score = 0, checked = false, currentInput = '';
    const total = deck.length;
    const panel = document.getElementById('renshu-panel');

    const render = () => {
        if (idx >= total) { renderRenshuResult('vocab', score, total, startRenshuVocab); return; }
        const q = deck[idx];
        checked = false; currentInput = '';
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> ${T('renshu.vocabJpTitle','Kosakata → Jepang')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${T('renshu.questionOf','Soal')} ${idx+1} ${T('renshu.ofWord','dari')} ${total}</span>
              <span class="renshu-score-badge">${score} / ${total}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(idx/total)*100}%"></div>
            </div>
          </div>
          <div class="renshu-question-card">
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:.08em">${T('renshu.wordIn','Kata dalam Bahasa Indonesia:')}</div>
            <div style="font-size:28px;font-weight:800;color:var(--text-primary);text-align:center;line-height:1.3">${escHTML(q.q)}</div>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px">${T('renshu.typeIn','Ketik dalam romaji atau kana:')}</div>
          <input class="renshu-fill-input" id="rv-input"
            placeholder="${T('kana.typeRomaji','Ketik romaji...')}"
            autocomplete="off" autocapitalize="off" inputmode="text"
            oninput="rvOnInput(this.value)"
            onkeydown="if(event.key==='Enter'&&!checked)rvCheck()" />
          ${q.hint ? `<div class="hint-eye-wrap"><button class="hint-eye-btn" id="hint-eye-btn" onclick="toggleDrillHint()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg> ${T('renshu.showHint','Lihat Hint')}</button><div class="hint-text" id="drill-hint-text" style="display:none">${escHTML(q.hint)}</div></div>` : ''}
          <div class="ri-answer-hint" id="rv-answer-hint"></div>
          <button class="btn-primary-full" id="rv-btn" onclick="rvCheck()">${T('renshu.checkAnswer','Cek Jawaban')}</button>`;
        document.getElementById('rv-input')?.focus();
    };

    window.rvOnInput = (v) => { currentInput = v; };
    window.rvCheck = () => {
        if (checked) { idx++; render(); return; }
        const q = deck[idx];
        const inp = document.getElementById('rv-input');
        const val = inp ? inp.value.trim() : currentInput.trim();
        const correctKana   = normalizeAnswer(q.answer);
        const correctRomaji = normalizeAnswer(q.romaji);
        const correctKanji  = normalizeAnswer(q.kanji);
        const userVal       = normalizeAnswer(val);
        const isRight = userVal === correctKana ||
                        (correctRomaji && userVal === correctRomaji) ||
                        (correctKanji && correctKanji.length > 0 && userVal === correctKanji);
        checked = true;
        if (isRight) score++;
        if (inp) {
            inp.readOnly = true;
            inp.className = 'renshu-fill-input ' + (isRight ? 'is-correct' : 'is-wrong');
        }
        const ansHint = document.getElementById('rv-answer-hint');
        if (ansHint) {
            ansHint.className = 'ri-answer-hint ' + (isRight ? 'correct' : 'wrong');
            if (isRight) {
                ansHint.textContent = `${T('kana.correct','Benar!')} ${q.answer}${q.romaji ? ' (' + q.romaji + ')' : ''}`;
            } else {
                ansHint.innerHTML = `${T('renshu.correctAnswerIs','Jawaban yang benar:')}<br><span style="font-family:'Noto Sans JP',sans-serif;font-size:18px">${escHTML(q.answer)}</span>${q.romaji ? `<br><span style="font-size:12px;opacity:.8">(${escHTML(q.romaji)})</span>` : ''}`;
            }
        }
        const btn = document.getElementById('rv-btn');
        if (btn) btn.textContent = idx + 1 >= total ? T('renshu.seeResult','Lihat Hasil →') : T('renshu.nextQuestion','Soal Berikutnya →');
    };
    render();
}

// ════════════════════════════════════════════════════════
// LATIHAN 1 — TEBAK PARTIKEL (Cumulative + Multi-blank)
// ════════════════════════════════════════════════════════

// Semua partikel yang diperkenalkan per bab (kumulatif)
const PARTICLE_BY_LESSON = {
    1:  ['は','も','の'],
    2:  ['は','も','の'],
    3:  ['は','も','の','が'],
    4:  ['は','も','の','が','に','と','から','まで'],
    5:  ['は','も','の','が','に','と','から','まで','へ','で'],
    6:  ['は','も','の','が','に','と','から','まで','へ','で','を'],
    7:  ['は','も','の','が','に','と','から','まで','へ','で','を'],
    8:  ['は','も','の','が','に','と','から','まで','へ','で','を','が'],
    default: ['は','が','を','に','で','と','へ','も','の','から','まで'],
};

function getActiveParticles(lessonId) {
    const maxId = Math.min(lessonId, 8);
    let set = new Set();
    for (let i = 1; i <= maxId; i++) {
        const arr = PARTICLE_BY_LESSON[i] || PARTICLE_BY_LESSON.default;
        arr.forEach(p => set.add(p));
    }
    return [...set];
}

// Extract partikel questions from a single lesson's bunpou
function extractPartikelFromLesson(lesson, activeParticles) {
    const questions = [];
    const PARTICLES = activeParticles;
    (lesson.bunpou || []).forEach(b => {
        const bText = (typeof bunpouText === 'function' ? bunpouText(b) : null) || b.p || '';
        const lines = bText.split('\n');
        lines.forEach(line => {
            const marker = line.match(/^(?:例文?[:：]|Contoh[:：]|Example[:：])\s*/);
            if (!marker) return;
            let jp = line.replace(marker[0],'').split('。')[0].trim();
            // Remove translation in parens
            const trm = jp.match(/[（(]([^)）]+)[)）]/);
            const tr = trm ? trm[1] : '';
            jp = jp.replace(/[（(][^)）]*[)）]/g,'').trim();
            if (!jp || jp.length < 4) return;

            // Find ALL particles in sentence
            const found = [];
            PARTICLES.forEach(p => {
                let pos = 0;
                while (true) {
                    const i = jp.indexOf(p, pos);
                    if (i < 1) break;
                    found.push({ p, i });
                    pos = i + p.length;
                }
            });
            if (!found.length) return;

            // Single blank question
            found.forEach(({p, i}) => {
                const before = jp.slice(0, i);
                const after  = jp.slice(i + p.length);
                if (!before.trim()) return;
                const wrong = renshuShuffle(PARTICLES.filter(x => x !== p)).slice(0, 3);
                questions.push({
                    type: 'single',
                    before, answer: p, after,
                    opts: renshuShuffle([p, ...wrong]),
                    full: jp, translation: tr,
                    lessonTitle: lessonTitle(lesson)
                });
            });

            // Double blank question (if sentence has 2+ particles, lessonId >= 5)
            if (found.length >= 2 && lesson.id >= 5) {
                const [a, b2] = found.slice(0, 2);
                const seg1before = jp.slice(0, a.i);
                const seg1after  = jp.slice(a.i + a.p.length, b2.i);
                const seg2after  = jp.slice(b2.i + b2.p.length);
                if (seg1before.trim() && seg1after.trim()) {
                    const wrongA = renshuShuffle(PARTICLES.filter(x => x !== a.p)).slice(0,3);
                    const wrongB = renshuShuffle(PARTICLES.filter(x => x !== b2.p)).slice(0,3);
                    questions.push({
                        type: 'double',
                        seg1before, seg1after, seg2after,
                        answer1: a.p, answer2: b2.p,
                        opts1: renshuShuffle([a.p, ...wrongA]),
                        opts2: renshuShuffle([b2.p, ...wrongB]),
                        full: jp, translation: tr,
                        lessonTitle: lessonTitle(lesson)
                    });
                }
            }
        });
    });
    return questions;
}

function startRenshuPartikel(count) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const panel = document.getElementById('renshu-panel');
    const targetTotal = count || 8;
    const isEn = MNN_I18N.getLang() === 'en';

    const lessons = getLessons(STATE.activeBook);
    const currentIdx = STATE.currentLesson;
    const activeParticles = getActiveParticles(lesson.id);

    // Collect from current + previous chapters (cumulative)
    // More past chapters = more variety. Always include current chapter.
    const allQuestions = [];
    const lookback = Math.min(currentIdx, lesson.id >= 8 ? 5 : lesson.id >= 5 ? 3 : 1);
    for (let i = Math.max(0, currentIdx - lookback); i <= currentIdx; i++) {
        const l = lessons[i];
        if (!l) continue;
        const qs = extractPartikelFromLesson(l, activeParticles);
        // Tag with weight: current lesson gets 2x chance
        qs.forEach(q => {
            allQuestions.push(q);
            if (i === currentIdx) allQuestions.push(q); // duplicate for weight
        });
    }

    // Fallback: vocab-based sentences if not enough
    if (allQuestions.length < 4) {
        const verbs = lesson.vocab.filter(v => v.cat === 'verb' || v.arti.includes('pergi') || v.arti.includes('makan') || v.arti.includes('minum'));
        const nouns  = lesson.vocab.filter(v => !verbs.includes(v));
        // [v3.6.3] Pool diperluas ngikutin jumlah soal yang diminta user (dulu dipatok 8)
        nouns.slice(0, Math.max(nouns.length, targetTotal)).forEach(v => {
            const word = v.kanji || v.kana;
            if (!word) return;
            const meaning = vocabArti(v);
            // Sentence patterns based on lesson id
            const patterns = isEn ? (lesson.id <= 3
                ? [{ before: word, answer:'は', after:'なんですか', tr:`What is ${meaning}?` }]
                : lesson.id <= 5
                ? [
                    { before: word, answer:'は', after:'なんですか', tr:`What is ${meaning}?` },
                    { before: '学校', answer:'に', after:`${word}があります`, tr:`There is ${meaning} at school` },
                  ]
                : [
                    { before: word, answer:'を', after:'みます', tr:`Looking at ${meaning}` },
                    { before: '友達', answer:'と', after:`${word}を買います`, tr:`Buying ${meaning} with a friend` },
                    { before: word, answer:'が', after:'ほしいです', tr:`Want ${meaning}` },
                  ]) : (lesson.id <= 3
                ? [{ before: word, answer:'は', after:'なんですか', tr:`${v.arti} itu apa?` }]
                : lesson.id <= 5
                ? [
                    { before: word, answer:'は', after:'なんですか', tr:`${v.arti} itu apa?` },
                    { before: '学校', answer:'に', after:`${word}があります`, tr:`Di sekolah ada ${v.arti}` },
                  ]
                : [
                    { before: word, answer:'を', after:'みます', tr:`Melihat ${v.arti}` },
                    { before: '友達', answer:'と', after:`${word}を買います`, tr:`Membeli ${v.arti} bersama teman` },
                    { before: word, answer:'が', after:'ほしいです', tr:`Ingin ${v.arti}` },
                  ]);
            patterns.forEach(pat => {
                const wrong = renshuShuffle(activeParticles.filter(x => x !== pat.answer)).slice(0,3);
                allQuestions.push({
                    type: 'single',
                    before: pat.before, answer: pat.answer, after: pat.after,
                    opts: renshuShuffle([pat.answer, ...wrong]),
                    full: pat.before + pat.answer + pat.after,
                    translation: pat.tr,
                    lessonTitle: lessonTitle(lesson)
                });
            });
        });
    }

    if (!allQuestions.length) {
        panel.innerHTML = `<div class="renshu-back-row"><button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button></div>
          <div class="empty-state"><div class="empty-state-icon">${icon('bookOpen')}</div><div class="empty-state-text">${T('renshu.noExampleBunpou','Belum ada contoh kalimat bunpou di pelajaran ini.')}</div></div>`;
        return;
    }

    // Mix: ~75% single, ~25% double (if available), proporsional ke targetTotal
    const singles = allQuestions.filter(q => q.type === 'single');
    const doubles = allQuestions.filter(q => q.type === 'double');
    const doubleCount = (doubles.length && lesson.id >= 5) ? Math.min(Math.ceil(targetTotal * 0.25), doubles.length) : 0;
    const singleCount = Math.min(targetTotal - doubleCount, singles.length);
    let deck = renshuShuffle(singles).slice(0, singleCount);
    if (doubleCount > 0) {
        deck = renshuShuffle([...deck, ...renshuShuffle(doubles).slice(0, doubleCount)]);
    }
    deck = deck.slice(0, Math.min(targetTotal, deck.length));

    runRenshuPartikel(deck);
}

function extractTranslation(text, jp) {
    const lines = text.split('\n');
    for (const line of lines) {
        if (line.includes(jp)) {
            const m = line.match(/[（(]([^)）]+)[)）]/);
            if (m) return m[1];
        }
    }
    return '';
}

function runRenshuPartikel(deck) {
    let idx = 0, score = 0, answered = false;
    let doubleState = {}; // for double-blank: { sel1, sel2, locked1, locked2 }
    const total = deck.length;
    const panel = document.getElementById('renshu-panel');

    const render = () => {
        if (idx >= total) {
            renderRenshuResult('partikel', score, total, runRenshuPartikel.bind(null, renshuShuffle(deck)));
            return;
        }
        const q = deck[idx];
        answered = false;
        doubleState = { sel1: null, sel2: null, locked: false };

        if (q.type === 'double') {
            renderDoubleBlank(q);
        } else {
            renderSingleBlank(q);
        }
    };

    function renderSingleBlank(q) {
        const _fp = STATE.showFurigana
            ? furiSplitHTML(q.before + q.answer + q.after, [q.before.length, q.before.length + q.answer.length])
            : [escHTML(q.before), '', escHTML(q.after)];
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> ${T('renshu.partikelTitle','Tebak Partikel')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${T('renshu.questionOf','Soal')} ${idx+1} ${T('common.of','dari')} ${total}</span>
              <span class="renshu-score-badge">${score} / ${total}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(idx/total)*100}%"></div>
            </div>
          </div>
          ${q.lessonTitle ? `<div style="font-size:10px;color:var(--text-muted);margin-bottom:6px;letter-spacing:.06em;text-transform:uppercase">📚 ${escHTML(q.lessonTitle)}</div>` : ''}
          <div class="renshu-question-card">
            <div class="renshu-question-text">
              ${_fp[0]}<span class="renshu-question-blank" id="rq-blank">___</span>${_fp[2]}
            </div>
            ${q.translation ? `<div class="renshu-translation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg> ${escHTML(q.translation)}</div>` : ''}
          </div>
          <div class="renshu-particle-opts" id="rq-opts">
            ${q.opts.map(opt =>
              `<button class="renshu-opt-btn" data-opt="${escAttr(opt)}" onclick="rqAnswer('${escJsAttr(opt)}','${escJsAttr(q.answer)}')">${escHTML(opt)}</button>`
            ).join('')}
          </div>
          <div class="renshu-feedback" id="rq-feedback"></div>
          <button class="btn-primary-full" id="rq-next" style="display:none" onclick="rqNext()">
            ${idx + 1 >= total ? T('renshu.seeResult','Lihat Hasil →') : T('renshu.nextQuestion','Soal Berikutnya →')}
          </button>`;
        answered = false;
    }

    function renderDoubleBlank(q) {
        const ds = doubleState;
        const _l1 = q.seg1before.length, _l2 = _l1 + q.answer1.length, _l3 = _l2 + q.seg1after.length, _l4 = _l3 + q.answer2.length;
        const _fd = STATE.showFurigana
            ? furiSplitHTML(q.seg1before + q.answer1 + q.seg1after + q.answer2 + q.seg2after, [_l1, _l2, _l3, _l4])
            : [escHTML(q.seg1before), '', escHTML(q.seg1after), '', escHTML(q.seg2after)];
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row" style="background:rgba(251,146,60,.1);color:var(--accent-adj);border:1px solid rgba(251,146,60,.2);padding:3px 10px;border-radius:99px;font-size:10px">⚡ ${T('renshu.twoParticle','Dua Partikel')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${T('renshu.questionOf','Soal')} ${idx+1} ${T('renshu.ofWord','dari')} ${total}</span>
              <span class="renshu-score-badge">${score} / ${total}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(idx/total)*100}%"></div>
            </div>
          </div>
          ${q.lessonTitle ? `<div style="font-size:10px;color:var(--text-muted);margin-bottom:6px;letter-spacing:.06em;text-transform:uppercase">📚 ${escHTML(q.lessonTitle)}</div>` : ''}
          <div class="renshu-question-card">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;text-align:center">${T('renshu.pickTwoParticles','Pilih dua partikel yang tepat:')}</div>
            <div class="renshu-question-text">
              ${_fd[0]}<span class="renshu-question-blank${ds.sel1?' filled':''}" id="rq-blank1">${ds.sel1 || '①'}</span>${_fd[2]}<span class="renshu-question-blank${ds.sel2?' filled':''}" id="rq-blank2">${ds.sel2 || '②'}</span>${_fd[4]}
            </div>
            ${q.translation ? `<div class="renshu-translation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg> ${escHTML(q.translation)}</div>` : ''}
          </div>
          ${!ds.sel1 ? `
          <div style="font-size:11px;color:var(--accent-primary);font-weight:700;margin-bottom:6px;text-align:center">① ${T('renshu.pickFirst','Pilih partikel pertama:')}</div>
          <div class="renshu-particle-opts" id="rq-opts1">
            ${q.opts1.map(opt => `<button class="renshu-opt-btn" onclick="rqDouble1('${escJsAttr(opt)}')">${escHTML(opt)}</button>`).join('')}
          </div>` : !ds.sel2 ? `
          <div style="font-size:11px;color:var(--accent-adj);font-weight:700;margin-bottom:6px;text-align:center">② ${T('renshu.pickSecond','Pilih partikel kedua:')}</div>
          <div class="renshu-particle-opts" id="rq-opts2">
            ${q.opts2.map(opt => `<button class="renshu-opt-btn" onclick="rqDouble2('${escJsAttr(opt)}')">${escHTML(opt)}</button>`).join('')}
          </div>` : `
          <div class="renshu-feedback ${(ds.sel1===q.answer1&&ds.sel2===q.answer2)?'correct':'wrong'}" style="display:block" id="rq-double-fb">
            ${(ds.sel1===q.answer1&&ds.sel2===q.answer2)
              ? T('renshu.perfect','Benar! 完璧！')
              : T('renshu.correctIs','Jawaban:') + ` ①「${q.answer1}」②「${q.answer2}」`}
          </div>
          <button class="btn-primary-full" id="rq-next" onclick="rqNext()">
            ${idx + 1 >= total ? T('renshu.seeResult','Lihat Hasil →') : T('renshu.nextQuestion','Soal Berikutnya →')}
          </button>`}`;
    }

    window.rqAnswer = (selected, correct) => {
        if (answered) return;
        answered = true;
        const isRight = selected === correct;
        if (isRight) score++;
        const blank = document.getElementById('rq-blank');
        if (blank) {
            blank.textContent = correct;
            blank.style.color = isRight ? 'var(--accent-verb)' : 'var(--accent-danger)';
            blank.style.borderBottomColor = isRight ? 'var(--accent-verb)' : 'var(--accent-danger)';
        }
        const optsEl = document.getElementById('rq-opts');
        if (optsEl) {
            optsEl.querySelectorAll('.renshu-opt-btn').forEach(btn => {
                btn.onclick = null;
                const txt = btn.textContent.trim();
                if (txt === correct) btn.classList.add(isRight && txt === selected ? 'is-correct' : 'is-reveal');
                else if (txt === selected && !isRight) btn.classList.add('is-wrong');
            });
        }
        const fb = document.getElementById('rq-feedback');
        if (fb) {
            fb.className = 'renshu-feedback ' + (isRight ? 'correct' : 'wrong');
            fb.textContent = isRight ? T('renshu.correctAnswer','Benar! 素晴らしい！') : T('renshu.correctAnswerIs','Jawaban yang benar:') + ` 「${correct}」`;
        }
        playQuizSound(isRight);
        const nextBtn = document.getElementById('rq-next');
        if (nextBtn) nextBtn.style.display = '';
    };

    window.rqDouble1 = (opt) => {
        if (doubleState.sel1) return;
        doubleState.sel1 = opt;
        renderDoubleBlank(deck[idx]);
    };
    window.rqDouble2 = (opt) => {
        if (doubleState.sel2) return;
        doubleState.sel2 = opt;
        const q = deck[idx];
        const isRight = doubleState.sel1 === q.answer1 && opt === q.answer2;
        if (isRight) score++;
        playQuizSound(isRight);
        renderDoubleBlank(q);
    };

    window.rqNext = () => { idx++; render(); };
    render();
}

// ════════════════════════════════════════════════════════
// LATIHAN 2 — SUSUN KALIMAT
// ════════════════════════════════════════════════════════
function startRenshuSusun(count) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const isEn = MNN_I18N.getLang() === 'en';

    const sentences = [];

    // Extract full sentences from bunpou examples
    (lesson.bunpou || []).forEach(b => {
        // [FIX] Dulu cuma cek line.includes('例') — buku 1 (bab 1-25) pakai marker
        // "Contoh:" jadi NGGAK PERNAH kedeteksi sama sekali (0 kalimat, exercise
        // ini efektif mati buat mayoritas pelajaran). Sekarang ngenalin ketiganya:
        // 例:/例文: (bab 26-50), Contoh: (bab 1-25 versi ID), Example: (versi EN).
        const text = (typeof bunpouText === 'function' ? bunpouText(b) : null) || b.p || '';
        const lines = text.split('\n');
        lines.forEach(line => {
            const marker = line.match(/^(?:例文?[:：]|Contoh[:：]|Example[:：])\s*/);
            if (!marker) return;
            const cleaned = line.replace(marker[0], '').trim();
            // Extract Japanese part (before the parenthetical translation)
            const jp = cleaned.replace(/[（(][^)）]*[)）]/g, '').replace(/\[.*?\]/g,'').replace(/^[A-ZＡ-Ｚa-z甲乙]\s*[:：]\s*/, '').trim();
            // Extract translation
            const trm = cleaned.match(/[（(]([^)）]+)[)）]/);
            const tr  = trm ? trm[1] : '';

            if (!jp || jp.length < 6) return;

            // Simple tokenizer: split on は,が,を,に,で,と,へ,も,の,から,まで,です,ます,した,ません
            const tokens = tokenizeJP(jp);
            if (tokens.length >= 3 && tokens.length <= 8) {
                sentences.push({ jp, tokens, tr });
            }
        });
    });

    const deck = renshuShuffle(sentences).slice(0, Math.min(count || 6, sentences.length));

    if (!deck.length) {
        document.getElementById('renshu-panel').innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
          </div>
          <div class="empty-state"><div class="empty-state-icon">${icon('puzzle')}</div>
          <div class="empty-state-text">${T('renshu.noSentences','Belum ada contoh kalimat yang bisa dipecah untuk pelajaran ini.')}</div></div>`;
        return;
    }

    runRenshuSusun(deck);
}

function tokenizeJP(sentence) {
    // Partikel dipotong hanya bila yakin: setelah kanji/katakana, atau setelah kata kana umum
    // (わたし, これ, ここ…). Kopula です/でした/でしょう/ではありません dijaga utuh. Kata kana lain tidak dipecah
    // sembarangan (ともだち, にほん tetap utuh).
    const KANA_WORDS = ['わたし','あなた','かれ','かのじょ','これ','それ','あれ','この','その','あの','ここ','そこ','あそこ','だれ','どれ','なに','なん','どこ','いつ','みなさん','わたしたち'];
    const PART = ['ではありません','ではない','でした','でしょう','です','から','まで','は','が','を','に','で','と','へ','も','の'];
    const isAnchor = c => /[\u4E00-\u9FFF\u30A0-\u30FFー々]/.test(c || '');
    const parts = [];
    const clean = sentence.replace(/。/g,'').trim();
    const re = /[^\s。、？！]+/g; let m;
    while ((m = re.exec(clean)) !== null) {
        const ch = m[0]; let cur = '', i = 0;
        while (i < ch.length) {
            const prev = cur.slice(-1);
            let hit = null;
            if (cur) for (const p of PART) if (ch.startsWith(p, i)) { hit = p; break; }
            const okByKanji = hit && isAnchor(prev);
            const okByWord = hit && (KANA_WORDS.includes(cur) || /(さん|くん|ちゃん|さま)$/.test(cur));
            const okCopula = hit && /^(では|でし|です)/.test(hit) && cur.length > 0 && (isAnchor(prev) || KANA_WORDS.includes(cur) || /[いなあうくすつぬむるえおけせてねへめれ]$/.test(cur) === false);
            if (hit && (okByKanji || okByWord || okCopula)) {
                parts.push(cur); parts.push(hit); cur = ''; i += hit.length;
                if (hit === 'です' && ch[i] === 'か') { parts.push('か'); i++; }
            } else { cur += ch[i]; i++; }
        }
        if (cur) parts.push(cur);
    }
    return parts.filter(p => p && p.trim().length > 0).map(p => p.trim());
}

function runRenshuSusun(deck) {
    let idx = 0, score = 0;
    const total = deck.length;
    const panel = document.getElementById('renshu-panel');
    let userAnswer = [], pool = [];

    const render = () => {
        if (idx >= total) { renderRenshuResult('susun', score, total, runRenshuSusun.bind(null, renshuShuffle(deck))); return; }
        const q = deck[idx];
        pool = renshuShuffle([...q.tokens]);
        userAnswer = [];
        renderSusunUI(q, false);
    };

    function renderSusunUI(q, checked) {
        const _tm = new Map();
        if (STATE.showFurigana) {
            let _c = 0; const _cuts = q.tokens.slice(0,-1).map(t => (_c += t.length));
            furiSplitHTML(q.tokens.join(''), _cuts).forEach((h, k) => { if (!_tm.has(q.tokens[k])) _tm.set(q.tokens[k], h); });
        }
        const _fw = w => STATE.showFurigana ? (_tm.get(w) || addFuriganaToText(w)) : escHTML(w);
        const isRight = checked && userAnswer.join('') === q.tokens.join('');
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77a.98.98 0 0 1 .837-.276c.47.07.802.48.968.925a2.501 2.501 0 1 0 3.214-3.214c-.446-.166-.855-.497-.925-.968a.979.979 0 0 1 .276-.837l1.611-1.611a2.402 2.402 0 0 1 1.704-.706c.617 0 1.234.235 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02z"/></svg> ${T('renshu.susunTitle','Susun Kalimat')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${T('renshu.questionOf','Soal')} ${idx+1} ${T('common.of','dari')} ${total}</span>
              <span class="renshu-score-badge">${score} / ${total}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(idx/total)*100}%"></div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">${T('renshu.susunInstruction','Susun kata-kata berikut menjadi kalimat yang benar:')}</div>
          ${q.tr ? `<div style="background:rgba(var(--accent-t1-rgb),.08);border:1px solid rgba(var(--accent-t1-rgb),.15);border-radius:12px;padding:8px 12px;font-size:13px;color:var(--text-secondary);margin-bottom:10px">💡 ${escHTML(q.tr)}</div>` : ''}
          <div class="renshu-zone-label">${T('renshu.yourAnswer','Jawaban kamu:')}</div>
          <div class="renshu-word-pool answer-zone" id="rs-answer">
            ${userAnswer.map((w,i) =>
              `<div class="renshu-word-chip in-answer" onclick="rsRemoveWord(${i})">${_fw(w)}</div>`
            ).join('')}
          </div>
          <div class="renshu-zone-label" style="margin-top:10px">${T('renshu.availableWords','Kata tersedia:')}</div>
          <div class="renshu-word-pool" id="rs-pool">
            ${pool.map((w,i) =>
              `<div class="renshu-word-chip${userAnswer.includes(w) && !pool.slice(0,i).includes(w) ? ' disabled' : ''}"
                onclick="rsPickWord('${escJsAttr(w)}',${i})">${_fw(w)}</div>`
            ).join('')}
          </div>
          ${checked ? `
            <div class="renshu-feedback ${isRight ? 'correct' : 'wrong'}" style="display:block">
              ${isRight ? T('renshu.correctAnswer','Benar! 素晴らしい！') : T('renshu.correctIs','Jawaban benar:') + ' ' + (STATE.showFurigana ? q.tokens.map(_fw).join(' ') : escHTML(q.tokens.join(' ')))}
            </div>` : ''}
          ${checked
            ? `<button class="btn-primary-full" onclick="rsSusunNext()">
                ${idx + 1 >= total ? T('renshu.seeResult','Lihat Hasil →') : T('renshu.nextQuestion','Soal Berikutnya →')}
               </button>`
            : `<div style="display:flex;gap:8px;margin-top:6px">
                <button class="btn-ghost" onclick="rsClearAnswer()" style="flex:1">↺ ${T('renshu.retry','Ulangi')}</button>
                <button class="btn-primary-full" onclick="rsSusunCheck()" style="flex:2">${T('renshu.checkAnswer','Cek Jawaban')}</button>
               </div>`
          }`;
    }

    window.rsPickWord = (w, poolIdx) => {
        if (userAnswer.filter(x=>x===w).length >= pool.filter(x=>x===w).length) return;
        userAnswer.push(w);
        renderSusunUI(deck[idx], false);
    };
    window.rsRemoveWord = (ansIdx) => {
        userAnswer.splice(ansIdx, 1);
        renderSusunUI(deck[idx], false);
    };
    window.rsClearAnswer = () => {
        userAnswer = [];
        renderSusunUI(deck[idx], false);
    };
    window.rsSusunCheck = () => {
        const q = deck[idx];
        const isRight = userAnswer.join('') === q.tokens.join('');
        if (isRight) score++;
        playQuizSound(isRight);
        renderSusunUI(q, true);
    };
    window.rsSusunNext = () => { idx++; render(); };
    render();
}

// ════════════════════════════════════════════════════════
// LATIHAN 3 — ISI KALIMAT (Fill in the Blank — context-aware per bab)
// ════════════════════════════════════════════════════════
function startRenshuIsi(count) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const panel = document.getElementById('renshu-panel');
    const isEn = MNN_I18N.getLang() === 'en';

    const vocab = lesson.vocab.filter(v => v.kana && v.arti && v.romaji);
    if (vocab.length < 2) {
        panel.innerHTML = `<div class="renshu-back-row"><button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button></div>
          <div class="empty-state"><div class="empty-state-icon">${icon('edit')}</div><div class="empty-state-text">${T('renshu.notEnoughVocab','Tidak ada kosakata cukup untuk pelajaran ini.')}</div></div>`;
        return;
    }

    // Lesson-aware templates: more patterns as lesson progresses.
    // English mode asks for vocabArti(v) as the answer (not the raw Indonesian
    // v.arti) so typed answers are checked against what's actually shown.
    function makeTemplates(v, lessonId) {
        const word = v.kanji || v.kana;
        const meaning = vocabArti(v);
        const base = isEn ? [
            { q: `${meaning} = ___ (Japanese word)`, answer: v.kana, romaji: v.romaji, kanji: v.kanji||'', hint: v.romaji, tr: `Japanese word for "${meaning}"` },
            { q: `What does「${word}」mean in English? (Type the meaning)`, answer: meaning, romaji: meaning, kanji: meaning, hint: null, tr: word },
        ] : [
            { q: `${v.arti} = ___ (bahasa Jepang)`, answer: v.kana, romaji: v.romaji, kanji: v.kanji||'', hint: v.romaji, tr: `Kata Jepang untuk "${v.arti}"` },
            { q: `「${word}」artinya apa dalam Bahasa Indonesia? (Ketik artinya)`, answer: v.arti, romaji: v.arti, kanji: v.arti, hint: null, tr: word },
        ];
        if (lessonId >= 3) base.push(isEn ?
            { q: `The romaji for 「${word}」is ___`, answer: v.romaji, romaji: v.romaji, kanji: v.kanji||'', hint: `First letter: ${v.romaji[0]}`, tr: `Romaji reading of ${word}` } :
            { q: `Romaji dari 「${word}」adalah ___`, answer: v.romaji, romaji: v.romaji, kanji: v.kanji||'', hint: `Huruf pertama: ${v.romaji[0]}`, tr: `Cara baca romaji dari ${word}` }
        );
        if (lessonId >= 5 && v.cat === 'verb') base.push(isEn ?
            { q: `Negative form: 「${word}」= ___ません`, answer: v.kana.replace('ます',''), romaji: v.romaji.replace('masu',''), kanji:'', hint: `Remove ます from ${word}`, tr:`Negative form of ${meaning}` } :
            { q: `Bentuk negatif から 「${word}」 = ___ません`, answer: v.kana.replace('ます',''), romaji: v.romaji.replace('masu',''), kanji:'', hint: `Hapus ます dari ${word}`, tr:`Bentuk negatif ${v.arti}` }
        );
        if (lessonId >= 6) {
            const bunpouSample = lesson.bunpou && lesson.bunpou[0];
            if (bunpouSample) base.push(isEn ?
                { q: `Pattern: ${bunpouTitleDisp(bunpouSample).slice(0,30)}\nFill in the blank: ___ (vocabulary from this lesson)`, answer: v.kana, romaji: v.romaji, kanji: v.kanji||'', hint: v.romaji, tr: `Use: ${meaning}` } :
                { q: `Pola: ${bunpouSample.title.slice(0,30)}\nIsi bagian kosong: ___ (kosakata dari pelajaran ini)`, answer: v.kana, romaji: v.romaji, kanji: v.kanji||'', hint: v.romaji, tr: `Gunakan: ${v.arti}` }
            );
        }
        return base;
    }

    const shuffled = renshuShuffle(vocab).slice(0, Math.min(count || 8, vocab.length));
    const deck = shuffled.map(v => {
        const tpls = makeTemplates(v, lesson.id);
        return tpls[Math.floor(Math.random() * tpls.length)];
    });

    runRenshuIsi(deck, lesson.id);
}

function normalizeAnswer(s) {
    return (s || '').trim().toLowerCase()
        .replace(/[~〜]/g, '')             // hilangkan tanda ~ / 〜 (placeholder grammar)
        .replace(/\([^)]*\)/g, '')         // hilangkan catatan dalam kurung, misal "(umur)"
        .replace(/ー/g,'').replace(/っ/g,'').replace(/ッ/g,'')
        .replace(/[.,;、。]/g, '')          // hilangkan tanda baca sisa
        .replace(/\s+/g, ' ')
        .trim();
}

// Pecah jawaban yang berisi beberapa alternatif/sinonim, misal:
// "tidak, bukan" → ["tidak","bukan"]; "Sdr./Bpk./Ibu ~" → ["sdr","bpk","ibu"]
function answerVariants(raw) {
    if (!raw) return [];
    return String(raw)
        .split(/\s*(?:,|\/|・|\bor\b|\batau\b)\s*/i)
        .map(normalizeAnswer)
        .filter(Boolean);
}

// Jawaban dianggap benar jika cocok dengan SALAH SATU alternatif
// dari q.answer, q.romaji, atau q.kanji (tidak perlu exact match penuh).
function isAnswerAccepted(userVal, q) {
    const norm = normalizeAnswer(userVal);
    if (!norm) return false;
    const candidates = [
        ...answerVariants(q.answer),
        ...(q.romaji ? answerVariants(q.romaji) : []),
        ...(q.kanji  ? answerVariants(q.kanji)  : []),
    ];
    return candidates.includes(norm);
}

function runRenshuIsi(deck, lessonId) {
    let idx = 0, score = 0;
    const total = deck.length;
    const panel = document.getElementById('renshu-panel');
    let currentInput = '', checked = false;

    const render = () => {
        if (idx >= total) { renderRenshuResult('isi', score, total, () => startRenshuIsi()); return; }
        const q = deck[idx];
        checked = false; currentInput = '';
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg> ${T('renshu.isiTitle','Isi Kalimat')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${T('renshu.questionOf','Soal')} ${idx+1} ${T('renshu.ofWord','dari')} ${total}</span>
              <span class="renshu-score-badge">${score} / ${total}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(idx/total)*100}%"></div>
            </div>
          </div>
          <div class="renshu-question-card">
            <div class="renshu-question-text" style="font-size:17px;white-space:pre-wrap">${escHTML(q.q)}</div>
            ${q.tr ? `<div class="renshu-translation" style="margin-top:8px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg> ${escHTML(q.tr)}</div>` : ''}
          </div>
          <div style="position:relative;margin-bottom:6px">
            <input class="renshu-fill-input" id="ri-input"
              placeholder="Type your answer (romaji / kana / meaning)..."
              autocomplete="off" autocapitalize="off" inputmode="text"
              oninput="riOnInput(this.value)"
              onkeydown="if(event.key==='Enter'&&!checked)riCheck()" />
          </div>
          ${q.hint ? `
          <div class="hint-eye-wrap">
            <button class="hint-eye-btn" id="hint-eye-btn" onclick="toggleDrillHint()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg> ${T('renshu.showHint','Lihat Hint')}</button>
            <div class="hint-text" id="drill-hint-text" style="display:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg> ${escHTML(q.hint)}</div>
          </div>` : ''}
          <div class="ri-answer-hint" id="ri-answer-hint"></div>
          <button class="btn-primary-full" id="ri-btn" onclick="riCheck()">${T('renshu.checkAnswer','Cek Jawaban')}</button>`;

        setTimeout(() => document.getElementById('ri-input')?.focus(), 80);
    };

    window.riOnInput = (v) => { currentInput = v; };
    window.riCheck = () => {
        if (checked) { idx++; render(); return; }
        const q = deck[idx];
        const inp = document.getElementById('ri-input');
        const val = inp ? inp.value.trim() : currentInput.trim();

        const isRight = isAnswerAccepted(val, q);

        checked = true;
        if (isRight) score++;
        playQuizSound(isRight);

        if (inp) { inp.value = val; inp.readOnly = true; inp.className = 'renshu-fill-input ' + (isRight ? 'is-correct' : 'is-wrong'); }

        const ansHint = document.getElementById('ri-answer-hint');
        if (ansHint) {
            ansHint.className = 'ri-answer-hint ' + (isRight ? 'correct' : 'wrong');
            if (isRight) {
                ansHint.innerHTML = `${T('renshu.correctExcl','Benar！')}<span style="font-family:'Noto Sans JP',sans-serif">${escHTML(q.answer)}</span>${q.romaji && q.romaji !== q.answer ? ` <span style="opacity:.7">(${escHTML(q.romaji)})</span>` : ''}`;
            } else {
                ansHint.innerHTML = `${T('renshu.correctAnswerIs','Jawaban benar:')}<br><span style="font-family:'Noto Sans JP',sans-serif;font-size:18px;font-weight:700">${escHTML(q.answer)}</span>${q.romaji && q.romaji !== q.answer ? `<br><span style="font-size:12px;opacity:.75">(${escHTML(q.romaji)})</span>` : ''}`;
            }
        }
        const btn = document.getElementById('ri-btn');
        if (btn) btn.textContent = idx + 1 >= total ? T('renshu.seeResult','Lihat Hasil →') : T('renshu.nextQuestion','Soal Berikutnya →');
    };

    render();
}

// ════════════════════════════════════════════════════════
// LATIHAN 5 — PASANGKAN KATA (Matching)
// ════════════════════════════════════════════════════════
// ── vocabFuri: render furigana dari vocab object ─────────
// Menggunakan v.kanji + v.kana langsung, tanpa perlu lookup MAP.
// Jika kanji sama dengan kana (atau kanji kosong), tampilkan teks saja.
// STATE.showFurigana tetap dihormati.
function vocabFuri(v, fontSize) {
    const kanji = v.kanji || v.jp || '';
    const kana  = v.kana  || '';
    const word  = kanji || kana;
    if (!word) return '';
    if (!STATE.showFurigana || !kanji || kanji === kana) {
        return `<span style="font-family:'Noto Sans JP',sans-serif${fontSize?';font-size:'+fontSize:''}">${escHTML(word)}</span>`;
    }
    // Build ruby HTML: kanji + kana in parentheses style (consistent with app)
    return `<span style="font-family:'Noto Sans JP',sans-serif${fontSize?';font-size:'+fontSize:''}">${escHTML(kanji)}<span class="furi-paren">（${escHTML(kana)}）</span></span>`;
}

function startRenshuMatching(count) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const panel = document.getElementById('renshu-panel');

    const vocab = renshuShuffle(lesson.vocab.filter(v => v.kana && v.arti)).slice(0, Math.min(count || 8, lesson.vocab.length));
    if (vocab.length < 4) {
        panel.innerHTML = `<div class="renshu-back-row"><button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button></div>
          <div class="empty-state"><div class="empty-state-icon">${icon('link')}</div><div class="empty-state-text">${T('renshu.notEnoughVocabMatch','Tidak ada cukup kosakata untuk latihan pasangkan.')}</div></div>`;
        return;
    }

    // State
    let selectedLeft  = null; // index in vocab
    let selectedRight = null; // index in artis (shuffled)
    let matched = new Set();
    let wrongPair = null;
    let score = 0;
    const artis = renshuShuffle(vocab.map((v,i) => ({ arti: vocabArti(v), origIdx: i })));

    const render = () => {
        if (matched.size === vocab.length) {
            renderRenshuResult('matching', score, vocab.length, startRenshuMatching);
            return;
        }
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg> ${T('renshu.matchingTitle','Pasangkan Kata')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${matched.size} ${T('common.of','dari')} ${vocab.length} ${T('renshu.matched','terpasang')}</span>
              <span class="renshu-score-badge">${score}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(matched.size/vocab.length)*100}%"></div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;text-align:center">${T('renshu.matchingInstruction','Ketuk kata Jepang, lalu ketuk artinya')}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div style="display:flex;flex-direction:column;gap:8px">
              ${vocab.map((v,i) => {
                const isMatched = matched.has(i);
                const isSelected = selectedLeft === i;
                const isWrong = wrongPair && wrongPair[0] === i;
                let cls = 'renshu-opt-btn';
                let style = 'width:100%;font-family:"Noto Sans JP",sans-serif;font-size:15px;height:auto;min-height:48px;padding:10px 8px;white-space:normal;word-break:break-all;';
                if (isMatched) { style += 'opacity:.35;cursor:default;background:rgba(52,211,153,.1);border-color:rgba(52,211,153,.3);'; }
                else if (isWrong) { cls += ' is-wrong'; }
                else if (isSelected) { cls += ' is-correct'; style += 'transform:scale(1.04)'; }
                return `<button class="${cls}" style="${style}" ${isMatched?'disabled':''} onclick="matchLeft(${i})">${vocabFuri(v, '15px')}</button>`;
              }).join('')}
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${artis.map((a,ri) => {
                const isMatched = matched.has(a.origIdx);
                const isSelected = selectedRight === ri;
                const isWrong = wrongPair && wrongPair[1] === ri;
                let cls = 'renshu-opt-btn';
                let style = 'width:100%;font-size:13px;height:auto;min-height:48px;padding:10px 8px;white-space:normal;word-break:break-word;';
                if (isMatched) { style += 'opacity:.35;cursor:default;background:rgba(52,211,153,.1);border-color:rgba(52,211,153,.3);'; }
                else if (isWrong) { cls += ' is-wrong'; }
                else if (isSelected) { cls += ' is-correct'; }
                return `<button class="${cls}" style="${style}" ${isMatched?'disabled':''} onclick="matchRight(${ri})">${escHTML(a.arti)}</button>`;
              }).join('')}
            </div>
          </div>`;
    };

    window.matchLeft = (i) => {
        if (matched.has(i)) return;
        selectedLeft = i;
        wrongPair = null;
        if (selectedRight !== null) tryMatch();
        else render();
    };
    window.matchRight = (ri) => {
        if (matched.has(artis[ri].origIdx)) return;
        selectedRight = ri;
        wrongPair = null;
        if (selectedLeft !== null) tryMatch();
        else render();
    };
    function tryMatch() {
        const li = selectedLeft, ri = selectedRight;
        const isMatch = artis[ri].origIdx === li;
        if (isMatch) {
            matched.add(li);
            score++;
            selectedLeft = null; selectedRight = null; wrongPair = null;
            render();
        } else {
            wrongPair = [li, ri];
            render();
            setTimeout(() => {
                selectedLeft = null; selectedRight = null; wrongPair = null;
                render();
            }, 700);
        }
    }
    render();
}

// ════════════════════════════════════════════════════════
// LATIHAN 6 — KUIS SOAL PILIHAN GANDA (chapter-aware MCQ)
// ════════════════════════════════════════════════════════
function startRenshuSoal(count) {
    const lesson = getCurrentLesson();
    if (!lesson) return;
    const panel = document.getElementById('renshu-panel');
    const isEn = MNN_I18N.getLang() === 'en';
    const vocab = lesson.vocab.filter(v => v.arti);
    if (vocab.length < 4) {
        panel.innerHTML = `<div class="renshu-back-row"><button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button></div>
          <div class="empty-state"><div class="empty-state-icon">${icon('edit')}</div><div class="empty-state-text">${T('renshu.notEnoughVocabQuiz','Tidak ada cukup kosakata untuk kuis ini.')}</div></div>`;
        return;
    }

    // Mix question types: JP→ID, ID→JP, grammar-based if bunpou available
    const allVocab = vocab;
    const makeQuestion = (v) => {
        const type = Math.random();
        const jWord = v.kanji || v.kana;
        const meaning = vocabArti(v);
        const wrong3 = renshuShuffle(allVocab.filter(x => x.arti !== v.arti)).slice(0,3).map(x => vocabArti(x));
        if (type < 0.5) {
            // JP → ID: question is the Japanese word
            return {
                q: jWord,
                _v: v,           // vocab object for vocabFuri
                sub: v.romaji ? `(${v.romaji})` : T('renshu.whatMeaning','Apa arti kata ini?'),
                opts: renshuShuffle([meaning, ...wrong3]),
                answer: meaning,
                type: 'jp-id'
            };
        } else {
            // ID → JP: options are Japanese words
            const wrongJP = renshuShuffle(allVocab.filter(x => x.kana !== v.kana)).slice(0,3);
            return {
                q: meaning,
                _v: v,
                sub: T('renshu.pickCorrectJP','Pilih kata Jepang yang tepat:'),
                opts: renshuShuffle([v, ...wrongJP]),  // store vocab objects for furigana
                answer: jWord,
                type: 'id-jp'
            };
        }
    };

    const deck = renshuShuffle(vocab).slice(0, Math.min(count || 10, vocab.length)).map(v => makeQuestion(v));
    let idx = 0, score = 0, answered = false;
    const total = deck.length;

    const render = () => {
        if (idx >= total) { renderRenshuResult('soal', score, total, startRenshuSoal); return; }
        const q = deck[idx];
        answered = false;
        panel.innerHTML = `
          <div class="renshu-back-row">
            <button class="btn-ghost" onclick="renderRenshuHome()">← ${T('common.back','Kembali')}</button>
            <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg> ${T('renshu.soalTitle','Kuis Soal')}</span>
          </div>
          <div class="renshu-progress-wrap">
            <div class="renshu-progress-header">
              <span class="renshu-progress-title">${T('renshu.questionOf','Soal')} ${idx+1} ${T('common.of','dari')} ${total}</span>
              <span class="renshu-score-badge">${score} / ${total}</span>
            </div>
            <div class="renshu-progress-bar">
              <div class="renshu-progress-fill" style="width:${(idx/total)*100}%"></div>
            </div>
          </div>
          <div class="renshu-question-card" style="margin-bottom:14px">
            <div style="font-size:${q.type==='jp-id'?'34':'22'}px;font-family:${q.type==='jp-id'?"'Noto Sans JP',sans-serif":'inherit'};font-weight:700;text-align:center;color:var(--text-primary);line-height:1.3">${q.type==='jp-id' ? vocabFuri(q._v, q.type==='jp-id'?'34px':'22px') : escHTML(q.q)}</div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:6px;text-align:center">${escHTML(q.sub)}</div>
          </div>
          <div class="renshu-particle-opts" id="soal-opts">
            ${q.opts.map(opt => {
              const optText  = q.type==='id-jp' ? (opt.kanji||opt.kana) : opt;
              const optDisplay = q.type==='id-jp' ? vocabFuri(opt, '17px') : escHTML(opt);
              return `<button class="renshu-opt-btn" style="font-family:${q.type==='id-jp'?"'Noto Sans JP',sans-serif":'inherit'};font-size:${q.type==='id-jp'?'17':'14'}px;height:auto;min-height:52px;white-space:normal;word-break:break-word;padding:10px 8px"
                onclick="soalAnswer(this,'${escJsAttr(optText)}','${escJsAttr(q.answer)}')">${optDisplay}</button>`;
            }).join('')}
          </div>
          <div class="renshu-feedback" id="soal-feedback"></div>
          <button class="btn-primary-full" id="soal-next" style="display:none" onclick="soalNext()">
            ${idx+1>=total?T('renshu.seeResult','Lihat Hasil →'):T('renshu.nextQuestion','Soal Berikutnya →')}
          </button>`;
    };

    window.soalAnswer = (btn, selected, correct) => {
        if (answered) return;
        answered = true;
        const isRight = selected === correct;
        if (isRight) score++;
        document.querySelectorAll('#soal-opts .renshu-opt-btn').forEach(b => {
            b.onclick = null;
            const t = b.textContent.trim();
            if (t === correct) b.classList.add(isRight&&t===selected?'is-correct':'is-reveal');
            else if (t === selected && !isRight) b.classList.add('is-wrong');
        });
        const fb = document.getElementById('soal-feedback');
        if (fb) {
            fb.className = 'renshu-feedback ' + (isRight?'correct':'wrong');
            fb.textContent = isRight ? T('renshu.correctWellDone','Benar！よくできました！') : T('renshu.correctAnswerIs','Jawaban yang benar:') + ` 「${correct}」`;
        }
        playQuizSound(isRight);
        const nb = document.getElementById('soal-next');
        if (nb) nb.style.display = '';
    };
    window.soalNext = () => { idx++; render(); };
    render();
}

// ════════════════════════════════════════════════════════
// RESULT SCREEN
// ════════════════════════════════════════════════════════
let _renshuLastReplayFn = null;

function renderRenshuResult(mode, score, total, replayFn) {
    renshuSaveBest(mode, score, total);
    _renshuLastReplayFn = replayFn;
    const pct   = total ? Math.round((score / total) * 100) : 0;
    const _tierIcon = pct >= 90 ? 'trophy' : pct >= 70 ? 'award' : pct >= 50 ? 'checkbadge' : 'bookOpen';
    const msg   = pct >= 90 ? T('renshu.result.excellent','Luar biasa! Sempurna sekali!') :
                  pct >= 70 ? T('renshu.result.good','Kerja bagus! Terus berlatih!') :
                  pct >= 50 ? T('renshu.result.okay','Bagus! Ulangi yang keliru ya.') : T('renshu.result.tryagain','Semangat! Pelajari materi dulu.');
    const color = pct >= 90 ? '#f59e0b' : pct >= 70 ? 'var(--accent-verb)' : pct >= 50 ? 'var(--accent-adj)' : 'var(--accent-danger)';
    const panel = document.getElementById('renshu-panel');
    panel.innerHTML = `
      <div class="renshu-result">
        <span class="renshu-result-emoji" style="color:${color}">${icon(_tierIcon,44)}</span>
        <div class="renshu-result-score">${score}<span style="font-size:22px;color:var(--text-muted)">/${total}</span></div>
        <div class="renshu-result-sub">${msg}</div>
        <div class="renshu-result-bar" style="width:100%">
          <div class="renshu-result-bar-fill" style="width:0%;background:${color}"></div>
        </div>
        <div style="font-size:13px;color:var(--text-muted)">${pct}% ${T('renshu.correct','benar')}</div>
        <div style="display:flex;gap:10px;width:100%">
          <button class="btn-ghost" style="flex:1" onclick="renderRenshuHome()">← ${T('renshu.menu','Menu')}</button>
          <button class="btn-primary-full" style="flex:2" id="btn-renshu-replay"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg> ${T('renshu.tryAgainBtn','Latihan Lagi')}</button>
        </div>
      </div>`;
    // animate bar
    requestAnimationFrame(() => {
        const fill = panel.querySelector('.renshu-result-bar-fill');
        if (fill) { setTimeout(() => fill.style.width = pct + '%', 60); }
    });
    // wire replay button safely
    const replayBtn = document.getElementById('btn-renshu-replay');
    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            if (_renshuLastReplayFn) _renshuLastReplayFn();
        });
    }
}

// ── Patch switchChapter to reset renshu panel ────────────
const _origSwitchChapter = switchChapter;
switchChapter = function(idx) {
    _origSwitchChapter(idx);
    if (STATE.currentTab === 'renshu') renderRenshuHome();
};

// ════════════════════════════════════════════════════════
// LATIHAN FOKUS — Dari tombol Bunpou
// ════════════════════════════════════════════════════════
function startRenshuBunpouFocus(bunpou) {
    const panel = document.getElementById('renshu-panel');
    if (!panel) return;

    const PARTICLES = ['は','が','を','に','で','と','へ','も','の','から','まで'];
    const questions = [];

    const text = bunpou.p || '';
    const lines = text.split('\n');
    lines.forEach(line => {
        if (!line.includes('例') && !line.match(/[あ-ん]/)) return;
        const m = line.match(/例[:：]?\s*(.*)/);
        if (!m) return;
        let raw = m[1].trim();
        const trMatch = raw.match(/[（(]([^)）]+)[)）]/);
        const tr = trMatch ? trMatch[1].trim() : '';
        let jp = raw.replace(/[（(][^)）]*[)）]/g,'').replace(/\[.*?\]/g,'').trim().replace(/。+$/,'').trim();
        if (!jp || jp.length < 4) return;

        // Try partikel questions
        PARTICLES.forEach(p => {
            const idx = jp.indexOf(p);
            if (idx < 1) return;
            const before = jp.slice(0, idx);
            const after = jp.slice(idx + p.length);
            if (!before || before.length < 1) return;
            const wrong = renshuShuffle(PARTICLES.filter(x => x !== p)).slice(0, 3);
            const opts = renshuShuffle([p, ...wrong]);
            questions.push({ type: 'partikel', before, answer: p, after, opts, full: jp, translation: tr });
        });

        // Also add isi kalimat — fill in a vocab word from the sentence
        questions.push({ type: 'isi', q: `${tr ? '「'+tr+'」\n' : ''}Lengkapi: ${jp.replace(/[あ-ん]{2,}/g, m => jp.indexOf(m) > 2 ? '___' : m)} (dalam romaji)`, answer: '', rawJp: jp, translation: tr, isReibun: true });
    });

    // Filter valid isi questions
    const validIsi = questions.filter(q => q.type === 'partikel');

    if (!validIsi.length) {
        // fallback to general renshu
        renderRenshuHome();
        setTimeout(() => renshuStart('partikel'), 50);
        return;
    }

    const deck = renshuShuffle(validIsi).slice(0, 6);
    panel.innerHTML = `
      <div class="renshu-back-row">
        <button class="btn-ghost" onclick="renderRenshuHome()">← Menu Renshū</button>
        <span class="renshu-title-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> ${T('renshu.drillTitle','Drill Bunpou')}</span>
      </div>
      <div style="background:rgba(var(--accent-t1-rgb),.08);border:1px solid rgba(var(--accent-t1-rgb),.2);border-radius:16px;padding:10px 14px;margin-bottom:14px;font-size:12px;color:var(--text-secondary)">
        <b style="color:var(--accent-primary);display:inline-flex;align-items:center;gap:4px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px;display:inline;vertical-align:-2px;flex-shrink:0"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg> ${escHTML(bunpou.title)}</b><br>
        Latihan partikel dari contoh kalimat bunpou ini.
      </div>`;

    setTimeout(() => runRenshuPartikel(deck), 80);
}
// ── Refresh semua tampilan yang bergantung pada pengaturan furigana/romaji ──
// Dipanggil setiap kali toggle furigana atau romaji berubah.
// PENGECUALIAN: cb-furigana & cb-romaji (bagian belakang flashcard) selalu
// tampil — tidak dipengaruhi toggle ini sesuai desain.
function refreshDisplaySettings() {
    // ── Materi: flashcard depan + vocab list + grammar ──
    renderFlashcard();
    renderVocabList();
    renderBunpou();

    // ── Kotoba: vocab list + flashcard aktif ──
    // FIX: renderKotobaList tidak ada — fungsi yang benar adalah renderKotobaPage()
    if (typeof renderKotobaPage === 'function') renderKotobaPage();
    if (KOTOBA_STATE.flashPool?.length && KOTOBA_STATE.flashMode) {
        renderKotobaFlash();
    }

    // ── Kanji flashcard (mode flash) ──
    if (typeof KANJI_STATE !== 'undefined' &&
        KANJI_STATE.mode === 'flash' && KANJI_STATE.cards?.length) {
        const kanjiContent = document.getElementById('kanji-content');
        if (kanjiContent) renderKanjiFlash(kanjiContent);
    }

    // ── Kanji mode Daftar / Hafal — re-render agar furigana/romaji ikut update ──
    if (typeof KANJI_STATE !== 'undefined' &&
        (KANJI_STATE.mode === 'list' || KANJI_STATE.mode === 'hafal') && KANJI_STATE.cards?.length) {
        const kanjiContent = document.getElementById('kanji-content');
        if (kanjiContent) renderKanjiContent();
    }

    // ── Quiz vocab (mode pilihan ganda) ──
    // Tidak pakai guard STATE.currentPage — toggle bisa diubah dari halaman Setelan
    const quizWrap = document.getElementById('quiz-card-wrap');
    if (quizWrap && quizWrap.style.display !== 'none' &&
        STATE.quizData?.length && STATE.quizIndex < STATE.quizData.length) {
        renderQuizQuestion();
    }

    // ── Kanji Tes — re-render soal aktif (belum dijawab) ──
    const kanjiContent = document.getElementById('kanji-content');
    if (kanjiContent && typeof KANJI_TES !== 'undefined' &&
        KANJI_TES.deck?.length && KANJI_TES.idx < KANJI_TES.total && !KANJI_TES.answered) {
        renderKanjiTesQuestion(kanjiContent);
    }
}

// ════════════════════════════════════════════════════════
// REMINDER — Pengingat harian (local notification, client-only)
// ────────────────────────────────────────────────────────
// Catatan jujur soal keterbatasan: ini BUKAN push notification asli dari
// server (yang butuh backend + Push API + VAPID key). Ini murni dijadwalkan
// di sisi klien pakai setTimeout, dan cuma bisa "nyala" kalau app/tab masih
// hidup di background saat waktunya tiba (berlaku baik utk PWA yang
// di-instal maupun tab browser biasa yang dibiarkan terbuka). Kalau app-nya
// benar-benar ditutup total, reminder gak akan muncul di jam itu — tapi tiap
// kali app dibuka lagi, jadwal berikutnya otomatis dihitung ulang, jadi user
// tetap kebantu diingatkan asal buka app-nya beberapa kali seminggu.
// ════════════════════════════════════════════════════════
const REMINDER = (() => {
  const SK = 'mnn_reminder';
  let _timer = null;

  function _load() {
    try {
      const raw = localStorage.getItem(SK);
      if (raw) return Object.assign({ enabled: false, time: '19:00' }, JSON.parse(raw));
    } catch(e) {}
    return { enabled: false, time: '19:00' };
  }
  function _save(d) {
    try { localStorage.setItem(SK, JSON.stringify(d)); } catch(e) {}
  }

  function _todayDoneAlready() {
    // Jangan ganggu user kalau dia sudah aktif belajar hari ini
    try {
      if (typeof GAMIFY !== 'undefined' && GAMIFY.getData) {
        const d = GAMIFY.getData();
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
        return d.lastActiveDate === todayStr;
      }
    } catch(e) {}
    return false;
  }

  function _msUntilNext(timeStr) {
    const [hh, mm] = (timeStr || '19:00').split(':').map(Number);
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1); // sudah lewat hari ini -> besok
    return next - now;
  }

  function _fire() {
    const data = _load();
    if (!data.enabled) return;
    if (!_todayDoneAlready() && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const body = T('rem.body','Kamu belum belajar hari ini — sisihkan 5 menit biar streak-mu tetap jalan.');
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(reg => {
            reg.showNotification(T('rem.title','Waktunya belajar!'), {
              body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'mnn-daily-reminder',
            });
          }).catch(() => { try { new Notification('Waktunya belajar!', { body }); } catch(e){} });
        } else {
          new Notification('Waktunya belajar!', { body });
        }
      } catch(e) {}
    }
    _schedule(); // jadwalkan lagi buat besok
  }

  function _schedule() {
    if (_timer) { clearTimeout(_timer); _timer = null; }
    const data = _load();
    if (!data.enabled) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const ms = _msUntilNext(data.time);
    _timer = setTimeout(_fire, Math.min(ms, 2147000000)); // cap aman di bawah batas max setTimeout browser
  }

  function initSettingsUI() {
    const data = _load();
    const toggle = document.getElementById('toggle-reminder');
    const timeRow = document.getElementById('setting-reminder-time-row');
    const timeInput = document.getElementById('reminder-time-input');
    const desc = document.getElementById('reminder-desc');
    if (!toggle) return;

    const supported = typeof Notification !== 'undefined';
    if (!supported) {
      if (desc) desc.textContent = T('rem.unsupported','Tidak didukung di browser/perangkat ini');
      toggle.disabled = true;
      toggle.style.opacity = '.4';
      return;
    }

    const refreshUI = () => {
      toggle.className = 'toggle-switch ' + (data.enabled ? 'on' : 'off');
      if (timeRow) timeRow.style.display = data.enabled ? 'flex' : 'none';
      if (desc) desc.textContent = data.enabled
        ? TF('settings.reminder.descOn','Notifikasi jam {t} kalau belum belajar',{t:data.time})
        : T('settings.reminder.descOff','Notifikasi kalau belum belajar hari ini');
    };
    if (timeInput) timeInput.value = data.time;
    refreshUI();
    if (data.enabled) _schedule();

    toggle.addEventListener('click', async () => {
      if (!data.enabled) {
        // Mau nyalain -> minta izin notifikasi dulu
        let perm = Notification.permission;
        if (perm === 'default') {
          try { perm = await Notification.requestPermission(); } catch(e) { perm = 'denied'; }
        }
        if (perm !== 'granted') {
          alert(T('settings.notifDenied','Izin notifikasi ditolak/tidak tersedia. Aktifkan lewat pengaturan browser/perangkat kalau mau pakai pengingat harian.'));
          return;
        }
        data.enabled = true;
      } else {
        data.enabled = false;
      }
      _save(data);
      refreshUI();
      if (data.enabled) _schedule(); else if (_timer) { clearTimeout(_timer); _timer = null; }
    });

    if (timeInput) {
      timeInput.addEventListener('change', () => {
        data.time = timeInput.value || '19:00';
        _save(data);
        refreshUI();
        if (data.enabled) _schedule();
      });
    }
  }

  return { initSettingsUI, scheduleIfEnabled: _schedule };
})();

function initSettings() {
    document.getElementById('toggle-dark')?.addEventListener('click', () => toggleTheme());
    const toggleFurigana = document.getElementById('toggle-furigana');
    // Helper: sync furigana CSS class on body (controls .furi-paren visibility)
    const applyFuriganaClass = () => {
        document.body.classList.toggle('furigana-off', !STATE.showFurigana);
    };
    if (toggleFurigana) {
        toggleFurigana.className = 'toggle-switch ' + (STATE.showFurigana ? 'on' : 'off');
        applyFuriganaClass(); // set initial state on load
        toggleFurigana.addEventListener('click', () => {
            STATE.showFurigana = !STATE.showFurigana;
            toggleFurigana.className = 'toggle-switch ' + (STATE.showFurigana ? 'on' : 'off');
            applyFuriganaClass();
            STATE.save();
            refreshDisplaySettings();
        });
    }
    const toggleRomaji = document.getElementById('toggle-romaji');
    const applyRomajiClass = () => {
        document.body.classList.toggle('romaji-off', !STATE.showRomaji);
    };
    if (toggleRomaji) {
        toggleRomaji.className = 'toggle-switch ' + (STATE.showRomaji ? 'on' : 'off');
        applyRomajiClass(); // set initial state on load
        toggleRomaji.addEventListener('click', () => {
            STATE.showRomaji = !STATE.showRomaji;
            toggleRomaji.className = 'toggle-switch ' + (STATE.showRomaji ? 'on' : 'off');
            applyRomajiClass();
            STATE.save();
            refreshDisplaySettings();
        });
    }
    const toggleSound = document.getElementById('toggle-sound');
    if (toggleSound) {
        // Init dari STATE yang sudah di-load
        window._soundOn = STATE.soundOn;
        toggleSound.className = 'toggle-switch ' + (STATE.soundOn ? 'on' : 'off');
        toggleSound.addEventListener('click', () => {
            window._soundOn = !window._soundOn;
            STATE.soundOn = window._soundOn;
            toggleSound.className = 'toggle-switch ' + (window._soundOn ? 'on' : 'off');
            STATE.save();
        });
    }

    // ── Pengingat Harian (local notification, client-side only) ──────
    REMINDER.initSettingsUI();
    const btnReset = document.getElementById('btn-reset-progress');
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            if (confirm(T('settings.resetConfirm','Reset semua progress belajar? Tindakan ini tidak bisa dibatalkan.'))) {
                STATE.learnedCards.clear();
                STATE.save();
                updateProgressRing();
                renderVocabList();
                renderChapterListHome();
                alert(T('settings.resetDone','Progress berhasil direset'));
            }
        });
    }
}

// ═══════════════════════════════════════════════════════════
// PWA / INSTALL
// ═══════════════════════════════════════════════════════════
let deferredInstallPrompt = null;


// ═══════════════════════════════════════════════════════════
// KEYBOARD
// ═══════════════════════════════════════════════════════════
document.addEventListener('keydown', e => {
    if (STATE.currentPage !== 'materi' || STATE.currentTab !== 'flashcard') return;
    if (e.key === 'ArrowRight' || e.key === 'l') goNextCard();
    if (e.key === 'ArrowLeft'  || e.key === 'j') goPrevCard();
    if (e.key === ' ' || e.key === 'Enter') flipCard();
});

// ═══════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════
function _syncUpgradeUI() {
    // Show/hide the upgrade CTA in Settings based on premium state
    const sec = document.getElementById('settings-upgrade-section');
    if (sec) sec.style.display = isPremiumUser() ? 'none' : 'block';
    // Item nav "Premium": hanya untuk Tamu dan akun gratis
    // v28: Premium pindah ke top bar (tombol mahkota) — nav bawah tetap 7 tab
    const nav = document.getElementById('nav-premium');
    if (nav) nav.style.display = 'none';
    const crown = document.getElementById('btn-premium-top');
    if (crown) crown.style.display = isPremiumUser() ? 'none' : '';
    if (STATE.currentPage === 'premium') {
        if (isPremiumUser()) navigateTo('dashboard'); else { try { renderPremiumPage(); } catch (e) {} }
    }
}

// ── Roadmap Progress Menu Card (dashboard) ──
function updateRoadmapMenuCard() {
    const el = document.getElementById('roadmap-menu-sub');
    if (!el) return;
    const pct = typeof ROADMAP_MODULE !== 'undefined' ? ROADMAP_MODULE.getRoadmapPct() : 0;
    const next = typeof ROADMAP_MODULE !== 'undefined' ? ROADMAP_MODULE.getNextStep() : null;
    el.textContent = pct + '% — ' + (next ? ROADMAP_MODULE.stepTitle(next) : T('dash.complete','Selesai!'));
}


// ── BACK BUTTON FIX: tangkap navigasi mundur (Android back button / gesture) ──
// Setiap kali user pindah page via navigateTo(), sebuah history entry ditambahkan.
// Kalau user pencet back, event ini yang jalan duluan — kita alihkan ke page
// sebelumnya di dalam app. PWA/browser cuma benar-benar exit kalau history
// entry app sudah habis (yaitu balik ke state paling awal / dashboard).
window.addEventListener('popstate', (e) => {
    // Kalau ada modal/sheet yang lagi kebuka, tutup itu duluan alih-alih pindah page
    // Picker jumlah soal Renshu — tutup dulu kalau lagi kebuka
    const renshuCountOverlay = document.getElementById('renshu-count-overlay');
    if (renshuCountOverlay && renshuCountOverlay.classList.contains('open')) {
        closeRenshuCountPicker();
        return;
    }
    // Panel detail Bunpou (slide-in) — tutup dulu kalau lagi kebuka, jangan langsung pindah page
    const bunpouOverlay = document.getElementById('bunpou-detail-overlay');
    if (bunpouOverlay && bunpouOverlay.classList.contains('open')) {
        if (typeof closeGrammarDetail === 'function') closeGrammarDetail();
        else bunpouOverlay.classList.remove('open');
        return;
    }
    for (const id of ['premium-modal', 'qris-zoom-modal']) {
        const m = document.getElementById(id);
        if (m && m.style.display === 'flex') {
            m.style.display = 'none';
            document.body.style.overflow = '';
            return;
        }
    }
    const targetPage = (e.state && e.state.mnnPage) || 'dashboard';
    navigateTo(targetPage, { fromPopstate: true });
});

function init() {
    STATE.load();
    applyTheme(STATE.isDark);
    applyAccentTheme(STATE.accentTheme);
    // Seed history entry pertama supaya ada baseline sebelum user mulai navigasi
    try { history.replaceState({ mnnPage: STATE.currentPage || 'dashboard' }, '', location.href); } catch (e) {}

    // [SENTENCE_ENGINE] Sync difficulty button active state setelah STATE.load()
    const _initDiff = STATE.exDifficulty || 'easy';
    ['easy','medium','hard'].forEach(d => {
        const btn = document.getElementById('ex-diff-' + d);
        if (btn) btn.classList.toggle('active', d === _initDiff);
    });
    // Load master_kotoba.json, then refresh dashboard once ready
    if (!window.MASTER_KOTOBA_READY) {
        loadMasterKotoba().then(() => {
            // Re-render dashboard stats after DB loaded
            if (typeof LEARNING_PATH !== 'undefined' && LEARNING_PATH.render) {
                LEARNING_PATH.render();
            }
            if (typeof updateRoadmapMenuCard === 'function') updateRoadmapMenuCard();
            // Update any vocab count displays (rumus disamakan dgn loadMasterKotoba: master + book1/2)
            const _totalKosakataInit = (window.MASTER_KOTOBA?.length || 0) + getAllVocabCount();
            const sub = document.getElementById('kotoba-subtitle-text');
            if (sub) sub.textContent = `${_totalKosakataInit.toLocaleString()} kosakata tersedia`;
            // [FIXED by request] Angka kosakata di modal Premium (index.html) sengaja
            // TIDAK lagi disinkronkan otomatis dari data — dibiarkan statis "2.318"
            // sesuai teks di HTML, supaya tidak berubah-ubah ikut hitungan real-time.
        });
    }

    // Header chapter
    updateHeaderChapter();

    // Bind theme
    document.getElementById('btn-theme')?.addEventListener('click', toggleTheme);

    // Bind sidebar collapse toggle (desktop / landscape only — pure UI preference, persisted locally)
    document.getElementById('btn-sidebar-toggle')?.addEventListener('click', toggleSidebar);
    if (localStorage.getItem('mnn_sidebar_collapsed') === '1') {
        document.getElementById('app')?.classList.add('sidebar-collapsed');
    }

    // Bind install



    // Bind bottom nav
    // Fast-paint: show cached user immediately while Firebase resolves
    AUTH.load();
    updateProfileUI();
    // Firebase onAuthStateChanged (above) will override once it fires
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => { if (btn.dataset.page) navigateTo(btn.dataset.page); });
    });

    // Sub tabs
    document.querySelectorAll('.sub-tab').forEach(btn => {
        btn.addEventListener('click', () => switchSubTab(btn.dataset.tab));
    });

    // Flashcard flip
    const flipper = document.getElementById('flashcard-flipper');
    if (flipper) {
        flipper.addEventListener('click', flipCard);
        flipper.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); } });
    }

    // Prev/next
    document.getElementById('btn-next')?.addEventListener('click', goNextCard);
    document.getElementById('btn-prev')?.addEventListener('click', goPrevCard);
    document.getElementById('btn-mark-learned')?.addEventListener('click', () => window.toggleLearnedCard());
    // Mazii-style controls
    document.getElementById('btn-shuffle-fc')?.addEventListener('click', shuffleFlashcard);

    // TTS — baca kartu dengan Web Speech API (ja-JP)
    document.getElementById('btn-tts')?.addEventListener('click', () => {
        const lesson = getCurrentLesson();
        if (!lesson || !lesson.vocab.length) return;
        // [FIX TTS] Sebelumnya baca dari lesson.vocab (urutan asli/mentah) padahal kartu
        // yang ditampilkan pakai getFCVocab() (urutan mudah→sulit / hasil shuffle) — jadi
        // index-nya beda dan audio yang keluar bukan buat kata yang lagi ditampilkan.
        // Sekarang dua-duanya pakai sumber urutan yang sama persis kayak renderFlashcard().
        const vocab = getFCVocab(lesson);
        const w = vocab[Math.min(STATE.currentCard, vocab.length - 1)];
        // Selalu gunakan kana supaya bacaan benar
        const text = w.kana || w.kanji || '';
        if (!text || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = 'ja-JP';
        utt.rate = 0.85;
        window.speechSynthesis.speak(utt);
    });

    // Quick Review — lompat ke kartu belum hafal secara acak
    document.getElementById('btn-quick-review')?.addEventListener('click', () => {
        const lesson = getCurrentLesson();
        if (!lesson || !lesson.vocab.length) return;
        // [FIX] STATE.currentCard adalah index ke urutan tampil (getFCVocab, hasil
        // sort/shuffle) — bukan index mentah lesson.vocab. Sebelumnya kode ini
        // ngambil index dari lesson.vocab langsung, jadi bisa lompat ke kartu yang salah.
        const vocab = getFCVocab(lesson);
        const unlearned = vocab.map((w, i) => ({ w, i }))
            .filter(({ w }) => !STATE.learnedCards.has(learnedKey(w)));
        if (!unlearned.length) { alert(T('kotoba.allLearnedAlert','Semua kartu sudah hafal!')); return; }
        const pick = unlearned[Math.floor(Math.random() * unlearned.length)];
        STATE.currentCard = pick.i;
        STATE.isFlipped = false;
        renderFlashcard();
    });

    // Chapter picker
    document.getElementById('chapter-picker')?.addEventListener('change', e => switchChapter(parseInt(e.target.value, 10)));
    document.getElementById('book-picker')?.addEventListener('change', e => switchBook(e.target.value));

    // Filter input
    document.getElementById('filter-input')?.addEventListener('input', e => renderVocabList(e.target.value));

    // Quiz
    document.getElementById('btn-skip-quiz')?.addEventListener('click', startQuiz);

    // Global search
    document.getElementById('global-search-input')?.addEventListener('input', e => renderGlobalSearch(e.target.value));

    // Settings
    initSettings();

    // Initial renders
    renderChapterPicker();
    renderBookPicker();
    renderFlashcard();
    renderVocabList();
    renderChapterListHome();
    updateProgressRing();
    updateKanaStats();
    updateMateriHero();

    // Splash is now hidden by onAuthStateChanged gate
    // Fallback: force hide after 13s in case Firebase is slow on APK WebView.
    // 13s gives Firebase Auth + Firestore fetch enough time on slow 3G connections.
    setTimeout(() => {
        if (!_authResolved) {
            console.warn('[AUTH] SPLASH_FALLBACK_FIRED — Firebase did not resolve in 13s. Forcing unauthenticated state.');
            _setAuthState("unauthenticated");  // properly set state (not just _authResolved)
            _acReleaseLoadingOnError(null);    // release any in-flight loading without showing error
            setAuthLoading(false);
            _hideSplash();
            const guestFlag = (() => { try { return localStorage.getItem('mnn_guest')==='1'; } catch(e){return false;} })();
            if (guestFlag) {
                // Re-enter guest mode from flag
                window._guestMode = true;
                AUTH.user = { name: 'Tamu', email: '', avatar: 'T', isGuest: true, isPremium: false, joinedAt: new Date().toISOString() };
                _setAuthState("guest");
                updateProfileUI();
                renderChapterListHome();
                renderChapterPicker();
                renderKotobaPage();
                _updateGuestBadge();
            } else {
                // Show auth choice with a connection-warning hint
                showAuthChoice();
                // Display soft warning inside the auth panel
                setTimeout(() => {
                    const hint = document.getElementById('ac-conn-hint');
                    if (hint) { hint.style.display = ''; }
                }, 100);
            }
        }
    }, 13000);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ══════════════════════════════════════════════════════════════
// MNN PWA — Safe Update System
// ══════════════════════════════════════════════════════════════
// ── Update Toast ──────────────────────────────────────────────
let _waitingSW = null;      // holds the waiting SW registration
let _reloadLocked = false;  // prevents infinite reload loop

// [FIX] Sebelumnya controllerchange dianggap SELALU berarti "ada update,
// reload sekarang" — padahal event ini juga nembak saat SW pertama kali
// take control (first-ever install, atau abis user clear cache/data),
// gara-gara sw.js manggil clients.claim() tanpa syarat di activate.
// Itu bikin app auto-reload sendiri begitu dibuka pertama kali (kelihatan
// seperti "kedip lalu restart"), dan kalau reload itu kejadian di
// tengah-tengah Firebase Auth masih resolve status login, user bisa
// kelempar balik ke layar login. Sekarang kita catat dulu apakah halaman
// ini SUDAH punya controller sebelum event ini — cuma reload kalau
// memang pergantian dari controller lama ke baru (update sungguhan),
// bukan aktivasi pertama.
let _hadControllerBeforeChange = !!(navigator.serviceWorker && navigator.serviceWorker.controller);

function _showUpdateToast(reg) {
  _waitingSW = reg;
  const toast   = document.getElementById('update-toast');
  const applyBtn = document.getElementById('update-toast-btn');
  const dismissBtn = document.getElementById('update-toast-dismiss');
  if (!toast) return;

  toast.style.display = 'block';
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });

  applyBtn.onclick = () => {
    if (!_waitingSW || !_waitingSW.waiting) return;
    // Tell the waiting SW to skip its waiting phase.
    // The 'controllerchange' event fires when it takes control → we reload once.
    _waitingSW.waiting.postMessage({ type: 'SKIP_WAITING' });
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
  };

  dismissBtn.onclick = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
    setTimeout(() => { toast.style.display = 'none'; }, 320);
  };
}

// ── Simple ephemeral status toast (dipakai buat "Mengecek..."/"Sudah terbaru") ──
// Terpisah dari #update-toast (yang itu khusus prompt "ada update, pasang?").
function _showStatusToast(message, ms) {
  let el = document.getElementById('sw-status-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sw-status-toast';
    el.style.cssText = 'position:fixed;bottom:88px;left:50%;transform:translateX(-50%) translateY(20px);z-index:9997;opacity:0;transition:opacity .25s ease,transform .25s ease;background:var(--bg-elevated);border:1.5px solid var(--border-strong);border-radius:16px;padding:10px 18px;font-size:12.5px;font-weight:600;color:var(--text-primary);box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:calc(100% - 32px);text-align:center';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.display = 'block';
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateX(-50%) translateY(0)';
  });
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(20px)';
  }, ms || 2200);
}

// ── Service Worker Registration ───────────────────────────────
let _swReg = null;              // registration reference, dipakai periodic check & tombol manual
let _lastUpdateCheckAt = 0;     // throttle guard buat visibilitychange

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => {
        console.log('[SW] Registered:', reg.scope);
        _swReg = reg;
        _lastUpdateCheckAt = Date.now();

        // Case 1: Update found while app is running (mid-session).
        // Tetap pakai toast + konfirmasi manual — jangan auto-reload di sini,
        // karena user mungkin lagi di tengah ngerjain soal/ujian.
        reg.addEventListener('updatefound', () => {
          const newSW = reg.installing;
          if (!newSW) return;
          newSW.addEventListener('statechange', () => {
            if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
              _showUpdateToast(reg);
            }
          });
        });

        // [FIX] Case 2: SW sudah "waiting" pas halaman baru dimuat (fresh load) —
        // artinya browser sudah nemu & install versi baru di background SEBELUM
        // sesi ini dibuka. Dulu ini tetap nunggu user notice+tap toast, padahal
        // ini momen paling aman buat auto-apply: sesi baru aja dimulai, belum
        // ada state yang bisa ke-interrupt. User yang nggak notice toast kecil
        // di pojok jadi nyangkut lama di versi lama & bug lama tetap kejadian.
        // Sekarang: auto-terapkan setelah kasih notice singkat non-interaktif.
        if (reg.waiting && navigator.serviceWorker.controller) {
          // [FIX] Regresi ditemukan: dulu reload dipaksa 1.2 detik setelah app
          // dibuka, TANPA nunggu proses fetch status premium dari Firestore
          // (_authResolved) kelar dulu. Di koneksi mobile yang lambat, sistem
          // retry premium sengaja butuh waktu lebih lama dari 1.2 detik itu —
          // dan reload ini motong proses itu di tengah jalan, bikin premium
          // keliatan "hilang" sesaat padahal datanya aman di Firestore.
          // Sekarang: tunggu auth+premium kelar dulu (_authResolved true),
          // dicek tiap 300ms, MAKSIMAL 8 detik nunggu (biar nggak nyangkut
          // selamanya kalau user beneran offline / auth gagal total).
          const _waitAuthThenUpdate = (() => {
            let _waited = 0;
            const _poll = setInterval(() => {
              _waited += 300;
              if (typeof _authResolved !== 'undefined' && _authResolved) {
                clearInterval(_poll);
                _showStatusToast('Memperbarui ke versi terbaru…', 1400);
                setTimeout(() => {
                  if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }, 1200);
              } else if (_waited >= 8000) {
                clearInterval(_poll);
                _showStatusToast('Memperbarui ke versi terbaru…', 1400);
                setTimeout(() => {
                  if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }, 1200);
              }
            }, 300);
          });
          _waitAuthThenUpdate();
        }
      })
      .catch(e => console.warn('[SW] Failed:', e));

    // Single reload guard — fires when new SW takes control after SKIP_WAITING.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!_hadControllerBeforeChange) {
        _hadControllerBeforeChange = true;
        console.log('[SW] First activation — controller acquired, no reload needed.');
        return;
      }
      if (_reloadLocked) return;
      _reloadLocked = true;
      window.location.reload();
    });

    // [FIX ROOT CAUSE] Browser cuma otomatis ngecek sw.js baru pas register()
    // dipanggil (sekali per full page load). Kalau app dibuka lalu dibiarkan
    // nyala berhari-hari tanpa pernah di-force-close (umum banget di PWA/APK
    // yang di-"minimize" doang, bukan di-close), nggak ada pengecekan ulang
    // sama sekali sampai user suatu saat reload manual. Ini alasan utama toast
    // "kadang nggak pernah muncul" — bukan toast-nya rusak, tapi pengecekannya
    // memang nggak pernah jalan lagi. Tambahin 2 pemicu re-check:
    //   1) Tiap kali app di-foreground-kan lagi (balik dari background/minimize)
    //   2) Polling berkala tiap 45 menit selama app tetap terbuka
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !_swReg) return;
      const now = Date.now();
      if (now - _lastUpdateCheckAt < 5 * 60 * 1000) return; // throttle 5 menit
      _lastUpdateCheckAt = now;
      _swReg.update().catch(() => {});
    });

    setInterval(() => {
      if (!_swReg || document.visibilityState !== 'visible') return;
      _lastUpdateCheckAt = Date.now();
      _swReg.update().catch(() => {});
    }, 45 * 60 * 1000);
  });
}

// [FIX] Failsafe tambahan — tombol manual "Cek Pembaruan" di halaman Pengaturan,
// buat user yang mau mastiin sendiri tanpa nunggu toast otomatis, dan buat kasus
// registrasi SW gagal diam-diam (mis. browser lama, mode privat, dsb).
async function checkForUpdateManually() {
  if (!('serviceWorker' in navigator) || !_swReg) {
    _showStatusToast(T('upd.na','Pembaruan otomatis tidak tersedia di browser ini'));
    return;
  }
  _showStatusToast('Mengecek pembaruan…', 4000);
  try {
    await _swReg.update();
  } catch (e) {
    console.warn('[SW] Manual update check failed:', e);
  }
  setTimeout(() => {
    if (_swReg.waiting) {
      _showUpdateToast(_swReg);
    } else if (_swReg.installing) {
      const installing = _swReg.installing;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          _showUpdateToast(_swReg);
        }
      });
    } else {
      _showStatusToast(T('upd.latest','Sudah pakai versi terbaru'));
    }
  }, 1200);
}


// ── Satu tombol: Cek Pembaruan + Segarkan Status Premium ──
// Cek versi baru dan sinkron Premium dari server sekaligus; keduanya tetap berfungsi
// walau salah satunya tidak relevan (sudah versi terbaru / belum login).
async function _swUpdateState() {
  if (!('serviceWorker' in navigator) || !_swReg) return 'na';
  try { await _swReg.update(); } catch (e) { console.warn('[SW] update check failed:', e); }
  await new Promise(r => setTimeout(r, 1200));
  if (_swReg.waiting) return 'waiting';
  if (_swReg.installing) {
    const inst = _swReg.installing;
    return await new Promise(res => {
      const t = setTimeout(() => res('latest'), 8000);
      inst.addEventListener('statechange', () => {
        if (inst.state === 'installed') { clearTimeout(t); res(navigator.serviceWorker.controller ? 'waiting' : 'latest'); }
      });
    });
  }
  return 'latest';
}
let _combinedBusy = false;
async function checkAndRefreshAll() {
  if (_combinedBusy) return;
  _combinedBusy = true;
  const row = document.getElementById('setting-check-update');
  const desc = row && row.querySelector('.settings-desc');
  const old = desc ? desc.textContent : '';
  if (desc) desc.textContent = T('settings.premiumChecking', 'Memeriksa…');
  try {
    const [upd, prem] = await Promise.all([
      _swUpdateState(),
      (typeof window.MNN_refreshPremium === 'function' ? window.MNN_refreshPremium() : Promise.resolve('error'))
    ]);
    const verTxt = upd === 'waiting' ? T('upd.found', 'Versi baru tersedia')
                 : upd === 'latest' ? T('upd.latest', 'Sudah pakai versi terbaru')
                 : T('upd.na', 'Pembaruan otomatis tidak tersedia di browser ini');
    let premTxt;
    if (prem === 'premium') premTxt = T('settings.premiumIsOn', 'Premium aktif di akun ini.');
    else if (prem === 'free') premTxt = T('settings.premiumIsOff', 'Akun ini belum Premium. Jika sudah membayar, hubungi kami lewat halaman Kontak.');
    else if (prem === 'guest') premTxt = T('settings.premiumNeedLogin', 'Masuk dulu dengan akun yang dipakai saat membayar.');
    else premTxt = T('settings.premiumError', 'Gagal terhubung ke server. Periksa internet lalu coba lagi.') + ' (' + (window._premiumRefreshErr || 'error') + ')';
    _showStatusToast(verTxt + '. ' + premTxt, 5200);
    if (upd === 'waiting') setTimeout(() => { try { _showUpdateToast(_swReg); } catch (e) {} }, 900);
  } finally {
    _combinedBusy = false;
    if (desc) desc.textContent = old;
  }
}
window.checkAndRefreshAll = checkAndRefreshAll;

// Install Banner

// [ADD] Re-render bagian dashboard yang teksnya di-generate dinamis via JS
// (bukan atribut data-i18n statis) begitu bahasa diganti lewat sheet Setelan
// — tanpa ini, teks itu cuma ke-refresh kalau elemennya dirender ulang oleh
// aksi lain (contoh: buka lesson baru), bukan seketika saat bahasa diganti.
window.addEventListener('mnn:langchange', () => {
    if (typeof updateProgressRing === 'function') {
        try { updateProgressRing(); } catch (e) {}
    }
    if (typeof updateMateriHero === 'function') {
        try { updateMateriHero(); } catch (e) {}
    }
    // Dynamic strings that were rendered once at login / page build
    try {
        const greetEl = document.getElementById('dashboard-greeting-sub');
        if (greetEl && typeof AUTH !== 'undefined' && AUTH.isLoggedIn && AUTH.isLoggedIn()) {
            const h = new Date().getHours();
            const sapaan = h < 11 ? 'おはよう' : h < 18 ? 'こんにちは' : 'こんばんは';
            greetEl.textContent = sapaan + '、' + ((AUTH.user.isGuest && AUTH.user.name === 'Tamu') ? T('profile.guestName','Tamu') : AUTH.user.name) + '！ ' + T('dash.greetSuffix','Selamat belajar');
        }
    } catch (e) {}
    try { if (typeof _updateGuestBadge === 'function') _updateGuestBadge(); } catch (e) {}
    try { if (typeof updateRoadmapMenuCard === 'function') updateRoadmapMenuCard(); } catch (e) {}
    try { if (typeof renderBookProgress === 'function') renderBookProgress(); } catch (e) {}
    try { if (typeof GAMIFY !== 'undefined' && GAMIFY.renderDashboardWidget) GAMIFY.renderDashboardWidget(); } catch (e) {}
    try { if (typeof MISSIONS !== 'undefined' && MISSIONS.renderWidget) MISSIONS.renderWidget(); } catch (e) {}
});

/* PREMIUM_RESILIENCE */


// v25: saat sesi Renshū berjalan, sembunyikan header Materi supaya fokus ke soal
(function(){
  function sync(){
    const pn=document.getElementById('renshu-panel'), pg=document.getElementById('page-materi');
    if(!pn||!pg) return;
    pg.classList.toggle('in-renshu', !!pn.querySelector('.renshu-progress-wrap,.renshu-result,.renshu-back-row'));
  }
  function init(){
    const pn=document.getElementById('renshu-panel'); if(!pn) return;
    new MutationObserver(sync).observe(pn,{childList:true,subtree:false});
    sync();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();


// v27: saat mode Kana (flashcard/kuis/tabel) terbuka, sembunyikan menu Kana di atasnya
(function(){
  function sync(){
    const pn=document.getElementById('kana-panel'), pg=document.getElementById('page-kana');
    if(!pn||!pg) return;
    const open = pn.style.display !== 'none' && pn.innerHTML.trim().length > 0;
    const was = pg.classList.contains('in-kana');
    pg.classList.toggle('in-kana', open);
    if (open && !was) window.scrollTo(0,0);
  }
  function init(){
    const pn=document.getElementById('kana-panel'); if(!pn) return;
    new MutationObserver(sync).observe(pn,{childList:true,attributes:true,attributeFilter:['style']});
    sync();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();


// ── Setelan: Tes Suara Jepang (untuk soal Choukai di Simulasi Ujian) ──
function _jpVoices() {
    if (!('speechSynthesis' in window)) return [];
    return (speechSynthesis.getVoices() || []).filter(v => /^ja([-_]|$)/i.test(v.lang || ''));
}
function _jpVoiceRefresh() {
    const desc = document.getElementById('jp-voice-desc');
    const st = document.getElementById('jp-voice-state');
    if (!desc || !st) return;
    if (!('speechSynthesis' in window)) {
        desc.textContent = T('settings.voice.unsupported', 'Browser ini tidak mendukung suara');
        st.textContent = T('settings.voice.no', 'Tidak ada');
        st.dataset.s = 'no';
        return;
    }
    const v = _jpVoices();
    if (v.length) {
        desc.textContent = T('settings.voice.found', 'Terdeteksi') + ': ' + (v[0].name || 'ja-JP');
        st.textContent = T('settings.voice.ready', 'Terpasang');
        st.dataset.s = 'ok';
    } else {
        desc.textContent = T('settings.voice.maybe', 'Belum terdeteksi. Ketuk untuk tes.');
        st.textContent = T('settings.voice.test', 'Tes');
        st.dataset.s = '';
    }
}
function _jpVoiceHelp(show) {
    const box = document.getElementById('jp-voice-help');
    if (!box) return;
    if (!show) { box.style.display = 'none'; return; }
    box.innerHTML =
        '<div class="jvh-title">' + T('settings.voice.helpTitle', 'Suara Jepang belum terpasang') + '</div>' +
        '<div class="jvh-row"><b>Android</b><span>' + T('settings.voice.helpAndroid', 'Setelan > Sistem > Bahasa > Output text-to-speech > Mesin Google > Instal data suara > Jepang. Lalu ketuk Tes lagi.') + '</span></div>' +
        '<div class="jvh-row"><b>iPhone / iPad</b><span>' + T('settings.voice.helpIos', 'Setelan > Aksesibilitas > Konten Ucapan > Suara > Jepang, lalu unduh satu suara.') + '</span></div>';
    box.style.display = 'block';
}
function testJapaneseVoice() {
    const st = document.getElementById('jp-voice-state');
    if (!('speechSynthesis' in window)) { _jpVoiceRefresh(); _jpVoiceHelp(true); return; }
    speechSynthesis.cancel();
    let started = false, errored = false;
    const u = new SpeechSynthesisUtterance('こんにちは。これは、日本語の音声テストです。');
    u.lang = 'ja-JP'; u.rate = 0.9;
    const v = _jpVoices();
    if (v.length) u.voice = v[0];
    u.onstart = () => { started = true; };
    u.onerror = () => { errored = true; };
    if (st) { st.textContent = T('settings.voice.playing', 'Memutar…'); st.dataset.s = ''; }
    speechSynthesis.speak(u);
    // Beberapa HP tidak melaporkan daftar suara tapi tetap bisa bicara; tunggu event start dulu
    setTimeout(() => {
        const desc = document.getElementById('jp-voice-desc');
        const set = (txt, s, d) => { if (st) { st.textContent = txt; st.dataset.s = s; } if (desc && d) desc.textContent = d; };
        if (!started || errored) {
            set(T('settings.voice.no', 'Tidak ada'), 'no', T('settings.voice.missing', 'Suara Jepang belum terpasang'));
            _jpVoiceHelp(true);
        } else if (!_jpVoices().length) {
            set(T('settings.voice.unsure', 'Cek telinga'), '', T('settings.voice.unsureDesc', 'Suara berbunyi tapi tidak terdeteksi sebagai Jepang. Dengarkan apakah terdengar Jepang.'));
            _jpVoiceHelp(true);
        } else {
            set(T('settings.voice.ready', 'Terpasang'), 'ok', T('settings.voice.found', 'Terdeteksi') + ': ' + (_jpVoices()[0].name || 'ja-JP'));
            _jpVoiceHelp(false);
        }
    }, 1800);
}
if ('speechSynthesis' in window) {
    try { speechSynthesis.addEventListener('voiceschanged', _jpVoiceRefresh); } catch (e) {}
}
document.addEventListener('DOMContentLoaded', () => { _jpVoiceRefresh(); setTimeout(_jpVoiceRefresh, 800); });
