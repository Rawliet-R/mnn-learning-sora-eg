/* ═══════════════════════════════════════════════════════════
   MNN Learning — Payment Mode Feature Flag
   payment-flag.js

   TUJUAN:
   Kontrol apakah flow upgrade Premium pakai pembayaran OTOMATIS
   (QRIS dinamis + webhook gateway) atau MANUAL (QRIS statis +
   "Saya Sudah Bayar" + verifikasi Admin lewat WhatsApp).

   dengan codebase yang sudah ada.

   FIRESTORE SCHEMA:
   config/appSettings
   └── autoPaymentEnabled:     boolean  (default: false)
   └── autoPaymentMaintenance: boolean  (default: false)

   LOGIC:
   - autoPaymentMaintenance = true  → paksa MANUAL, apa pun nilai enabled
     (killswitch darurat, misal gateway lagi down)
   - autoPaymentEnabled   = true  → mode OTOMATIS
   - autoPaymentEnabled   = false → mode MANUAL
     (dipakai saat admin online dan mau pegang verifikasi sendiri)
   ═══════════════════════════════════════════════════════════ */

'use strict';

const _PAY_FLAG_FULL = (() => {

    let _config = null;
    let _configLoaded = false;
    let _fetchPromise = null;

    // Default aman: kalau Firestore tidak bisa dibaca, JATUH ke MANUAL.
    // Ini penting — jangan pernah default ke OTOMATIS saat config gagal
    // dibaca, karena itu berarti klien tidak tahu apakah backend siap
    // menerima transaksi otomatis.
    const SAFE_FALLBACK = {
        autoPaymentEnabled:     false,
        autoPaymentMaintenance: false,
    };

    function _fbAvailable() {
        return typeof _fbDb !== 'undefined' && _fbDb !== null;
    }

    async function fetchConfig() {
        if (_configLoaded && _config) return _config;
        if (_fetchPromise) return _fetchPromise;

        if (!_fbAvailable()) {
            console.warn('[PAY_FLAG] _fbDb tidak tersedia — pakai fallback MANUAL');
            _config = { ...SAFE_FALLBACK };
            _configLoaded = true;
            return _config;
        }

        _fetchPromise = (async () => {
            try {
                const snap = await _fbDb.collection('config').doc('appSettings').get();

                if (!snap.exists) {
                    console.warn('[PAY_FLAG] config/appSettings belum ada — fallback MANUAL');
                    _config = { ...SAFE_FALLBACK };
                } else {
                    const data = snap.data();
                    _config = {
                        autoPaymentEnabled:     data.autoPaymentEnabled     === true,
                        autoPaymentMaintenance: data.autoPaymentMaintenance === true,
                    };
                }
                _configLoaded = true;
                return _config;

            } catch (e) {
                console.error('[PAY_FLAG] ❌ Fetch config error:', e.code || '', e.message,
                              '— fallback MANUAL');
                _config = { ...SAFE_FALLBACK };
                _configLoaded = true;
                return _config;
            } finally {
                _fetchPromise = null;
            }
        })();

        return _fetchPromise;
    }

    /** Force refresh — panggil ini kalau admin baru saja toggle flag di panel admin */
    function refresh() {
        _config = null;
        _configLoaded = false;
        _fetchPromise = null;
        return fetchConfig();
    }

    /**
     * @returns {Promise<'auto'|'manual'>}
     */
    async function getMode() {
        const config = await fetchConfig();
        if (config.autoPaymentMaintenance) return 'manual';
        return config.autoPaymentEnabled ? 'auto' : 'manual';
    }

    // Live listener opsional — supaya modal langsung berubah mode kalau
    // admin toggle flag SAAT modal sedang terbuka, tanpa perlu reload.
    let _unsub = null;
    function watch(callback) {
        if (!_fbAvailable()) return () => {};
        _unsub?.();
        _unsub = _fbDb.collection('config').doc('appSettings')
            .onSnapshot(snap => {
                const data = snap.exists ? snap.data() : {};
                _config = {
                    autoPaymentEnabled:     data.autoPaymentEnabled     === true,
                    autoPaymentMaintenance: data.autoPaymentMaintenance === true,
                };
                _configLoaded = true;
                const mode = _config.autoPaymentMaintenance
                    ? 'manual'
                    : (_config.autoPaymentEnabled ? 'auto' : 'manual');
                callback(mode);
            }, err => console.error('[PAY_FLAG] watch error:', err));
        return _unsub;
    }

    return { fetchConfig, getMode, refresh, watch };
})();

// NOTE: app.js already declares a lightweight `const PAY_FLAG` (getMode only) that the
// Premium modal uses. Re-declaring it here threw "Identifier 'PAY_FLAG' has already been
// declared" and stopped this whole file from running. The full API (fetchConfig / refresh /
// watch) is now exposed additively as PAY_FLAG_FULL; PAY_FLAG itself is only set here if
// nothing else defined it, so current payment-mode behaviour is unchanged.
window.PAY_FLAG_FULL = _PAY_FLAG_FULL;
if (typeof PAY_FLAG === 'undefined') window.PAY_FLAG = _PAY_FLAG_FULL;
