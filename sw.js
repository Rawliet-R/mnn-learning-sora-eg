/**
 * Project   : MNN Learning — みんなの日本語
 * Brand     : Rawliet.ID / FrameProject
 * SW Version: v45 (Tripay whitelist IP: request outbound ke API Tripay
 *             sekarang dilewatin proxy Fixie (dispatcher undici.ProxyAgent)
 *             pakai FIXIE_URL, supaya keliatan datang dari 2 IP statis yang
 *             udah di-whitelist di form merchant Tripay — bukan dari IP
 *             Vercel yang acak/berubah. Ditambahin di tripay-create-
 *             transaction.js & tripay-payment-methods.js; tripay-callback.js
 *             gak perlu karena itu endpoint inbound, bukan outbound. Nambah
 *             dependency "undici" di package.json.)
 * App Ver.  : 3.7.1  (sinkron dgn package.json & manifest.json — update manual tiap release)
 * Cache     : minna-v61
 *
 * Caching strategy matrix:
 *   HTML / navigation  → Network First  + offline.html fallback
 *   JS / CSS           → Stale While Revalidate
 *   Images / Fonts     → Cache First
 *   CDN (Firebase/etc) → Cache First
 *   Firebase API calls → Pass-through (never intercepted)
 */

// ═══════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════
const CACHE       = 'mnn-en-v4';
const OFFLINE_URL = './offline.html';
// Cache CDN terpisah & TIDAK ikut dihapus saat versi naik — supaya Firebase SDK selalu tersedia
// saat update (dulu ikut terhapus, lalu app macet di splash kalau sinyal lemah).
const CDN_CACHE = 'minna-cdn-v1';
const CDN_PRECACHE = [
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js',
];

const LOCAL_ASSETS = [
  './',
  './index.html',
  './offline.html',           // ← offline fallback page
  './styles.css',
  './data.js',
  './app.js',
  './features.js',
  './i18n.js',
  './edition-en-data.js',
  './bunpou-titles-en.js',
  './bunpou-mistakes.js',
  './polar-pay.js',
  './josuushi.js',
  './payment-flag.js',
  './exam-host.js',
  './exam/index.html',
  './exam/app.js',
  './exam/data.js',
  './exam/bridge.js',
  './exam/styles.css',
  './verb_engine.js',
  './grammar_validator.js',
  './sentence_engine.js',
  './manifest.json',
  './assets/fonts/PlusJakartaSans-var.woff2',
  './assets/fonts/ShipporiMincho-600.woff2',
  './assets/fonts/FrauncesSora-600i.woff2',
  './assets/mnn-logo.png',
  './assets/ornament-light-biru.jpeg',
  './icons/icon-128.png',
  './icons/icon-144.png',
  './icons/icon-152.png',
  './icons/icon-192.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];

// CDN origins that get Cache-First treatment
const CDN_PREFIXES = [
  'https://www.gstatic.com/firebasejs/',
  'https://fonts.googleapis.com/',
  'https://fonts.gstatic.com/',
  'https://unpkg.com/',
];

// Firebase API hostnames — ALWAYS pass-through, never cache
const FIREBASE_HOSTS = [
  'firestore.googleapis.com',
  'firebase.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
];

// ═══════════════════════════════════════════════════════════
// STRATEGY HELPERS
// ═══════════════════════════════════════════════════════════

/**
 * Network First — try network, fall back to cache then offline.html.
 * Used for: HTML / navigation requests.
 */
async function networkFirst(req) {
  try {
    const res = await fetch(req);
    if (res && res.status === 200) {
      const cache = await caches.open(CACHE);
      cache.put(req, res.clone());
    }
    return res;
  } catch (_) {
    const cached = await caches.match(req);
    if (cached) return cached;
    const offline = await caches.match(OFFLINE_URL);
    return offline || new Response('<h1>Offline</h1>', {
      status: 503,
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

/**
 * Stale While Revalidate — serve cached copy immediately,
 * simultaneously fetch fresh copy and update cache in background.
 * Used for: JS and CSS files.
 */
async function networkFirstTimeout(req, ms) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))
    ]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (_) {
    return cached || fetch(req).catch(() => new Response('', { status: 408 }));
  }
}

function staleWhileRevalidate(req) {
  return caches.open(CACHE).then(cache =>
    cache.match(req).then(cached => {
      // Background network fetch (always fired — updates cache silently)
      const networkFetch = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => null);

      // Return cached copy immediately; fall back to awaiting the network
      return cached || networkFetch;
    })
  );
}

/**
 * Cache First — serve from cache, fall back to network then cache result.
 * Used for: images, fonts, CDN assets.
 */
async function cacheFirst(req, cacheName) {
  const cached = await caches.match(req);
  if (cached) return cached;

  try {
    const res = await fetch(req);
    if (res && (res.ok || res.type === 'opaque')) {
      const cache = await caches.open(cacheName || CACHE);
      cache.put(req, res.clone());
    }
    return res;
  } catch (_) {
    return new Response('', { status: 408 });
  }
}

// ═══════════════════════════════════════════════════════════
// LIFECYCLE
// ═══════════════════════════════════════════════════════════

// ── Install ──
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(LOCAL_ASSETS))
      .then(() => caches.open(CDN_CACHE).then(c => Promise.all(CDN_PRECACHE.map(u => c.match(u).then(h => h || c.add(u)).catch(() => {})))))
      // NOTE: skipWaiting() intentionally removed.
      // New SW waits until user confirms via the in-app update toast.
      // Main thread posts { type: 'SKIP_WAITING' } to trigger activation.
  );
});

// ── Activate ── clean up ALL old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(keys.filter(k => k !== CACHE && k !== CDN_CACHE).map(k => caches.delete(k)))
      )
      .then(() => self.clients.claim())
      .then(() => {
        // Notify all open tabs that the new SW is live
        self.clients.matchAll({ type: 'window' }).then(clients =>
          clients.forEach(c => c.postMessage({ type: 'SW_ACTIVATED' }))
        );
      })
  );
});

// ── Message — controlled update ──
// Main thread sends { type: 'SKIP_WAITING' } only when user taps "Perbarui".
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ═══════════════════════════════════════════════════════════
// FETCH — strategy dispatch
// ═══════════════════════════════════════════════════════════
self.addEventListener('fetch', e => {
  const req = e.request;

  // ── Guard: only handle GET ──
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // ── Guard: skip chrome-extension ──
  if (url.protocol === 'chrome-extension:') return;

  // ── Guard: skip Firebase/Firestore API — pass straight to network ──
  if (FIREBASE_HOSTS.some(h => url.hostname.includes(h))) return;

  // ── CDN assets (Firebase SDK, Google Fonts, unpkg) → Cache First ──
  if (CDN_PREFIXES.some(p => req.url.startsWith(p))) {
    e.respondWith(cacheFirst(req, CDN_CACHE));
    return;
  }

  // ── Navigation / HTML pages → Network First + offline fallback ──
  if (req.destination === 'document' || req.mode === 'navigate') {
    e.respondWith(networkFirst(req));
    return;
  }

  // ── Scripts & Stylesheets → Stale While Revalidate ──
  if (req.destination === 'script' || req.destination === 'style') {
    // [PREMIUM_RESILIENCE] network-first (4 dtk) supaya perbaikan kode langsung sampai ke pengguna, tanpa harus hapus cache.
    e.respondWith(networkFirstTimeout(req, 4000));
    return;
  }

  // ── Images & Fonts → Cache First ──
  if (req.destination === 'image' || req.destination === 'font') {
    e.respondWith(cacheFirst(req));
    return;
  }

  // ── Everything else → pass-through (no SW interception) ──
  // Explicit non-respondWith here means browser falls back to network.
  // This prevents the SW silently swallowing unknown request types.
});

// ── Notification click (Pengingat Harian) ──────────────────────────
// Fokus/buka tab MNN Learning yang sudah ada kalau ada, kalau tidak buka baru.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});
