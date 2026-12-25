import { LEVEL_CONFIG, PACKAGES, shuffleArray, pickRandomPackage } from "./data.js";
import {
  isFirebaseConfigured,
  watchAuthState,
  loginWithEmail,
  registerWithEmail,
  logout as firebaseLogout,
  resetPassword,
  checkAccessStatus,
  cacheAccessStatus,
  readCachedAccessStatus,
  clearAccessCache,
  getHostState,
  postToHost,
} from "./bridge.js";

// ============================================================
// JLPT Simulation — App State & Screen Controller (v5)
// Alur: Home (daftar level) → Room (jumlah soal + mulai) → Exam → Result
// Profil nama tersimpan lokal (localStorage), dipakai untuk sertifikat.
// ============================================================

const PROFILE_KEY = "jlptSimProfileName";

const QUESTION_MODES = {
  cepat: { label: "Quick Practice", fraction: 0.4 },
  sedang: { label: "Medium Practice", fraction: 0.7 },
  lengkap: { label: "Full Exam", fraction: 1.0 },
};

const MAX_AUDIO_PLAYS = 2;

// ---- Ikon minimalis (inline SVG, bukan emoji) ----
const ICON_SPEAKER = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M18.5 5.5a9 9 0 0 1 0 13"></path></svg>`;
const ICON_LOCK = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
const ICON_WARNING = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;

// ---- Profil lokal (localStorage) ----
function getProfileName() {
  try {
    return (localStorage.getItem(PROFILE_KEY) || "").trim();
  } catch {
    return "";
  }
}
function setProfileName(name) {
  try {
    localStorage.setItem(PROFILE_KEY, name.trim());
  } catch {
    // localStorage tidak tersedia (mode private/incognito ekstrem) — abaikan
  }
}
function clearProfileName() {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    // no-op
  }
}

const state = {
  stage: "loading",
  level: null,
  questionMode: "lengkap",
  pkgIdx: -1,
  profileReturnScreen: "home",
  pkg: null,
  shuffledQuestions: null,
  phaseIdx: 0,
  qIdx: 0,
  answers: {},
  timeLeft: 0,
  timerHandle: null,
  playCounts: {},
  audioListened: {},
  audioFailedFor: {},
  authUser: null,
  isGuest: false,
  hasAccess: false,
  isPremiumMNN: false,
  jlptSimAccess: false,
  memberId: null,
  authMode: "login",
};

// Elements of the removed login / paywall / profile screens resolve to detached stubs so the legacy handlers stay inert.
const $ = (id) => document.getElementById(id) || document.createElement("div");

const el = {
  updateToast: document.getElementById("update-toast"),
  btnUpdateRefresh: document.getElementById("btn-update-refresh"),
  loading: document.getElementById("screen-loading"),
  auth: $("screen-auth"),
  paywall: $("screen-paywall"),
  home: document.getElementById("screen-home"),
  room: document.getElementById("screen-room"),
  profile: $("screen-profile"),
  history: $("screen-history"),
  exam: document.getElementById("screen-exam"),
  result: document.getElementById("screen-result"),

  loadingText: document.getElementById("loading-text"),

  authTabs: document.querySelectorAll(".auth-tab"),
  authCoverSub: $("auth-cover-sub"),
  inputAuthEmail: $("input-auth-email"),
  inputAuthPassword: $("input-auth-password"),
  authError: $("auth-error"),
  btnAuthSubmit: $("btn-auth-submit"),
  btnAuthForgot: $("btn-auth-forgot"),
  btnGuestContinue: $("btn-guest-continue"),
  authConfigHint: $("auth-config-hint"),

  paywallEmail: $("paywall-email"),
  paymentAmount: $("payment-amount"),
  paymentQrisImg: $("payment-qris-img"),
  paymentBankInfo: $("payment-bank-info"),
  btnConfirmWhatsapp: $("btn-confirm-whatsapp"),
  btnUpgrade: $("btn-upgrade"),
  btnRecheckPremium: $("btn-recheck-premium"),
  btnPaywallLogout: $("btn-paywall-logout"),


  accountInfoCard: $("account-info-card"),

  headerGreeting: document.getElementById("header-greeting"),
  btnProfileHeader: $("btn-profile"),
  btnThemeToggle: $("btn-theme-toggle"),
  btnHelp: document.getElementById("btn-help"),
  tutorialCard: document.getElementById("tutorial-card"),
  btnTutorialClose: document.getElementById("btn-tutorial-close"),
  btnTutorialOk: document.getElementById("btn-tutorial-ok"),
  tipText: document.getElementById("tip-text"),
  toastStack: document.getElementById("toast-stack"),
  levelCards: document.getElementById("level-cards"),

  btnRoomBack: document.getElementById("btn-room-back"),
  roomLevelTag: document.getElementById("room-level-tag"),
  roomTitle: document.getElementById("room-title"),
  roomPhaseList: document.getElementById("room-phase-list"),
  roomRequirement: document.getElementById("room-requirement"),
  countCaption: $("count-caption"),
  scoringNote: $("scoring-note"),
  roomLastScore: $("room-last-score"),
  roomVoiceWarning: document.getElementById("room-voice-warning"),
  voiceGuideOverlay: document.getElementById("voice-guide-overlay"),
  voiceGuideSteps: document.getElementById("voice-guide-steps"),
  btnVoiceGuideSettings: document.getElementById("btn-voice-guide-settings"),
  btnVoiceGuideClose: document.getElementById("btn-voice-guide-close"),
  countOptions: document.getElementById("count-options"),
  profileSummary: $("profile-summary"),
  btnStart: document.getElementById("btn-start"),
  inputRoomName: document.getElementById("input-room-name"),
  examStats: document.getElementById("exam-stats"),

  btnProfileBack: $("btn-profile-back"),
  inputProfileName: $("input-profile-name"),
  btnProfileSave: $("btn-profile-save"),
  btnProfileLogout: $("btn-profile-logout"),
  btnProfileHistory: $("btn-profile-history"),
  btnHistoryBack: $("btn-history-back"),
  btnHistoryClear: document.getElementById("btn-history-clear"),
  historyFilter: document.getElementById("history-filter"),
  historySummary: document.getElementById("history-summary"),
  historyList: document.getElementById("history-list"),

  examLevelTag: document.getElementById("exam-level-tag"),
  examSectionLabel: document.getElementById("exam-section-label"),
  timerValue: document.getElementById("timer-value"),
  progressTrack: document.getElementById("progress-track"),
  sectionCounter: document.getElementById("section-counter"),
  qText: document.getElementById("q-text"),
  qExtra: document.getElementById("q-extra"),
  optionsGrid: document.getElementById("options-grid"),
  btnPrev: document.getElementById("btn-prev"),
  btnFinishSession: document.getElementById("btn-finish-session"),
  btnNext: document.getElementById("btn-next"),

  resultScoreView: document.getElementById("result-score-view"),
  certificateView: document.getElementById("certificate-view"),
  btnRestart: document.getElementById("btn-restart"),
  btnPrint: document.getElementById("btn-print"),

  confirmOverlay: document.getElementById("confirm-overlay"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmOk: document.getElementById("confirm-ok"),
  confirmCancel: document.getElementById("confirm-cancel"),
};

const SCREEN_NAMES = ["loading", "home", "room", "exam", "result"];

function showScreen(name) {
  state.stage = name;
  postToHost("stage", { stage: name });   // lets the host warn before leaving a running exam
  if (name === "home" && typeof renderHomeExtras === "function") { try { renderHomeExtras(); } catch (e) {} }
  SCREEN_NAMES.forEach((s) => el[s].classList.remove("active"));
  el[name].classList.add("active");
  window.scrollTo(0, 0);
}

// ==================== NAVIGASI TOMBOL BACK (Android/gesture/PWA) ====================
// Tanpa ini, tombol back OS / gesture-back di PWA langsung MENUTUP APP
// begitu ditekan, karena app single-page ini tidak pernah menambah entry
// di history browser — jadi tidak ada "halaman sebelumnya" buat balik.
//
// Caranya: tiap kali pindah ke layar "dalam" (bukan Home/Auth), kita push
// satu entry dummy ke history via pushNavScreen(). Begitu back ditekan,
// event popstate menangkapnya duluan (bukan langsung keluar app) — kita
// lihat layar apa yang lagi ditinggalkan (navStack), lalu tampilkan layar
// sebelumnya. Selama masih ada isi di navStack, kita pasang lagi 1 dummy
// biar back berikutnya tetap ke-tangkep. Begitu navStack kosong (balik ke
// Home/Auth), kita berhenti — back selanjutnya baru benar-benar keluar
// dari app, seperti perilaku wajar aplikasi lain.
const navStack = [];

function pushNavScreen(name) {
  navStack.push(name);
  history.pushState({ jlptNav: true }, "", "");
  showScreen(name);
}

function replaceNavScreen(name) {
  // Ganti layar di kedalaman yang sama (mis. ujian selesai -> hasil),
  // tanpa nambah entry history baru / butuh 1 tombol back ekstra.
  if (navStack.length > 0) {
    navStack[navStack.length - 1] = name;
    history.replaceState({ jlptNav: true }, "", "");
  } else {
    navStack.push(name);
    history.pushState({ jlptNav: true }, "", "");
  }
  showScreen(name);
}

function popNavScreen(target) {
  // Dipakai tombol ‹ back DI DALAM UI (bukan tombol back OS) — supaya
  // tetap sinkron dengan navStack untuk tombol back OS berikutnya.
  if (navStack.length > 0) navStack.pop();
  showScreen(target);
}

function clearNavStack() {
  // Dipakai saat "reset" ke layar akar (login sukses, logout, restart
  // setelah ujian selesai, dll). Entry dummy fisik yang mungkin masih
  // tersisa di history browser tidak masalah — paling cuma bikin 1-2
  // tombol back "kosong" (tidak kelihatan efeknya) sebelum akhirnya app
  // benar-benar keluar, jauh lebih aman daripada logic rumit buat
  // membersihkan history secara paksa.
  navStack.length = 0;
}

function homeOrAuthTarget() {
  return state.authUser || state.isGuest ? "home" : "auth";
}

window.addEventListener("popstate", () => {
  if (navStack.length === 0) return; // sudah di layar akar — biarkan back keluar app seperti biasa

  const leaving = navStack.pop();

  if (leaving === "exam") {
    // Ujian lagi jalan — jangan langsung pindah layar. Pasang lagi
    // dummy-nya (biar back berikutnya masih ke-tangkep selama user belum
    // jawab dialog), lalu tanya konfirmasi dulu.
    navStack.push("exam");
    history.pushState({ jlptNav: true }, "", "");
    confirmExitExamViaBack();
    return;
  }

  const target = navStack.length > 0 ? navStack[navStack.length - 1] : homeOrAuthTarget();
  showScreen(target);
  if (navStack.length > 0) {
    history.pushState({ jlptNav: true }, "", "");
  }
});

async function confirmExitExamViaBack() {
  const wasRunning = !!state.timerHandle;
  stopTimer();
  const ok = await showConfirm("Leave the exam now? Your progress in this exam will be lost.");
  if (ok) {
    navStack.pop(); // buang "exam" beneran
    const target = navStack.length > 0 ? navStack[navStack.length - 1] : homeOrAuthTarget();
    showScreen(target);
    if (navStack.length > 0) {
      history.pushState({ jlptNav: true }, "", "");
    }
  } else if (wasRunning) {
    startTimer();
  }
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = Math.floor(sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

// ---------------- Custom Confirm Modal (bukan native browser confirm) ----------------
function showConfirm(message) {
  return new Promise((resolve) => {
    el.confirmMessage.textContent = message;
    el.confirmOverlay.hidden = false;
    el.confirmOverlay.style.display = "flex";

    const cleanup = (result) => {
      el.confirmOverlay.hidden = true;
      el.confirmOverlay.style.display = "none";
      el.confirmOk.removeEventListener("click", onOk);
      el.confirmCancel.removeEventListener("click", onCancel);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);

    el.confirmOk.addEventListener("click", onOk);
    el.confirmCancel.addEventListener("click", onCancel);
  });
}

// ==================== TEMA TERANG/GELAP ====================
// Sistemnya sama seperti MNN Learning: mode terang = hero navy,
// mode gelap = hero merah brand (lihat --header-bg di styles.css).
const THEME_KEY = "jlpt_sim_theme";

function applyTheme(isDark) {
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", isDark ? "#7A211F" : "#16283F");
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (e) {}
  const isDark = saved
    ? saved === "dark"
    : window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(isDark);
}

el.btnThemeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") !== "dark";
  applyTheme(isDark);
  try {
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  } catch (e) {}
});

initTheme();

// ==================== TOAST / SNACKBAR ====================
function showToast(message) {
  if (!el.toastStack) return;
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  el.toastStack.appendChild(node);
  setTimeout(() => {
    node.classList.add("toast-out");
    setTimeout(() => node.remove(), 220);
  }, 2200);
}

// ==================== RIWAYAT SKOR TERAKHIR (per level, localStorage) ====================
const LAST_SCORE_KEY = "jlpt_sim_last_scores";

function saveLastScore(level, res, totalMax) {
  let all = {};
  try {
    all = JSON.parse(localStorage.getItem(LAST_SCORE_KEY) || "{}");
  } catch (e) {}
  all[level] = {
    passed: res.passed,
    total: res.total,
    totalMax,
    date: Date.now(),
  };
  try {
    localStorage.setItem(LAST_SCORE_KEY, JSON.stringify(all));
  } catch (e) {}
}

function getLastScore(level) {
  try {
    const all = JSON.parse(localStorage.getItem(LAST_SCORE_KEY) || "{}");
    return all[level] || null;
  } catch (e) {
    return null;
  }
}

function formatLastScoreDate(ts) {
  const diffMs = Date.now() - ts;
  const diffDay = Math.floor(diffMs / 86400000);
  if (diffDay <= 0) return "today";
  if (diffDay === 1) return "yesterday";
  if (diffDay < 7) return `${diffDay} days ago`;
  return new Date(ts).toLocaleDateString("en-US", { day: "numeric", month: "short" });
}


// ==================== RIWAYAT HASIL SIMULASI (daftar lengkap, localStorage) ====================
// Beda dari "skor terakhir" di atas (cuma 1 entri per level, dipakai kartu di
// Room): ini menyimpan SEMUA percobaan terbaru (maks 50) supaya user bisa lihat
// perkembangan dari waktu ke waktu. Sifatnya lokal per perangkat, sama seperti
// profil nama — ganti HP/browser = riwayat mulai dari nol.
const HISTORY_KEY = "jlpt_sim_history";
const HISTORY_MAX = 50;

function readHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function writeHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch (e) {
    // localStorage penuh/tidak tersedia — riwayat opsional, abaikan
  }
}

function addHistoryEntry(level, res, cfg) {
  const jft = isJFT(level);
  const tone = jft ? jftBand(res.sectionScores.scaled_score).tone : res.passed ? "pass" : "fail";
  const entry = {
    level,
    date: Date.now(),
    total: res.total,
    totalMax: cfg.totalMax,
    passed: res.passed,
    tone,
    band: jft ? jftBand(res.sectionScores.scaled_score).code : "",
    mode: QUESTION_MODES[state.questionMode] ? QUESTION_MODES[state.questionMode].label : "",
    pkg: state.pkg ? pkgName(state.pkg) : "",
  };
  const list = readHistory();
  list.unshift(entry);
  writeHistory(list.slice(0, HISTORY_MAX));
}

const HISTORY_LEVEL_ORDER = ["JFT", "N5", "N4", "N3", "N2", "N1"];
let historyFilterLevel = "ALL";

function historyLevelLabel(level) {
  return level === "JFT" ? "JFT" : level;
}

function historyVerdictLabel(e) {
  if (e.level === "JFT") return e.band || (e.passed ? "Pass" : "Not Yet");
  return e.passed ? "Pass" : "Not Yet";
}

function formatHistoryDate(ts) {
  const d = new Date(ts);
  const date = d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }).replace(".", ":");
  return `${date} · ${time}`;
}

function renderHistory() {
  const all = readHistory();
  const levelsPresent = HISTORY_LEVEL_ORDER.filter((l) => all.some((e) => e.level === l));
  if (historyFilterLevel !== "ALL" && !levelsPresent.includes(historyFilterLevel)) {
    historyFilterLevel = "ALL";
  }

  // Filter chip cuma muncul kalau ada lebih dari 1 level yang pernah dicoba
  el.historyFilter.innerHTML =
    levelsPresent.length > 1
      ? ["ALL", ...levelsPresent]
          .map(
            (l) =>
              `<button type="button" class="history-chip${l === historyFilterLevel ? " active" : ""}" data-level="${l}">${
                l === "ALL" ? "All" : historyLevelLabel(l)
              }</button>`
          )
          .join("")
      : "";

  const shown = historyFilterLevel === "ALL" ? all : all.filter((e) => e.level === historyFilterLevel);
  el.btnHistoryClear.style.display = all.length ? "" : "none";

  if (!shown.length) {
    el.historySummary.innerHTML = "";
    el.historyList.innerHTML = `
      <div class="history-empty">
        <p class="history-empty-title">No history yet</p>
        <p class="history-empty-text">Finish a simulation and your result will be recorded here.</p>
      </div>`;
    return;
  }

  const passedCount = shown.filter((e) => e.passed).length;
  const singleLevel = historyFilterLevel !== "ALL";
  const best = singleLevel ? shown.reduce((a, b) => (b.total > a.total ? b : a)) : null;
  el.historySummary.innerHTML = `
    <div class="history-stats">
      <div class="history-stat"><div class="history-stat-value">${shown.length}</div><div class="history-stat-label">Simulations</div></div>
      <div class="history-stat"><div class="history-stat-value">${passedCount}</div><div class="history-stat-label">Passed</div></div>
      ${
        best
          ? `<div class="history-stat"><div class="history-stat-value">${best.total}<span class="history-stat-max">/${best.totalMax}</span></div><div class="history-stat-label">Best score</div></div>`
          : ""
      }
    </div>`;

  el.historyList.innerHTML = shown
    .map(
      (e) => `
      <div class="history-item">
        <div class="level-badge ${e.level.toLowerCase()}">${historyLevelLabel(e.level)}</div>
        <div class="history-item-main">
          <div class="history-item-score">${e.total}<span class="history-item-max"> / ${e.totalMax}</span></div>
          <div class="history-item-meta">${formatHistoryDate(e.date)}${e.mode ? " · " + e.mode : ""}</div>
        </div>
        <span class="history-pill ${e.tone || (e.passed ? "pass" : "fail")}">${historyVerdictLabel(e)}</span>
      </div>`
    )
    .join("");
}

function openHistoryScreen() {
  historyFilterLevel = "ALL";
  renderHistory();
  pushNavScreen("history");
}

el.historyFilter.addEventListener("click", (ev) => {
  const chip = ev.target.closest(".history-chip");
  if (!chip) return;
  historyFilterLevel = chip.dataset.level;
  renderHistory();
});

el.btnProfileHistory.addEventListener("click", openHistoryScreen);
el.btnHistoryBack.addEventListener("click", () => popNavScreen("profile"));
el.btnHistoryClear.addEventListener("click", async () => {
  const ok = await showConfirm("Delete all simulation history on this device? This cannot be undone.");
  if (!ok) return;
  writeHistory([]);
  try {
    localStorage.removeItem(LAST_SCORE_KEY);
  } catch (e) {}
  renderHistory();
  showToast("History cleared");
});


// ==================== KONFETI (saat lulus ujian) ====================
// Dibikin murni DOM + CSS (bukan library) — beberapa potongan kertas warna
// jatuh dari atas, lalu otomatis dibuang dari DOM setelah animasinya kelar.
const CONFETTI_COLORS = ["#16283F", "#B3302E", "#5B7A9D", "#F4C542", "#1E8E4F"];
function fireConfetti() {
  const container = document.createElement("div");
  container.className = "confetti-container";
  document.body.appendChild(container);

  const pieceCount = 44;
  for (let i = 0; i < pieceCount; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const left = Math.random() * 100;
    const delay = Math.random() * 0.3;
    const duration = 1.6 + Math.random() * 1.1;
    const drift = (Math.random() - 0.5) * 120;
    const rotate = 360 + Math.random() * 360;
    piece.style.background = color;
    piece.style.left = `${left}%`;
    piece.style.animationDelay = `${delay}s`;
    piece.style.animationDuration = `${duration}s`;
    piece.style.setProperty("--drift", `${drift}px`);
    piece.style.setProperty("--rotate", `${rotate}deg`);
    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 3200);
}

// ==================== SOUND EFEK TOMBOL ====================
// Bunyi klik pendek & halus tiap kali tombol dipencet. Disintesis langsung
// pakai Web Audio API (bukan file .mp3) supaya tidak nambah beban unduh/
// cache PWA dan tetap jalan walau offline. AudioContext baru dibuat/di-
// resume di dalam event klik pertama — browser (terutama iOS Safari)
// mewajibkan audio pertama kali dipicu dari gesture user asli.
let audioCtx = null;
function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playClickSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.07);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

// Delegasi 1 listener global di document (capture phase) — otomatis
// kepakai buat tombol yang dibuat belakangan lewat innerHTML juga (kartu
// level, pilihan jawaban, dll), tidak perlu pasang listener manual satu-
// satu tiap tombol. Hampir semua elemen interaktif di app ini memang
// <button> asli, jadi selector "button" saja sudah mencakup mayoritas;
// dua link <a> yang dipakai sebagai tombol ditambahkan eksplisit.
const CLICK_SOUND_SELECTOR = "button, a.start-btn, #btn-confirm-whatsapp";
document.addEventListener(
  "click",
  (e) => {
    const target = e.target.closest(CLICK_SOUND_SELECTOR);
    if (!target || target.disabled) return;
    playClickSound();
  },
  { capture: true }
);


// Pakai project Firebase yang sama dengan MNN Learning, supaya user
// yang sudah premium di MNN Learning otomatis bisa akses app ini juga.
// Status premium dibaca dari Firestore: users/{uid}.isPremium

const AUTH_ERROR_MESSAGES = {
  "auth/invalid-email": "Invalid email format.",
  "auth/user-not-found": "No account found with this email.",
  "auth/wrong-password": "Wrong password.",
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/email-already-in-use": "This email is already registered. Try signing in.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Try again in a moment.",
  "auth/network-request-failed": "No internet connection. Check your network.",
  "auth/missing-password": "Please enter a password.",
};

function friendlyAuthError(err) {
  return AUTH_ERROR_MESSAGES[err?.code] || "Something went wrong. Please try again.";
}

function showAuthError(msg) {
  el.authError.textContent = msg;
  el.authError.hidden = false;
}
function clearAuthError() {
  el.authError.hidden = true;
  el.authError.textContent = "";
}

el.authTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    state.authMode = tab.dataset.mode;
    el.authTabs.forEach((t) => t.classList.toggle("active", t === tab));
    el.btnAuthSubmit.textContent = state.authMode === "login" ? "Sign in" : "Sign up";
    // Sekalian benerin: subtitle di cover dulu statis ("Masuk dengan akun
    // MNN Learning kamu.") walau lagi di tab "Daftar" — nggak nyambung.
    if (el.authCoverSub) {
      el.authCoverSub.textContent =
        state.authMode === "login" ? "Sign in with your MNN Learning account." : "Sign up with your email to start.";
    }
    clearAuthError();
  });
});

el.btnAuthSubmit.addEventListener("click", async () => {
  clearAuthError();
  const email = el.inputAuthEmail.value.trim();
  const password = el.inputAuthPassword.value;
  if (!email || !password) {
    showAuthError("Enter your email and password first.");
    return;
  }
  el.btnAuthSubmit.disabled = true;
  try {
    if (state.authMode === "login") {
      await loginWithEmail(email, password);
    } else {
      await registerWithEmail(email, password);
    }
    // onAuthStateChanged (watchAuthState) akan otomatis handle routing setelah ini
  } catch (err) {
    showAuthError(friendlyAuthError(err));
  } finally {
    el.btnAuthSubmit.disabled = false;
  }
});

el.btnAuthForgot.addEventListener("click", async () => {
  clearAuthError();
  const email = el.inputAuthEmail.value.trim();
  if (!email) {
    showAuthError("Enter your email first, then tap \"Forgot password?\" again.");
    return;
  }
  try {
    await resetPassword(email);
    showAuthError("Password reset email sent. Check your inbox.");
  } catch (err) {
    showAuthError(friendlyAuthError(err));
  }
});

function renderPaywallWhatsAppLink() {}

// ---- ID ramah tampilan (bukan UID Firebase mentah) ----
// Prioritas: pakai memberId asli dari MNN Learning kalau user itu
// sudah pernah daftar di sana (format apa adanya, misal "MNN-23124" —
// JLPT Simulation TIDAK membuat/menimpa field ini, cuma membaca).
// Kalau belum ada (akun baru murni dari JLPT Simulation, belum
// terhubung ke MNN Learning), fallback ke kode referensi turunan dari
// UID yang deterministik (UID yang sama selalu hasilkan kode yang sama)
// supaya tetap konsisten dipakai user & bisa dicocokkan admin, tapi
// jelas ditandai berbeda dari memberId asli.
function shortRefFromUid(uid) {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  const num = hash % 100000;
  return `EXAM-${String(num).padStart(5, "0")}`;
}

function getFriendlyId() {
  if (state.memberId) return state.memberId;
  if (state.authUser) return shortRefFromUid(state.authUser.uid);
  return "-";
}

function renderAccountInfo() {
  const user = state.authUser;
  if (!user) {
    el.accountInfoCard.innerHTML = state.isGuest
      ? `<div class="account-row"><span>Mode</span><span class="premium-badge">Guest — sign in to start an exam</span></div>`
      : "";
    return;
  }
  const statusLabel = state.isPremiumMNN
    ? "MNN Learning Premium"
    : state.jlptSimAccess
    ? "Exam Simulation access"
    : state.hasAccess
    ? "Active"
    : "N5 only (Free)";
  const idRow = state.memberId
    ? `<div class="account-row"><span>Member ID</span><span>${state.memberId}</span></div>`
    : `<div class="account-row"><span>Reference code</span><span>${getFriendlyId()}</span></div>`;
  el.accountInfoCard.innerHTML = `
    <div class="account-row"><span>Email</span><span>${user.email}</span></div>
    ${idRow}
    <div class="account-row"><span>Status</span><span class="premium-badge">${statusLabel}</span></div>
  `;
}

async function runAccessCheck(user) {
  // Cek proaktif: browser sudah tahu tidak ada koneksi sama sekali ->
  // jangan buang waktu nembak Firestore, langsung pakai cache.
  if (navigator.onLine === false) {
    const cached = readCachedAccessStatus(user.uid);
    return cached
      ? { ...cached, fromCache: true }
      : { hasAccess: false, isPremiumMNN: false, jlptSimAccess: false, memberId: null, fromCache: true, noCacheYet: true };
  }

  const result = await checkAccessStatus(user.uid);

  // [FIX] Sebelumnya cuma nge-cek result.error === "unknown_error" atau
  // "network_error" — padahal Firestore SDK sebenarnya melempar kode
  // seperti "unavailable" (paling umum saat offline/koneksi buruk),
  // "deadline-exceeded", dsb. Kode-kode itu TIDAK PERNAH cocok dengan
  // pengecekan lama, jadi fallback ke cache offline nyaris tidak pernah
  // ke-trigger lewat jalur ini — cuma jalur navigator.onLine di atas
  // yang jalan, padahal itu tidak selalu akurat (mis. connect ke WiFi
  // tanpa akses internet nyata). Sekarang: error APA PUN dari Firestore
  // (bukan "user_doc_not_found", yang itu status valid bukan error
  // koneksi) dianggap layak fallback ke cache — lebih aman daripada
  // salah mengunci user yang sebenarnya premium hanya karena koneksi
  // lagi tidak stabil.
  const isConnectivityError = result.error && result.error !== "user_doc_not_found" && result.error !== "firebase_not_configured";
  if (isConnectivityError) {
    const cached = readCachedAccessStatus(user.uid);
    if (cached) {
      return { ...cached, fromCache: true };
    }
    // Tidak ada cache sama sekali (belum pernah online) — tidak bisa
    // dipastikan, jangan diam-diam anggap gratis; tandai noCacheYet
    // supaya UI bisa kasih tahu user apa adanya.
    return { hasAccess: false, isPremiumMNN: false, jlptSimAccess: false, memberId: null, fromCache: true, noCacheYet: true };
  }

  cacheAccessStatus(user.uid, result);
  return {
    hasAccess: result.hasAccess,
    isPremiumMNN: result.isPremiumMNN,
    jlptSimAccess: result.jlptSimAccess,
    memberId: result.memberId,
    fromCache: false,
  };
}

async function handleAuthChange(user) {
  state.authUser = user;
  state.isGuest = false; // event auth asli dari Firebase selalu keluar dari mode tamu

  if (!user) {
    state.hasAccess = false;
    state.isPremiumMNN = false;
    state.jlptSimAccess = false;
    state.memberId = null;
    clearAuthError();
    enterGuestMode();
    return;
  }

  el.loadingText.textContent = "Preparing the simulation…";
  clearNavStack();
  showScreen("loading");

  const { hasAccess, isPremiumMNN, jlptSimAccess, memberId, fromCache, noCacheYet } = await runAccessCheck(user);
  state.hasAccess = hasAccess;
  state.isPremiumMNN = isPremiumMNN;
  state.jlptSimAccess = jlptSimAccess;
  state.memberId = memberId;

  if (noCacheYet) {
    showToast("You are offline and your access status has never been saved — connect to the internet once to verify.");
  } else if (fromCache) {
    showToast("You are offline — using your last saved access status.");
  }

  // [UPDATE] N5 sekarang selalu terbuka untuk siapa pun yang login, jadi
  // user TIDAK lagi diblokir total ke layar paywall hanya karena belum
  // premium/beli akses JLPT — mereka tetap masuk ke Home, cuma level
  // N4-N1 yang terkunci (lihat updateLevelLocks()). Layar paywall
  // sekarang dipicu kontekstual, waktu user coba buka level yang terkunci.
  renderAccountInfo();
  renderHeaderGreeting();
  updateLevelLocks();
  renderHomeExtras();
  clearNavStack();
  showScreen("home");
}

// ---- Mode Tamu — coba app tanpa akun, cuma N5 & tidak bisa mulai ujian ----
function enterGuestMode() {
  clearAuthError();
  state.authUser = null;
  state.isGuest = true;
  state.hasAccess = false;
  state.isPremiumMNN = false;
  state.jlptSimAccess = false;
  state.memberId = null;
  renderAccountInfo();
  renderHeaderGreeting();
  updateLevelLocks();
  renderHomeExtras();
  clearNavStack();
  showScreen("home");
}

el.btnGuestContinue.addEventListener("click", enterGuestMode);

// ---- Kunci per-level: N5 selalu terbuka, level lain butuh hasAccess ----
// N5 gratis; N4 & JFT-Basic = Premium; N3/N2/N1 tidak ada di sini (pakai app JLPT Simulation / APK).
const EXTERNAL_LEVELS = ["N3", "N2", "N1"];
function isExternalLevel(level) { return EXTERNAL_LEVELS.includes(level); }
function isLevelLocked(level) {
  if (level === "N5") return false;
  if (isExternalLevel(level)) return true;
  return !state.hasAccess;
}

// ---- Jumlah paket di kartu level dihitung dari data (v8.32) ----
// Dulu teks "N paket soal" di index.html ditulis manual, jadi JFT tetap tertulis
// "3 paket" padahal paketnya sudah 7. Sekarang angkanya diambil dari PACKAGES
// setiap app dibuka — menambah paket di data.js otomatis memperbarui kartu.
function syncPackageCounts() {
  el.levelCards.querySelectorAll(".level-card").forEach((card) => {
    const pkgs = PACKAGES[card.dataset.level];
    const subEl = card.querySelector(".level-sub");
    if (!pkgs || !subEl) return;
    const fresh = subEl.textContent.replace(/\d+ question sets/, `${pkgs.length} question sets`);
    subEl.textContent = fresh;
    delete subEl.dataset.originalText;
  });
}
syncPackageCounts();

function updateLevelLocks() {
  const cards = el.levelCards.querySelectorAll(".level-card");
  cards.forEach((card) => {
    const level = card.dataset.level;
    const locked = isLevelLocked(level);
    card.classList.toggle("locked", locked);
    const badge = card.querySelector(".level-badge");
    if (badge) badge.classList.toggle("locked", locked);
    const rightEl = card.querySelector(".level-right");
    if (rightEl) {
      rightEl.innerHTML = isExternalLevel(level)
        ? `<span class="level-premium level-apk"><span>Via APK</span></span>`
        : locked
        ? `<span class="level-premium">${ICON_LOCK}<span>Premium</span></span>`
        : `<span class="chevron">›</span>`;
    }
  });
  renderLevelBest();
}

// Last attempt per exam, shown on each card
function renderLevelBest() {
  el.levelCards.querySelectorAll(".level-card").forEach((card) => {
    const best = card.querySelector(".level-best");
    if (!best) return;
    const last = getLastScore(card.dataset.level);
    if (!last) { best.hidden = true; return; }
    best.hidden = false;
    best.className = "level-best " + (last.passed ? "pass" : "fail");
    best.textContent = `Last: ${last.total}/${last.totalMax} · ${last.passed ? "Pass" : "Not yet"}`;
  });
}

// Small summary strip on top of the exam list (from local history)
function renderExamStats() {
  const all = readHistory();
  if (!all.length) { el.examStats.innerHTML = ""; return; }
  const passed = all.filter((e) => e.passed).length;
  const rate = Math.round((passed / all.length) * 100);
  el.examStats.innerHTML = `
    <div class="ex-stat"><div class="ex-stat-value">${all.length}</div><div class="ex-stat-label">Attempts</div></div>
    <div class="ex-stat"><div class="ex-stat-value">${passed}</div><div class="ex-stat-label">Passed</div></div>
    <div class="ex-stat"><div class="ex-stat-value">${rate}%</div><div class="ex-stat-label">Pass rate</div></div>`;
}

// ---- Tips harian — ganti tiap kali Home ditampilkan ----
const JLPT_TIPS = [
  "Practicing Choukai (listening) for 10 minutes every day works better than 2 hours once a week.",
  "In the real exam, don't spend too long on one question — move on and come back if you still have time.",
  "Every JLPT section has its own minimum score — a good total is not enough if one section falls below its minimum.",
  "N5–N4 kanji keep appearing at higher levels — master the basics before rushing upward.",
  "For Dokkai (reading), read the question first, then look for the answer in the text — it is faster than reading everything first.",
  "Use 'Quick' when you are short on time, and 'Full' when you want to simulate real exam conditions.",
  "Particles (を、に、で、へ) are a common trap in Bunpou — understand their function instead of memorizing translations.",
  "Listen to the Choukai audio once without looking at the choices, then listen again while checking the options.",
  "Scores here follow the official JLPT structure, so they give a realistic benchmark before the real exam.",
  "Rest well before a simulation — tiredness makes you misread kanji you actually know.",
];

function showRandomTip() {
  if (!el.tipText) return;
  const tip = JLPT_TIPS[Math.floor(Math.random() * JLPT_TIPS.length)];
  el.tipText.textContent = tip;
}

// ---- Tutorial cara ujian — otomatis tampil sekali buat user baru, bisa
// dibuka lagi kapan saja lewat ikon ❓ di header ----
const TUTORIAL_SEEN_KEY = "jlpt_sim_tutorial_seen";

function openTutorialCard() {
  el.tutorialCard.hidden = false;
}
function closeTutorialCard() {
  el.tutorialCard.hidden = true;
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
  } catch (e) {}
}
function maybeShowTutorialForFirstTimeUser() {
  let seen = false;
  try {
    seen = localStorage.getItem(TUTORIAL_SEEN_KEY) === "1";
  } catch (e) {}
  el.tutorialCard.hidden = seen;
}

el.btnHelp.addEventListener("click", openTutorialCard);
el.btnTutorialClose.addEventListener("click", closeTutorialCard);
el.btnTutorialOk.addEventListener("click", closeTutorialCard);

// Dipanggil tiap kali Home ditampilkan (bareng updateLevelLocks()).
function renderHomeExtras() {
  renderExamStats();
  renderLevelBest();
  showRandomTip();
  maybeShowTutorialForFirstTimeUser();
}

// User coba buka level yang terkunci (N4-N1 tanpa akses).
// - Sudah login tapi belum premium/beli akses -> arahkan ke layar paywall.
// - Belum login (tamu) -> minta login/daftar dulu, baru bisa lanjut ke paywall.
async function showApkInfo(level) {
  const okBtn = el.confirmOk, cancelBtn = el.confirmCancel;
  const okOld = okBtn.textContent, cancelDisp = cancelBtn.style.display;
  okBtn.textContent = "Got it";
  cancelBtn.style.display = "none";
  await showConfirm(`JLPT ${level} is not available here. Download the JLPT Simulation app (APK) from the Rawliet.ID website to practise N3, N2 and N1.`);
  okBtn.textContent = okOld;
  cancelBtn.style.display = cancelDisp;
}

function handleLockedLevelClick() {
  if (state.authUser) {
    showToast("N4 and JFT-Basic are part of MNN Learning Premium");
    postToHost("upgrade");
  } else {
    postToHost("need-login");
  }
}

el.btnRecheckPremium.addEventListener("click", async () => {
  if (!state.authUser) return;
  el.btnRecheckPremium.disabled = true;
  el.btnRecheckPremium.textContent = "Checking…";
  const { hasAccess, isPremiumMNN, jlptSimAccess, memberId, fromCache, noCacheYet } = await runAccessCheck(state.authUser);
  state.hasAccess = hasAccess;
  state.isPremiumMNN = isPremiumMNN;
  state.jlptSimAccess = jlptSimAccess;
  state.memberId = memberId;
  el.btnRecheckPremium.disabled = false;
  el.btnRecheckPremium.textContent = "Refresh status";
  if (noCacheYet) {
    showToast("You are offline and your status has never been saved — connect to the internet first.");
  } else if (fromCache) {
    showToast("You are offline — using your last saved access status.");
  }
  if (hasAccess) {
    renderAccountInfo();
    renderHeaderGreeting();
    updateLevelLocks();
    renderHomeExtras();
    clearNavStack();
    showScreen("home");
  } else {
    renderPaywallWhatsAppLink(state.authUser);
  }
});

async function doFullLogout() {
  await firebaseLogout().catch(() => {});
  clearAccessCache();
  state.authUser = null;
  state.isGuest = false;
  state.hasAccess = false;
  state.memberId = null;
  state.isPremiumMNN = false;
  state.jlptSimAccess = false;
  el.inputAuthEmail.value = "";
  el.inputAuthPassword.value = "";
  clearNavStack();
  showScreen("auth");
}

window.addEventListener("mnn-host-state", (e) => {
  const st = e.detail;
  applyTheme(!!st.dark);
  if (st.name && !getProfileName()) setProfileName(st.name);
});

// ==================== HOME ====================
function renderHeaderGreeting() {
  const name = getProfileName();
  el.headerGreeting.textContent = name ? `Hi, ${name}! Timed mock exams with the real exam structure.` : "Timed mock exams that follow the real JLPT and JFT-Basic structure.";
}

el.levelCards.addEventListener("click", (e) => {
  const card = e.target.closest(".level-card");
  if (!card) return;
  const level = card.dataset.level;
  if (isExternalLevel(level)) {
    showApkInfo(level);
    return;
  }
  if (isLevelLocked(level)) {
    handleLockedLevelClick();
    return;
  }
  openRoom(level);
});

el.btnProfileHeader.addEventListener("click", () => {
  state.profileReturnScreen = "home";
  openProfileScreen();
});

// ==================== ROOM ====================
function openRoom(level) {
  state.level = level;
  state.pkgIdx = -1;
  state.questionMode = "lengkap";
  renderRoom();
  pushNavScreen("room");
}

// ---- Durasi ujian = tempo resmi JLPT (v8.26) ----
// Dulu semua level JLPT memakai satu timer 60 menit padahal waktu resmi N5 90 /
// N4 115 / N3 140 menit (jlpt.jp) — tempo app ±25% lebih cepat dari ujian asli.
// Sekarang durasi = jumlah soal sesi × (menit resmi ÷ jumlah soal resmi), jadi
// tempo per soal sama dengan ujian asli (±1,35-1,4 menit/soal) dan otomatis
// menjadi tepat 90/115/140 menit begitu bank soal mencapai jumlah resmi.
// Level tanpa `officialMinutes` (JFT: 60 menit resmi tetap; N2/N1 belum
// diverifikasi) memakai totalDuration × fraction seperti sebelumnya.
function sessionMinutes(cfg, totalQ, fraction) {
  if (cfg.officialMinutes && cfg.officialCounts) {
    const officialQ = Object.values(cfg.officialCounts).reduce((a, b) => a + b, 0);
    return Math.max(15, Math.round((totalQ * cfg.officialMinutes) / officialQ));
  }
  return Math.max(15, Math.round((cfg.totalDuration * fraction) / 60));
}

function estimateCounts(level, fraction) {
  const cfg = LEVEL_CONFIG[level];
  const sample = PACKAGES[level][0].questions;
  let totalQ = 0;
  cfg.phases.forEach((p) => {
    const full = (sample[p.key] || []).length;
    totalQ += Math.max(2, Math.min(full, Math.round(full * fraction)));
  });
  const minutes = sessionMinutes(cfg, totalQ, fraction);
  return { totalQ, minutes };
}

function pkgName(pkg) {
  return String(pkg.title || "").replace(/^(Set|Paket)\s+/i, "");
}

const PHASE_INFO = {
  moji_goi: ["Moji-Goi", "Kanji, vocabulary, particles"],
  expression: ["Bunpou", "Expressions and grammar"],
  choukai: ["Choukai", "Listening to conversations"],
  dokkai: ["Dokkai", "Reading texts, tables and pictures"],
  mojigoi: ["Moji to Goi", "Characters and vocabulary"],
  kaiwa_hyogen: ["Kaiwa to Hyōgen", "Conversation and expressions"],
};

function renderRoom() {
  const level = state.level;
  const cfg = LEVEL_CONFIG[level];

  el.roomLevelTag.textContent = level;
  el.roomTitle.textContent = isJFT(level) ? "JFT-Basic" : `JLPT ${level}`;

  // Exam format: numbered sections + passing rule
  el.roomPhaseList.innerHTML = cfg.phases
    .map((p, i) => {
      const info = PHASE_INFO[p.key] || [p.label.replace(/\s*\(.*$/, ""), ""];
      return `<li class="rm-step"><span class="rm-step-n">${i + 1}</span><div><div class="rm-step-name">${info[0]}</div><div class="rm-step-sub">${info[1]}</div></div></li>`;
    })
    .join("");
  const moveNote = "Within a section you can move back and forth between questions, except Choukai, which only moves forward.";
  el.roomRequirement.textContent = isJFT(level)
    ? `Score scale 10–${cfg.totalMax}. SSW (i) requires a score of 200 or above. ${moveNote}`
    : `Full score ${cfg.totalMax}. To pass you need at least ${cfg.totalPass} in total and the minimum in each category (${cfg.scoreSections
        .map((sec) => `${sec.label} ${sec.passMin} of ${sec.max}`)
        .join(", ")}). ${moveNote}`;

  const hasChoukaiPhase = cfg.phases.some((p) => p.key === "choukai");
  el.roomVoiceWarning.innerHTML =
    hasChoukaiPhase && !hasJapaneseVoice()
      ? `<div class="voice-warning-card">
          <span class="voice-warning-icon">${ICON_WARNING}</span>
          <span class="voice-warning-text">No Japanese voice is installed on this phone — choukai audio may not play.</span>
          <button class="voice-warning-btn" type="button" id="btn-room-voice-guide">Guide</button>
        </div>`
      : "";
  const roomVoiceGuideBtn = document.getElementById("btn-room-voice-guide");
  if (roomVoiceGuideBtn) roomVoiceGuideBtn.addEventListener("click", openVoiceGuide);

  renderPkgOptions();
  renderModeOptions();
  renderRoomHistory();
  el.btnStart.textContent = state.authUser ? "Start simulation" : "Sign in to start";
  renderProfileSummary();
}

function renderPkgOptions() {
  const pkgs = PACKAGES[state.level] || [];
  const chip = (idx, label) =>
    `<button type="button" class="rm-set${state.pkgIdx === idx ? " active" : ""}" data-idx="${idx}">${label}</button>`;
  document.getElementById("pkg-options").innerHTML = chip(-1, "Random") + pkgs.map((p, i) => chip(i, pkgName(p))).join("");
}

function renderModeOptions() {
  el.countOptions.innerHTML = Object.keys(QUESTION_MODES)
    .map((key) => {
      const m = QUESTION_MODES[key];
      const { totalQ, minutes } = estimateCounts(state.level, m.fraction);
      const on = state.questionMode === key;
      return `<button type="button" class="rm-mode${on ? " active" : ""}" data-mode="${key}" role="radio" aria-checked="${on}">
        <span class="rm-radio"></span>
        <span class="rm-mode-text"><span class="rm-mode-name">${m.label}</span><span class="rm-mode-meta">${totalQ} questions · ${minutes} min</span></span>
      </button>`;
    })
    .join("");
}

function renderRoomHistory() {
  const rows = readHistory().filter((e) => e.level === state.level).slice(0, 5);
  const box = document.getElementById("room-history");
  if (!rows.length) {
    box.innerHTML = `<p class="rm-empty">No attempts yet for this exam.</p>`;
    return;
  }
  box.innerHTML = rows
    .map((e) => {
      const d = new Date(e.date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return `<div class="rm-hrow ${e.tone || (e.passed ? "pass" : "fail")}">
        <span class="rm-hrow-l">${e.pkg ? e.pkg + " · " : ""}${e.mode || ""}</span>
        <span class="rm-hrow-r"><b>${e.total}/${e.totalMax}</b> ${historyVerdictLabel(e)} · ${d}</span>
      </div>`;
    })
    .join("");
}

document.getElementById("pkg-options").addEventListener("click", (e) => {
  const btn = e.target.closest(".rm-set");
  if (!btn) return;
  state.pkgIdx = Number(btn.dataset.idx);
  renderPkgOptions();
});

el.countOptions.addEventListener("click", (e) => {
  const btn = e.target.closest(".rm-mode");
  if (!btn) return;
  state.questionMode = btn.dataset.mode;
  renderModeOptions();
});

function renderProfileSummary() {
  el.inputRoomName.value = getProfileName();
  el.inputRoomName.placeholder = state.authUser ? "Your name" : "Sign in to set your name";
}

el.btnRoomBack.addEventListener("click", () => popNavScreen("home"));

el.btnStart.addEventListener("click", () => {
  if (!state.authUser) {
    postToHost("need-login");
    return;
  }
  const name = el.inputRoomName.value.trim();
  if (!name) {
    el.inputRoomName.focus();
    showToast("Enter the name for your certificate");
    return;
  }
  setProfileName(name);
  renderHeaderGreeting();
  startExam();
});

// ==================== PROFILE ====================
function openProfileScreen() {
  const name = getProfileName();
  el.inputProfileName.value = name;
  renderAccountInfo();
  el.btnProfileLogout.textContent = state.authUser ? "Sign out" : "Sign in";
  pushNavScreen("profile");
  el.inputProfileName.focus();
}

el.btnProfileBack.addEventListener("click", () => popNavScreen(state.profileReturnScreen));

el.btnProfileSave.addEventListener("click", () => {
  const name = el.inputProfileName.value.trim();
  if (!name) {
    el.inputProfileName.focus();
    return;
  }
  setProfileName(name);
  renderHeaderGreeting();
  popNavScreen(state.profileReturnScreen);
  if (state.profileReturnScreen === "room" && state.level) renderRoom();
  showToast("Name saved!");
});

el.btnProfileLogout.addEventListener("click", async () => {
  if (!state.authUser) {
    postToHost("need-login");
    return;
  }
  const ok = await showConfirm("Sign out of this account?");
  if (!ok) return;
  await doFullLogout();
});

// ==================== EXAM ====================
function currentPhase() {
  return LEVEL_CONFIG[state.level].phases[state.phaseIdx];
}
function currentQuestions() {
  return state.shuffledQuestions[currentPhase().key] || [];
}

// ---- Pilih soal per sesi dengan porsi soal bergambar terjaga (v8.24) ----
// Dulu: acak semua soal lalu ambil N pertama — di mode Latihan Cepat/Sedang
// soal bergambar bisa habis terbuang sama sekali karena kebetulan. Sekarang
// soal bergambar dipilih sebanding porsinya di sesi itu (minimal 1 kalau
// sesinya punya), sisanya soal biasa, lalu digabung dan DIACAK LAGI supaya
// posisi soal bergambar tetap acak. Mode Lengkap (semua soal) tidak berubah.
function pickPhaseQuestions(full, count) {
  if (count >= full.length) return shuffleArray(full);
  const imgs = full.filter((q) => q.image);
  const rest = full.filter((q) => !q.image);
  const slots = imgs.length
    ? Math.min(imgs.length, count, Math.max(1, Math.round((count * imgs.length) / full.length)))
    : 0;
  return shuffleArray([...shuffleArray(imgs).slice(0, slots), ...shuffleArray(rest).slice(0, count - slots)]);
}

// ---- Acak urutan opsi jawaban (v8.22) ----
// Sebelumnya cuma urutan SOAL yang diacak; opsi tampil persis seperti di
// data.js, dan di data lama jawaban benar menumpuk di opsi ke-1 (±50% di
// N5-N3) — peserta bisa menebak "pilih yang pertama" dan dapat nilai bagus.
// Sekarang tiap soal dibuat SALINAN dengan opsi diacak + indeks `answer`
// dipetakan ulang, jadi data asli di data.js tidak berubah (urutan di file
// tetap bebas, tidak perlu menyebar jawaban benar secara manual).
// Syarat data: opsi tidak boleh merujuk opsi lain lewat posisi ("1 dan 2",
// "semua di atas"). Isi seperti "全部同じ" / "どちらも" aman karena itu isi,
// bukan rujukan posisi. Set SHUFFLE_OPTIONS = false untuk mematikan.
const SHUFFLE_OPTIONS = true;
function shuffleQuestionOptions(q) {
  if (!SHUFFLE_OPTIONS || !Array.isArray(q.options) || typeof q.answer !== "number") return q;
  const order = shuffleArray(q.options.map((_, i) => i));
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

function startExam() {
  const cfg = LEVEL_CONFIG[state.level];
  const fraction = QUESTION_MODES[state.questionMode].fraction;

  state.pkg = state.pkgIdx >= 0 && PACKAGES[state.level][state.pkgIdx] ? PACKAGES[state.level][state.pkgIdx] : pickRandomPackage(state.level);
  state.shuffledQuestions = {};
  cfg.phases.forEach((p) => {
    const full = state.pkg.questions[p.key] || [];
    const count = Math.max(2, Math.min(full.length, Math.round(full.length * fraction)));
    state.shuffledQuestions[p.key] = pickPhaseQuestions(full, count).map(shuffleQuestionOptions);
  });

  state.answers = {};
  state.phaseIdx = 0;
  state.qIdx = 0;
  state.playCounts = {};
  state.audioListened = {};
  state.audioFailedFor = {};
  const sessionQ = Object.values(state.shuffledQuestions).reduce((n, a) => n + a.length, 0);
  state.timeLeft = Math.max(900, sessionMinutes(cfg, sessionQ, fraction) * 60);

  pushNavScreen("exam");
  renderExam();
  startTimer();
}

function renderProgress() {
  const cfg = LEVEL_CONFIG[state.level];
  el.progressTrack.innerHTML = cfg.phases
    .map((p, i) => {
      const cls = i < state.phaseIdx ? "done" : i === state.phaseIdx ? "current" : "";
      return `<div class="progress-seg ${cls}" title="${p.label}"></div>`;
    })
    .join("");
}

function speakDialogue(text, onAllDone) {
  if (!("speechSynthesis" in window)) {
    onAllDone?.(false);
    return;
  }

  const segments = parseDialogueSegments(text);
  let done = false;
  const finish = (ok) => {
    if (done) return;
    done = true;
    clearTimeout(safetyTimer);
    onAllDone?.(ok);
  };

  const estMs = Math.max(4000, text.length * 220) + 3000;
  const safetyTimer = setTimeout(() => finish(false), estMs);

  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    window.speechSynthesis.cancel();
  }

  try {
    segments.forEach((seg, idx) => {
      const utter = new SpeechSynthesisUtterance(seg.text);
      utter.lang = "ja-JP";
      const voice = pickVoiceForGender(seg.gender);
      if (voice) utter.voice = voice;
      if (seg.gender === "male") {
        utter.pitch = 0.75;
        utter.rate = 0.95;
      } else if (seg.gender === "female") {
        utter.pitch = 1.3;
        utter.rate = 1.0;
      } else {
        utter.pitch = 1.0;
        utter.rate = 0.95;
      }
      const isLast = idx === segments.length - 1;
      if (isLast) utter.onend = () => finish(true);
      utter.onerror = () => finish(false);
      window.speechSynthesis.speak(utter);
    });
  } catch (err) {
    finish(false);
  }
}

const SPEAKER_TAGS = [
  { tag: "男の人", gender: "male" },
  { tag: "男性", gender: "male" },
  { tag: "女の人", gender: "female" },
  { tag: "女性", gender: "female" },
  { tag: "おとこの人", gender: "male" },
  { tag: "おんなの人", gender: "female" },
  { tag: "先生", gender: "male" },
  { tag: "薬剤師", gender: "female" },
  { tag: "店員", gender: "female" },
  { tag: "アナウンス", gender: "neutral" },
];

function getJapaneseVoices() {
  if (!("speechSynthesis" in window)) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith("ja"));
}

function hasJapaneseVoice() {
  return getJapaneseVoices().length > 0;
}

// ==================== PANDUAN PASANG SUARA JEPANG (TTS) ====================
// [PENTING] Browser/website TIDAK BISA memicu OS buat auto-download voice
// pack — itu murni wewenang sistem operasi (Android/iOS), bukan sesuatu
// yang bisa "dipaksa" lewat JavaScript. Yang bisa kita lakukan cuma bikin
// jalannya SEMUDAH mungkin: deteksi dari awal, kasih panduan singkat sesuai
// OS, dan di Android coba buka LANGSUNG ke halaman pengaturan TTS-nya
// (best-effort lewat Android intent — kalau tidak didukung, cukup tidak
// terjadi apa-apa, panduan manual di bawahnya tetap ada sebagai fallback).
function isAndroidDevice() {
  return /Android/i.test(navigator.userAgent);
}
function isIOSDevice() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function openVoiceGuide() {
  const androidSteps = [
    "Open <b>Settings</b> → search for “Text-to-speech” (or: System → Languages & input → Text-to-speech).",
    "Choose the <b>Google Text-to-Speech</b> engine, then tap the ⚙️ icon next to it.",
    "Choose <b>Install voice data</b>, find <b>Japanese (日本語)</b>, and download it.",
    "Come back to this app and press the play audio button again.",
  ];
  const iosSteps = [
    "Open <b>Settings</b> → <b>Accessibility</b> → <b>Spoken Content</b> → <b>Voices</b>.",
    "Choose <b>Japanese</b>, then download one of the available voices.",
    "Come back to this app and press the play audio button again.",
  ];
  const genericSteps = [
    "Open your device's accessibility / text-to-speech settings.",
    "Find the language/voice option <b>Japanese (日本語)</b> and download it.",
    "Come back to this app and press the play audio button again.",
  ];
  const steps = isAndroidDevice() ? androidSteps : isIOSDevice() ? iosSteps : genericSteps;
  el.voiceGuideSteps.innerHTML = steps.map((s) => `<li>${s}</li>`).join("");
  el.btnVoiceGuideSettings.hidden = !isAndroidDevice();
  el.voiceGuideOverlay.hidden = false;
  el.voiceGuideOverlay.style.display = "flex";
}
function closeVoiceGuide() {
  el.voiceGuideOverlay.hidden = true;
  el.voiceGuideOverlay.style.display = "none";
}
el.btnVoiceGuideClose.addEventListener("click", closeVoiceGuide);
el.voiceGuideOverlay.addEventListener("click", (e) => {
  if (e.target === el.voiceGuideOverlay) closeVoiceGuide();
});
el.btnVoiceGuideSettings.addEventListener("click", () => {
  // Best-effort: buka langsung ke halaman Text-to-speech settings Android.
  // Tidak dijamin jalan di semua merk/versi Android — kalau browser/OS
  // tidak mendukung intent ini, cukup tidak terjadi apa-apa (silent),
  // dan panduan manual di atas tetap jadi jalan utamanya.
  window.location.href = "intent://#Intent;action=com.android.settings.TTS_SETTINGS;end";
});

function pickVoiceForGender(gender) {
  const voices = getJapaneseVoices();
  if (voices.length === 0) return null;
  const maleHints = ["male", "otoya", "ichiro", "man", "hattori"];
  const femaleHints = ["female", "kyoko", "ayumi", "haruka", "woman", "o-ren", "sayaka"];
  const hints = gender === "male" ? maleHints : gender === "female" ? femaleHints : [];
  const byName = voices.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
  if (byName) return byName;
  if (voices.length >= 2) {
    return gender === "female" ? voices[1] : voices[0];
  }
  return voices[0];
}

// Parser naskah choukai (v8.25). Label pembicara TIDAK LAGI dibatasi daftar
// SPEAKER_TAGS: apa pun yang berbentuk "Label：" di awal naskah atau setelah
// tanda akhir kalimat (。！？) dianggap pergantian pembicara, dan labelnya
// TIDAK ikut dibacakan. Dulu label di luar daftar (てんいん/きゃく/しょくいん
// di JFT, 図書館員, 記者, 上司, dst — ±30 naskah) ikut terbaca oleh TTS dan
// seluruh dialog dibaca satu suara. Label yang ada di SPEAKER_TAGS tetap
// memakai gendernya; label lain mendapat gender BERLAWANAN dari pembicara
// sebelumnya (dialog dua orang → otomatis suara pria/wanita bergantian),
// dan label yang sama selalu memakai suara yang sama. Sengaja tanpa
// lookbehind regex (Safari iOS < 16.4 akan gagal mem-parse seluruh app.js).
function parseDialogueSegments(text) {
  const re = /(^|[。！？!?]\s*)([^\s：。！？!?「」]{1,8})：/g;
  const marks = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    marks.push({ label: m[2], start: m.index + m[1].length, end: re.lastIndex });
  }
  if (!marks.length) return [{ gender: "neutral", text }];

  const segments = [];
  const pre = text.slice(0, marks[0].start).trim();
  if (pre) segments.push({ gender: "neutral", text: pre });

  const labelGender = {};
  let last = null;
  marks.forEach((mk, i) => {
    const known = SPEAKER_TAGS.find((t) => t.tag === mk.label);
    let gender;
    if (known) gender = known.gender;
    else if (labelGender[mk.label]) gender = labelGender[mk.label];
    else gender = last === "female" ? "male" : "female";
    labelGender[mk.label] = gender;
    if (gender !== "neutral") last = gender;
    const body = text.slice(mk.end, i + 1 < marks.length ? marks[i + 1].start : text.length).trim();
    if (body) segments.push({ gender, text: body });
  });
  return segments.length ? segments : [{ gender: "neutral", text }];
}

function renderExam() {
  const cfg = LEVEL_CONFIG[state.level];
  const phase = currentPhase();
  const qs = currentQuestions();
  const q = qs[state.qIdx];
  const isChoukai = phase.key === "choukai";

  el.examLevelTag.textContent = state.level;
  el.examSectionLabel.textContent = phase.label;
  el.timerValue.textContent = fmtTime(state.timeLeft);
  renderProgress();
  // Dulu satu kalimat berdempet ("Sesi 1 / 4 — Soal 1 / 5"); sekarang dua
  // keping terpisah biar sekali lirik langsung kebaca posisi sesi & soal.
  el.sectionCounter.innerHTML =
    `<span class="counter-chip"><span class="counter-chip-key">Section</span>` +
    `<span class="counter-chip-val">${state.phaseIdx + 1}<span class="counter-chip-of">/${cfg.phases.length}</span></span></span>` +
    `<span class="counter-chip"><span class="counter-chip-key">Question</span>` +
    `<span class="counter-chip-val">${state.qIdx + 1}<span class="counter-chip-of">/${qs.length}</span></span></span>`;

  if (!q) {
    el.qText.textContent = "There are no questions in this section.";
    el.qExtra.innerHTML = "";
    el.optionsGrid.innerHTML = "";
    el.btnNext.disabled = true;
    return;
  }

  let qHTML = q.q.replace(/\{u\}(.+?)\{\/u\}/g, '<span class="underline-word">$1</span>');
  if (q.type === "kanji") {
    qHTML += `<div class="kanji-instruction">＿の言葉を正しい漢字で書いたものはどれですか。</div>`;
  }
  el.qText.innerHTML = qHTML;
  el.optionsGrid.innerHTML = "";

  const playKey = `${phase.key}-${state.qIdx}`;
  const mustListenFirst = isChoukai && q.audioText && !state.audioListened[playKey];

  let extraHTML = "";

  // ---- Choukai: tombol play TTS multi-suara, maksimal 2x putar ----
  if (isChoukai && q.audioText) {
    const playsUsed = state.playCounts[playKey] || 0;
    const remaining = MAX_AUDIO_PLAYS - playsUsed;
    extraHTML += `
      <button id="btn-play-audio" class="play-audio-btn" ${remaining <= 0 ? "disabled" : ""}>
        ${ICON_SPEAKER} Play Audio ${remaining > 0 ? `(${remaining} left)` : "(none left)"}
      </button>
      <div class="audio-hint">${
        mustListenFirst
          ? "Listen to the whole audio before you can answer."
          : `You can play the audio up to ${MAX_AUDIO_PLAYS} times.`
      }</div>
    `;
  }

  // ---- Dialogue completion: percakapan 2-3 orang dengan bagian kosong ----
  if (q.type === "dialogue_fill" && q.dialogue) {
    const turns = q.dialogue
      .map((turn, i) => {
        const speakerClass = `speaker-${i % 3}`;
        const lineHTML = turn.line.replace(
          /＿＿＿＿/g,
          '<span class="dialogue-blank">＿＿＿＿</span>'
        );
        return `
        <div class="dialogue-turn ${speakerClass}">
          <div class="dialogue-speaker">${turn.speaker}</div>
          <div class="dialogue-bubble">${lineHTML}</div>
        </div>`;
      })
      .join("");
    extraHTML += `<div class="dialogue-box">${turns}</div>`;
  }

  // ---- Soal bergambar: ilustrasi SVG inline (bukan file gambar terpisah —
  // biar tetap 1 file data.js, tanpa aset tambahan yang perlu di-load) ----
  // Gambar "lebar" (viewBox >= 250: peta, papan, tabel, grafik) ditampilkan
  // selebar kartu supaya teks di dalamnya tetap terbaca di layar HP; ikon
  // kecil (rambu, jam, dll, viewBox 160-220) tetap 220px seperti sebelumnya.
  if (q.image) {
    const vb = q.image.match(/viewBox="0 0 (\d+(?:\.\d+)?) /);
    const wide = vb && Number(vb[1]) >= 250;
    extraHTML += `<div class="question-image-box${wide ? " wide" : ""}">${q.image}</div>`;
  }

  // ---- Dokkai: passage atau tabel ----
  if (phase.key === "dokkai") {
    if (q.passage) {
      extraHTML += `<div class="passage-box">${q.passage}</div>`;
    } else if (q.table) {
      const rows = q.table.rows
        .map((r, i) => {
          const tag = i === 0 ? "th" : "td";
          return `<tr>${r.map((c) => `<${tag}>${c}</${tag}>`).join("")}</tr>`;
        })
        .join("");
      extraHTML += `
        <div class="table-box">
          <div class="table-title">${q.table.title}</div>
          <table class="passage-table">${rows}</table>
        </div>`;
    }
  }

  if (mustListenFirst) {
    extraHTML += `<div class="locked-hint">${ICON_LOCK} Answers locked — listen to the whole audio first</div>`;
  } else if (state.audioFailedFor?.[playKey]) {
    extraHTML += `<div class="audio-fail-hint">${ICON_WARNING} Audio cannot play on this device (a Japanese voice is probably not installed). Answers are unlocked so you are not stuck. <button type="button" id="btn-exam-voice-guide" class="voice-warning-btn">See how to install the voice</button></div>`;
  }

  el.qExtra.innerHTML = extraHTML;

  const examVoiceGuideBtn = document.getElementById("btn-exam-voice-guide");
  if (examVoiceGuideBtn) examVoiceGuideBtn.addEventListener("click", openVoiceGuide);

  if (isChoukai && q.audioText) {
    const btn = document.getElementById("btn-play-audio");
    btn.addEventListener("click", () => {
      const used = state.playCounts[playKey] || 0;
      if (used >= MAX_AUDIO_PLAYS) return;
      state.playCounts[playKey] = used + 1;
      btn.disabled = true;
      btn.textContent = "Memutar…";
      speakDialogue(q.audioText, (ok) => {
        state.audioListened[playKey] = true;
        if (!ok) {
          state.audioFailedFor = state.audioFailedFor || {};
          state.audioFailedFor[playKey] = true;
        }
        renderExam();
      });
    });
  }

  const given = state.answers[phase.key]?.[state.qIdx];
  // Nomor opsi pakai ANGKA 1-4, bukan huruf A-D: lembar jawaban JLPT/JFT
  // sungguhan memang bernomor 1-4 (マークシート), jadi ini bikin latihan
  // lebih mirip ujian asli sekaligus nggak bikin bingung pas ujian beneran.
  el.optionsGrid.innerHTML = q.options
    .map(
      (opt, i) => `
      <button class="option-btn ${given === i ? "active" : ""}" data-i="${i}">
        <span class="option-letter">${i + 1}</span>${opt}
      </button>`
    )
    .join("");
  el.optionsGrid.classList.toggle("locked", mustListenFirst);

  const isFirstQ = state.qIdx === 0;
  const isLastQ = state.qIdx + 1 >= qs.length;
  const isLastPhase = state.phaseIdx + 1 >= cfg.phases.length;

  el.btnPrev.style.display = isChoukai ? "none" : "";
  el.btnPrev.disabled = isFirstQ;

  el.btnFinishSession.style.display = isChoukai ? "none" : "";

  el.btnNext.disabled = mustListenFirst;
  el.btnNext.textContent = !isLastQ
    ? "Next ›"
    : !isLastPhase
    ? "Continue to Next Section ›"
    : "Finish & See Results ›";
}

el.optionsGrid.addEventListener("click", (e) => {
  const btn = e.target.closest(".option-btn");
  if (!btn) return;
  if (el.optionsGrid.classList.contains("locked")) return;
  const phase = currentPhase();
  const i = Number(btn.dataset.i);
  state.answers[phase.key] = state.answers[phase.key] || {};
  state.answers[phase.key][state.qIdx] = i;
  renderExam();
});

function goNextPhase() {
  const cfg = LEVEL_CONFIG[state.level];
  window.speechSynthesis?.cancel();
  state.phaseIdx += 1;
  if (state.phaseIdx >= cfg.phases.length) {
    stopTimer();
    showResult();
    return;
  }
  state.qIdx = 0;
  renderExam();
}

el.btnPrev.addEventListener("click", () => {
  if (state.qIdx > 0) {
    state.qIdx -= 1;
    renderExam();
  }
});

el.btnFinishSession.addEventListener("click", async () => {
  const cfg = LEVEL_CONFIG[state.level];
  const isLastPhase = state.phaseIdx + 1 >= cfg.phases.length;
  const msg = isLastPhase
    ? "Finish this section and see your exam results now?"
    : "Finish this section and continue to the next one? You will not be able to come back to this section.";
  if (await showConfirm(msg)) {
    goNextPhase();
  }
});

el.btnNext.addEventListener("click", async () => {
  const qs = currentQuestions();
  const cfg = LEVEL_CONFIG[state.level];
  const isLastQ = state.qIdx + 1 >= qs.length;

  if (!isLastQ) {
    state.qIdx += 1;
    renderExam();
    return;
  }

  const isLastPhase = state.phaseIdx + 1 >= cfg.phases.length;
  const msg = isLastPhase
    ? "Finish the exam and see your results now?"
    : "Continue to the next section? You will not be able to come back to this section.";
  if (await showConfirm(msg)) {
    goNextPhase();
  }
});

function startTimer() {
  stopTimer();
  state.timerHandle = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      stopTimer();
      window.speechSynthesis?.cancel();
      showResult();
      return;
    }
    el.timerValue.textContent = fmtTime(state.timeLeft);
    el.timerValue.classList.toggle("warn", state.timeLeft < 300);
  }, 1000);
}
function stopTimer() {
  if (state.timerHandle) clearInterval(state.timerHandle);
  state.timerHandle = null;
}

// ==================== SCORING ====================
// Skor berbasis persentase jawaban benar dikali skor maksimal resmi JLPT,
// jadi tetap sebanding dengan standar resmi walau jumlah soal berbeda
// (Latihan Cepat/Sedang/Lengkap tidak mengubah rumus penilaian).
function computeResults() {
  const cfg = LEVEL_CONFIG[state.level];

  const phaseRaw = {};
  cfg.phases.forEach((phase) => {
    const qs = state.shuffledQuestions[phase.key] || [];
    const given = state.answers[phase.key] || {};
    let correct = 0;
    qs.forEach((q, i) => {
      if (given[i] === q.answer) correct += 1;
    });
    phaseRaw[phase.key] = { correct, total: qs.length, scoreKey: phase.scoreKey };
  });

  const sectionScores = {};
  cfg.scoreSections.forEach((sec) => {
    const phasesInSection = cfg.phases.filter((p) => p.scoreKey === sec.key);
    let correctSum = 0;
    let totalSum = 0;
    phasesInSection.forEach((p) => {
      correctSum += phaseRaw[p.key].correct;
      totalSum += phaseRaw[p.key].total;
    });
    const raw = totalSum ? correctSum / totalSum : 0;
    // scoreBase (opsional): dipakai JFT-Basic supaya skor tetap di rentang
    // resmi 10-250 (bukan 0-250) tanpa mengubah formula buat JLPT N5-N1,
    // yang tidak punya field ini (default 0, hasilnya sama seperti sebelumnya).
    const base = sec.scoreBase || 0;
    sectionScores[sec.key] = base + Math.round(raw * (sec.max - base));
  });

  const total = Object.values(sectionScores).reduce((a, b) => a + b, 0);
  const sectionsPassed = cfg.scoreSections.every((s) => sectionScores[s.key] >= s.passMin);
  const totalPassed = total >= cfg.totalPass;
  return { sectionScores, total, passed: sectionsPassed && totalPassed, sectionsPassed, totalPassed, phaseRaw };
}

// ---- Helper JFT-Basic: bukan level JLPT, jadi butuh sedikit logic beda
// (1 skor gabungan 10-250 + band A1/A2.1/A2.2, bukan pass/fail per sesi) ----
function isJFT(level) {
  return level === "JFT";
}

function jftBand(score) {
  if (score >= 200) return { code: "A2.2 (A2)", passSSW: true, tone: "pass" };
  if (score >= 175) return { code: "A2.1", passSSW: false, tone: "mid" };
  if (score >= 145) return { code: "A1", passSSW: false, tone: "mid" };
  return { code: "＊ (below 145)", passSSW: false, tone: "fail" };
}

let lastResult = null;
let lastRegNo = null;
let lastDateStr = null;

// ==================== RESULT + SERTIFIKAT INLINE ====================
// ---- Vonis hasil: jawaban atas "aku lulus atau nggak?" — sengaja ditaruh
// paling atas dan paling besar, karena itu yang pertama dicari orang begitu
// ujian selesai. Dipakai bareng JLPT & JFT supaya dua-duanya konsisten,
// walau isi kalimatnya beda (JLPT lulus/gagal, JFT band + syarat SSW). ----
function verdictHTML(cfg, res) {
  if (isJFT(state.level)) {
    const score = res.sectionScores.scaled_score;
    const band = jftBand(score);
    return `
      <div class="verdict ${band.tone}">
        <div class="verdict-head">${band.code}</div>
        <div class="verdict-score">${score}<span class="verdict-max"> / 250</span></div>
        <div class="verdict-note">${
          band.passSSW ? "Meets the SSW (i) requirement" : "Does not yet meet the SSW (i) requirement — 200 needed"
        }</div>
      </div>`;
  }

  return `
    <div class="verdict ${res.passed ? "pass" : "fail"}">
      <div class="verdict-head">${res.passed ? "Pass" : "Not Yet"}</div>
      <div class="verdict-score">${res.total}<span class="verdict-max"> / ${cfg.totalMax}</span></div>
      <div class="verdict-note">${
        res.passed
          ? `Above the minimum of ${cfg.totalPass}`
          : res.totalPassed
          ? `Your total is enough, but at least one section is below its minimum`
          : `Minimum passing score: ${cfg.totalPass}`
      }</div>
    </div>`;
}

function showResult() {
  const cfg = LEVEL_CONFIG[state.level];
  const res = computeResults();
  lastResult = res;
  lastRegNo = `SIM-${Date.now()}`;
  lastDateStr = new Date().toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

  saveLastScore(state.level, res, cfg.totalMax);
  addHistoryEntry(state.level, res, cfg);

  replaceNavScreen("result");

  if (res.passed) {
    fireConfetti();
  }

  if (isJFT(state.level)) {
    el.resultScoreView.innerHTML = renderJFTScoreView(cfg, res);
    renderCertificateInline(cfg, res);
    return;
  }

  const cards = cfg.scoreSections
    .map((s) => {
      const score = res.sectionScores[s.key];
      const ok = score >= s.passMin;
      return `
      <div class="score-card">
        <div class="score-card-label">${s.label}</div>
        <div class="score-card-value">${score}<span class="score-card-max"> / ${s.max}</span></div>
        <div class="score-card-min" style="color:${ok ? "var(--success)" : "var(--danger)"}">
          min ${s.passMin} · ${ok ? "met" : "below"}
        </div>
      </div>`;
    })
    .join("");
  // Kartu total lama dihapus: angka totalnya sudah tampil besar di vonis
  // atas, jadi kalau dipertahankan cuma mengulang angka yang sama dua kali.
  el.resultScoreView.innerHTML = verdictHTML(cfg, res) + cards;

  renderCertificateInline(cfg, res);
}

// ---- Score view khusus JFT-Basic: 1 skor gabungan (skala 10-250) + band
// A1/A2.1/A2.2, plus rincian persentase benar per sesi sebagai info referensi
// saja (bukan syarat lulus — JFT tidak punya nilai minimum per sesi). ----
function renderJFTScoreView(cfg, res) {
  const phaseRows = cfg.phases
    .map((p) => {
      const raw = res.phaseRaw[p.key];
      const pct = raw.total ? Math.round((raw.correct / raw.total) * 100) : 0;
      return `
      <div class="jft-phase-row">
        <div class="jft-phase-label">${p.label}</div>
        <div class="jft-phase-bar"><div class="jft-phase-bar-fill" style="width:${pct}%"></div></div>
        <div class="jft-phase-pct">${pct}% <span class="jft-phase-count">(${raw.correct}/${raw.total})</span></div>
      </div>`;
    })
    .join("");

  // Kartu total + catatan SSW lama digantikan verdictHTML() yang dipakai
  // bareng JLPT, supaya kedua jenis ujian punya tampilan vonis yang sama.
  return `
    ${verdictHTML(cfg, res)}
    <div class="jft-phase-breakdown">
      <div class="jft-phase-breakdown-title">Correct Answers per Section (for reference, not a pass requirement)</div>
      ${phaseRows}
    </div>`;
}

function certificateHTML(cfg, res, logoSrc) {
  if (isJFT(state.level)) return jftCertificateHTML(cfg, res, logoSrc);

  const name = getProfileName() || "Candidate";
  const rows = cfg.scoreSections
    .map((s) => {
      const score = res.sectionScores[s.key];
      const ok = score >= s.passMin;
      return `<td>
        <div class="pc-label">${s.label}</div>
        <div class="pc-value" style="color:${ok ? "#1E8E4F" : "#DC2626"}">${score} / ${s.max}</div>
      </td>`;
    })
    .join("");

  return `
    <div class="cert-sheet">
      <div class="cert-band">
        <img class="cert-band-logo" src="${logoSrc}" alt="" />
        <h1>MNN LEARNING · EXAM SIMULATION</h1>
        <p>Simulation Result Certificate — Level ${state.level}</p>
        <div class="cert-disc">Practice Simulation Result — Not an Official JLPT Document</div>
      </div>
      <div class="cert-body">
        <img class="cert-watermark-body" src="${logoSrc}" alt="" aria-hidden="true" />
        <h2>EXAM SIMULATION RESULT</h2>
        <div class="cert-seal ${res.passed ? "" : "fail"}">
          <div class="cert-seal-ring">
            <span class="cert-seal-text">${res.passed ? "PASS" : "TRY AGAIN"}</span>
            <span class="cert-seal-sub">EXAM SIMULATION</span>
          </div>
        </div>
        <table class="cert-info">
          <tr><td class="k">Registration No.</td><td class="v">: ${lastRegNo}</td></tr>
          <tr><td class="k">Candidate Name</td><td class="v">: ${name}</td></tr>
          <tr><td class="k">Simulation Date</td><td class="v">: ${lastDateStr}</td></tr>
          <tr><td class="k">Level</td><td class="v">: ${state.level}</td></tr>
          <tr><td class="k">Result</td><td class="v" style="color:${res.passed ? "#1E8E4F" : "#DC2626"}">: ${
    res.passed ? "PASS" : "NOT YET"
  }</td></tr>
        </table>
        <table class="cert-scores">
          <tr><th colspan="${cfg.scoreSections.length + 1}">SCORE BREAKDOWN</th></tr>
          <tr>
            ${rows}
            <td><div class="pc-label">Total</div><div class="pc-value">${res.total} / ${cfg.totalMax}</div></td>
          </tr>
        </table>
        <div class="cert-signature">
          <div class="cert-sign-line"></div>
          <div class="cert-sign-name">MNN Learning Exam Simulation</div>
          <div class="cert-sign-role">Automatic Scoring System</div>
        </div>
        <div class="cert-footer">
          This document is the result of a practice simulation in the MNN Learning app. It has no legal force and is
          not recognized by the Japan Foundation, JEES, or any JLPT administering body.
        </div>
      </div>
    </div>`;
}

// ---- Sertifikat khusus JFT-Basic — meniru struktur 判定結果通知書 resmi
// (総合得点 / 判定結果 / セクションごとの正答率), bukan format "LULUS/GAGAL
// per sesi" ala JLPT, karena JFT memang tidak punya nilai minimum per sesi. ----
function jftCertificateHTML(cfg, res, logoSrc) {
  const name = getProfileName() || "Candidate";
  const score = res.sectionScores.scaled_score;
  const band = jftBand(score);
  const toneColor = band.tone === "pass" ? "#1E8E4F" : band.tone === "mid" ? "#B08600" : "#DC2626";

  const phaseCells = cfg.phases
    .map((p) => {
      const raw = res.phaseRaw[p.key];
      const pct = raw.total ? Math.round((raw.correct / raw.total) * 100) : 0;
      return `<td><div class="pc-label">${p.label}</div><div class="pc-value">${pct}%</div></td>`;
    })
    .join("");

  return `
    <div class="cert-sheet">
      <div class="cert-band">
        <img class="cert-band-logo" src="${logoSrc}" alt="" />
        <h1>MNN LEARNING · EXAM SIMULATION</h1>
        <p>JFT-Basic Simulation Result (国際交流基金日本語基礎テスト)</p>
        <div class="cert-disc">Practice Simulation Result — Not an Official Japan Foundation / Prometric Document</div>
      </div>
      <div class="cert-body">
        <img class="cert-watermark-body" src="${logoSrc}" alt="" aria-hidden="true" />
        <h2>JFT-BASIC SIMULATION RESULT</h2>
        <div class="cert-seal ${band.tone === "pass" ? "" : "fail"}">
          <div class="cert-seal-ring">
            <span class="cert-seal-text">${band.code}</span>
            <span class="cert-seal-sub">${score} / 250</span>
          </div>
        </div>
        <table class="cert-info">
          <tr><td class="k">Registration No.</td><td class="v">: ${lastRegNo}</td></tr>
          <tr><td class="k">Candidate Name</td><td class="v">: ${name}</td></tr>
          <tr><td class="k">Simulation Date</td><td class="v">: ${lastDateStr}</td></tr>
          <tr><td class="k">Exam Type</td><td class="v">: JFT-Basic</td></tr>
          <tr><td class="k">Total Score</td><td class="v" style="color:${toneColor}">: ${score} / 250</td></tr>
          <tr><td class="k">Band</td><td class="v" style="color:${toneColor}">: ${band.code}</td></tr>
          <tr><td class="k">SSW (i) Requirement</td><td class="v" style="color:${toneColor}">: ${
    band.passSSW ? "Met (≥ 200)" : "Not yet met (needs ≥ 200)"
  }</td></tr>
        </table>
        <table class="cert-scores">
          <tr><th colspan="${cfg.phases.length}">CORRECT ANSWERS PER SECTION (FOR REFERENCE)</th></tr>
          <tr>${phaseCells}</tr>
        </table>
        <div class="cert-signature">
          <div class="cert-sign-line"></div>
          <div class="cert-sign-name">MNN Learning Exam Simulation</div>
          <div class="cert-sign-role">Automatic Scoring System</div>
        </div>
        <div class="cert-footer">
          This document is the result of a practice simulation in the MNN Learning app. The 10–250 score shown here is an
          APPROXIMATION based on your percentage of correct answers — it is not the official equated/IRT score used by the Japan Foundation
          for the real JFT-Basic, and it has no legal force or recognition from the Japan Foundation,
          Prometric, or any immigration authority.
        </div>
      </div>
    </div>`;
}

// ---- Sertifikat versi GAMBAR (PNG, A4 landscape) — digambar di canvas supaya bisa
// disimpan/dibagikan sebagai gambar. Gaya Sora: kertas putih, biru, ornamen Fuji-tori.
let lastCertDataUrl = null;

async function buildCertificateImage(cfg, res) {
  const W = 1754, H = 1240;
  const PAPER = "#fbfcfe", INK = "#0F1B2D", BLUE = "#2B5BA8", RED = "#C8102E", MUTED = "#5B6B86";
  const jft = isJFT(state.level);
  const levelLabel = jft ? "JFT-Basic" : "JLPT " + state.level;
  const name = (getProfileName() || "Learner").slice(0, 60);

  try {
    await Promise.all([
      document.fonts.load('800 italic 48px "Sora Wordmark"'),
      document.fonts.load('600 48px "Shippori Mincho"'),
      document.fonts.load('800 30px "Plus Jakarta Sans"'),
      document.fonts.load('500 26px "Plus Jakarta Sans"'),
    ]);
  } catch (e) {}
  const loadImg = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const [orn, logo] = await Promise.all([loadImg("../assets/ornament-light-biru.jpeg"), loadImg("../assets/mnn-logo.png")]);

  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  const SANS = '"Plus Jakarta Sans","Noto Sans JP",system-ui,sans-serif';
  const SERIF = '"Shippori Mincho","Noto Serif JP",Georgia,serif';
  const WM = '"Sora Wordmark","Plus Jakarta Sans",sans-serif';
  const spacing = (px) => { if ("letterSpacing" in x) x.letterSpacing = px + "px"; };
  const text = (t, px, y, font, color, opt = {}) => {
    x.font = font; x.fillStyle = color; x.textAlign = opt.align || "center"; x.textBaseline = "alphabetic";
    spacing(opt.ls || 0); x.fillText(t, opt.x == null ? W / 2 : opt.x, y); spacing(0);
  };

  // kertas
  x.fillStyle = PAPER; x.fillRect(0, 0, W, H);

  // ornamen Fuji-tori di dasar, memudar ke atas
  if (orn) {
    const oh = 300, sc = Math.max(W / orn.width, oh / orn.height);
    const dw = orn.width * sc, dh = orn.height * sc;
    x.save();
    x.beginPath(); x.rect(0, H - oh, W, oh); x.clip();
    x.globalAlpha = 0.85;
    x.drawImage(orn, (W - dw) * 0.6, H - oh - (dh - oh) * 0.5, dw, dh);
    x.restore();
    const g = x.createLinearGradient(0, H - oh, 0, H);
    g.addColorStop(0, PAPER); g.addColorStop(0.45, "rgba(251,252,254,0.55)"); g.addColorStop(1, "rgba(251,252,254,0)");
    x.fillStyle = g; x.fillRect(0, H - oh, W, oh);
  }

  // bingkai
  x.strokeStyle = BLUE; x.lineWidth = 3; x.strokeRect(36, 36, W - 72, H - 72);
  x.lineWidth = 1; x.globalAlpha = 0.5; x.strokeRect(52, 52, W - 104, H - 104); x.globalAlpha = 1;
  x.fillStyle = RED;
  [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]].forEach(([cx, cy]) => x.fillRect(cx - 9, cy - 9, 18, 18));

  // identitas
  if (logo) {
    x.save(); x.beginPath(); x.roundRect(W / 2 - 52, 92, 104, 104, 24); x.clip();
    x.drawImage(logo, W / 2 - 52, 92, 104, 104); x.restore();
  }
  x.font = "800 38px " + SANS; const w1 = x.measureText("MNN Learning").width;
  x.font = "800 italic 48px " + WM; const w2 = x.measureText("Sora").width;
  const gap = 12, sx = W / 2 - (w1 + gap + w2) / 2;
  text("MNN Learning", 0, 250, "800 38px " + SANS, INK, { align: "left", x: sx });
  text("Sora", 0, 250, "800 italic 48px " + WM, BLUE, { align: "left", x: sx + w1 + gap });
  text("EXAM SIMULATION", 0, 290, "700 18px " + SANS, MUTED, { ls: 7 });

  // judul
  text("CERTIFICATE", 0, 410, "600 92px " + SERIF, INK, { ls: 16 });
  text("Simulation Completion — " + levelLabel, 0, 462, "600 28px " + SANS, BLUE);

  // penerima
  text("Awarded to", 0, 540, "500 24px " + SANS, MUTED);
  let nfs = 78;
  x.font = "600 " + nfs + "px " + SERIF;
  while (x.measureText(name).width > 1180 && nfs > 36) { nfs -= 4; x.font = "600 " + nfs + "px " + SERIF; }
  text(name, 0, 626, "600 " + nfs + "px " + SERIF, INK);
  x.fillStyle = BLUE; x.fillRect(W / 2 - 360, 656, 720, 2);

  text("has completed the " + levelLabel + " exam simulation with a score of", 0, 712, "500 26px " + SANS, MUTED);

  // skor
  const total = jft ? res.sectionScores.scaled_score : res.total;
  const max = cfg.totalMax;
  x.font = "800 112px " + SANS; const sw = x.measureText(String(total)).width;
  x.font = "600 44px " + SANS; const mw = x.measureText(" / " + max).width;
  const sx2 = W / 2 - (sw + mw) / 2;
  text(String(total), 0, 828, "800 112px " + SANS, BLUE, { align: "left", x: sx2 });
  text(" / " + max, 0, 828, "600 44px " + SANS, MUTED, { align: "left", x: sx2 + sw });

  // status (kotak datar)
  let statusTxt, statusCol;
  if (jft) {
    const b = jftBand(res.sectionScores.scaled_score);
    statusTxt = "BAND " + b.code.toUpperCase();
    statusCol = b.tone === "pass" ? "#1E8E4F" : b.tone === "mid" ? "#B08600" : MUTED;
  } else {
    statusTxt = res.passed ? "SIMULATION PASSED" : "COMPLETED · NOT YET PASSED";
    statusCol = res.passed ? "#1E8E4F" : MUTED;
  }
  x.font = "800 22px " + SANS; spacing(3);
  const bw = x.measureText(statusTxt).width + 64; spacing(0);
  x.fillStyle = statusCol; x.fillRect(W / 2 - bw / 2, 858, bw, 54);
  text(statusTxt, 0, 894, "800 22px " + SANS, "#fff", { ls: 3 });

  // rincian
  let items = [];
  if (jft) {
    items = cfg.phases.map((p) => { const r = res.phaseRaw[p.key]; return [p.label, (r.total ? Math.round((r.correct / r.total) * 100) : 0) + "% correct"]; });
  } else {
    items = cfg.scoreSections.map((sct) => [sct.label, res.sectionScores[sct.key] + " / " + sct.max]);
  }
  const colW = Math.min(300, 1200 / Math.max(items.length, 1));
  const x0 = W / 2 - (colW * items.length) / 2;
  items.forEach((it, i) => {
    const cx = x0 + colW * i + colW / 2;
    text(it[0], 0, 960, "500 18px " + SANS, MUTED, { x: cx });
    text(it[1], 0, 992, "800 24px " + SANS, INK, { x: cx });
    if (i > 0) { x.fillStyle = "rgba(43,91,168,0.25)"; x.fillRect(x0 + colW * i, 940, 1, 62); }
  });

  // tanggal & nomor
  text("DATE", 0, 1066, "700 15px " + SANS, MUTED, { align: "left", x: 130, ls: 3 });
  text(lastDateStr || "", 0, 1094, "700 22px " + SANS, INK, { align: "left", x: 130 });
  text("CERTIFICATE NO.", 0, 1066, "700 15px " + SANS, MUTED, { align: "right", x: W - 130, ls: 3 });
  text("MNN-" + (jft ? "JFT" : state.level) + "-" + (() => { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0"); })() + "-" + String(lastRegNo || "").replace(/\D/g, "").slice(-5), 0, 1094, "700 22px " + SANS, INK, { align: "right", x: W - 130 });

  text("This certificate records a practice simulation by MNN Learning Sora (Rawliet.ID). It is not an official JLPT or JFT document.", 0, 1160, "italic 500 17px " + SANS, MUTED);

  return c.toDataURL("image/png");
}

async function renderCertificateInline(cfg, res) {
  el.certificateView.innerHTML = '<div class="cert-img-loading">Preparing certificate…</div>';
  const btn = document.getElementById("btn-save-cert");
  if (btn) btn.disabled = true;
  try {
    lastCertDataUrl = await buildCertificateImage(cfg, res);
    el.certificateView.innerHTML = '<img class="cert-img" alt="Simulation certificate" src="' + lastCertDataUrl + '">';
    if (btn) btn.disabled = false;
  } catch (e) {
    lastCertDataUrl = null;
    el.certificateView.innerHTML = certificateHTML(cfg, res, "../assets/mnn-logo.png");
  }
}

(function () {
  const b = document.getElementById("btn-save-cert");
  if (!b) return;
  b.addEventListener("click", () => {
    if (!lastCertDataUrl) return;
    const lvl = isJFT(state.level) ? "JFT" : state.level;
    const nm = (getProfileName() || "Learner").replace(/[^\w\-]+/g, "-").slice(0, 30);
    const a = document.createElement("a");
    a.href = lastCertDataUrl; a.download = "simulation-certificate-" + lvl + "-" + nm + ".png";
    document.body.appendChild(a); a.click(); a.remove();
  });
})();

el.btnRestart.addEventListener("click", () => {
  showRandomTip();
  clearNavStack();
  showScreen("home");
});

el.btnPrint.addEventListener("click", () => {
  if (!lastResult) return;
  if (lastCertDataUrl) {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write('<html><head><meta charset="UTF-8"><title>Simulation Certificate</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0;background:#fff}img{display:block;width:100%;height:auto}</style></head><body><img src="' + lastCertDataUrl + '"></body></html>');
    w.document.close();
    w.onload = () => { try { w.focus(); w.print(); } catch (e) {} };
    return;
  }
  const cfg = LEVEL_CONFIG[state.level];
  const logoUrl = new URL("icons/icon-512.png", window.location.href).href;
  const printWindow = window.open("", "_blank");
  printWindow.document.write(`
  <html>
  <head>
    <meta charset="UTF-8">
    <title>Simulation Result - ${getProfileName() || "Candidate"}</title>
    <style>
      body { font-family: Georgia, serif; background:#FAFAFA; color:#1C1C1C; padding:40px; }
      .cert-sheet { max-width:700px; margin:0 auto; background:#fff; position:relative; overflow:hidden;
                    border:3px solid #16283F; box-shadow: 0 0 0 6px #fff, 0 0 0 7px #B3302E; }
      .cert-band { background:linear-gradient(135deg,#16283F,#0B1826); color:#fff; padding:26px 24px; text-align:center;
                   border-bottom:4px solid #B3302E; position:relative; overflow:hidden; }
      .cert-band-logo { width:52px; height:52px; margin-bottom:8px; border-radius:10px; background:#fff; padding:4px; }
      .cert-band h1 { margin:0; font-size:25px; letter-spacing:1px; }
      .cert-band p { margin:5px 0 0; font-size:13px; }
      .cert-disc { font-size:10px; font-style:italic; color:rgba(255,255,255,0.7); margin-top:10px; }
      .cert-body { padding:32px 38px; position:relative; }
      .cert-watermark-body { position:absolute; top:50%; left:50%; width:340px; height:340px;
                              transform:translate(-50%,-50%); opacity:0.05; pointer-events:none; z-index:0; }
      .cert-body h2 { color:#16283F; text-align:center; letter-spacing:1px; position:relative; z-index:1; }
      table.cert-info { width:100%; margin:22px 0; font-size:14px; position:relative; z-index:1; }
      table.cert-info td { padding:5px 0; }
      table.cert-info td.k { color:#757575; width:180px; }
      table.cert-info td.v { font-weight:bold; color:#1C1C1C; }
      table.cert-scores { width:100%; border-collapse:collapse; margin-top:20px; position:relative; z-index:1; }
      table.cert-scores th { background:#16283F; color:#fff; padding:10px; font-size:12px; letter-spacing:.5px; }
      table.cert-scores td { border:1px solid #E7E7E7; text-align:center; padding:14px 8px; }
      .pc-label { font-size:11px; color:#757575; margin-bottom:4px; }
      .pc-value { font-size:20px; font-weight:bold; }
      .cert-seal { width:92px; height:92px; float:right; margin-top:-16px; position:relative; z-index:1; }
      .cert-seal-ring { width:100%; height:100%; border-radius:50%; border:2.5px solid #B3302E; display:flex;
                         flex-direction:column; align-items:center; justify-content:center; text-align:center;
                         transform:rotate(-8deg); box-shadow:0 0 0 3px #fff, 0 0 0 4.5px #B3302E; }
      .cert-seal.fail .cert-seal-ring { border-color:#8A8A8A; box-shadow:0 0 0 3px #fff, 0 0 0 4.5px #8A8A8A; }
      .cert-seal-text { font-size:13px; font-weight:bold; color:#B3302E; line-height:1.2; }
      .cert-seal.fail .cert-seal-text { color:#6B6B6B; }
      .cert-seal-sub { font-size:6px; letter-spacing:1px; color:#B3302E; margin-top:2px; }
      .cert-seal.fail .cert-seal-sub { color:#6B6B6B; }
      .cert-signature { margin-top:44px; position:relative; z-index:1; }
      .cert-sign-line { width:180px; border-top:1.5px solid #1C1C1C; margin-bottom:6px; }
      .cert-sign-name { font-size:13px; font-weight:bold; color:#16283F; }
      .cert-sign-role { font-size:10.5px; color:#757575; }
      .cert-footer { font-size:10px; font-style:italic; color:#757575; text-align:center; margin-top:26px; position:relative; z-index:1; }
      @media print { body { padding:0; background:#fff; } .cert-sheet { box-shadow:none; border:2px solid #16283F; } }
    </style>
  </head>
  <body onload="window.print()">
    ${certificateHTML(cfg, lastResult, logoUrl)}
  </body>
  </html>`);
  printWindow.document.close();
});

// ==================== INIT ====================
watchAuthState(handleAuthChange);

if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
    if (state.stage === "room" && state.level) renderRoom();
  };
}




// ==================== HOME TABS (Exams / History) ====================
document.querySelectorAll(".ex-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".ex-tab").forEach((t) => t.classList.toggle("active", t === tab));
    const isHistory = tab.dataset.tab === "history";
    document.getElementById("tab-exams").hidden = isHistory;
    document.getElementById("tab-history").hidden = !isHistory;
    if (isHistory) { historyFilterLevel = "ALL"; renderHistory(); }
  });
});
