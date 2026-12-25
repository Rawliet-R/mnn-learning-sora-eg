// ═══════════════════════════════════════════════════════════
//  MNN Learning (English edition) — Polar: Create Checkout
//  api/polar-create-checkout.js  (Vercel Function)
//
//  Dipanggil dari client saat user menekan "Upgrade" di edisi EN.
//  Membuat Checkout Session di Polar (Merchant of Record), menyimpan
//  record "pending" di Firestore (koleksi `transactions`, pola yang sama
//  dengan Tripay), lalu mengembalikan URL checkout untuk di-redirect.
//
//  ENV VARS (Vercel → Settings → Environment Variables):
//    POLAR_ACCESS_TOKEN       = token dari Polar (Settings → Developers)
//    POLAR_PRODUCT_ID         = ID produk "MNN Learning Premium — Lifetime"
//    POLAR_ENV                = sandbox | production   (default: sandbox)
//    FIREBASE_SERVICE_ACCOUNT = { ...JSON service account... }
//    APP_BASE_URL             = https://<domain-edisi-EN>
//
//  Catatan: token sandbox TIDAK bisa dipakai di production (dan sebaliknya).
// ═══════════════════════════════════════════════════════════

const admin = require('firebase-admin');

let _dbInstance = null;
function initFirebase() {
  if (_dbInstance) return _dbInstance;
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    throw new Error('ENV_MISSING: FIREBASE_SERVICE_ACCOUNT is not set.');
  }
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
    });
  }
  _dbInstance = admin.firestore();
  return _dbInstance;
}

function polarBase() {
  return process.env.POLAR_ENV === 'production' ? 'https://api.polar.sh' : 'https://sandbox-api.polar.sh';
}

// IP asli pelanggan — Polar memakainya untuk deteksi negara, mata uang, dan pajak.
// (Tanpa ini Polar melihat IP server Vercel.)
function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (xf) return String(xf).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || undefined;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let db;
  try {
    db = initFirebase();
  } catch (err) {
    console.error('[polar-create-checkout] Firebase init failed:', err.message);
    return res.status(500).json({ error: 'Server is not fully configured: ' + err.message });
  }

  const missing = ['POLAR_ACCESS_TOKEN', 'POLAR_PRODUCT_ID', 'APP_BASE_URL'].filter((k) => !process.env[k]);
  if (missing.length) {
    console.error('[polar-create-checkout] Missing env vars:', missing.join(', '));
    return res.status(500).json({ error: 'Server is not fully configured, missing: ' + missing.join(', ') });
  }

  try {
    const { uid, email } = req.body || {};
    if (!uid || typeof uid !== 'string') {
      return res.status(400).json({ error: 'uid is required (the user must be signed in).' });
    }

    // Feature flag — dokumen config yang sama dengan PAY_FLAG di client
    const settingsSnap = await db.collection('config').doc('appSettings').get();
    const settings = settingsSnap.exists ? settingsSnap.data() : {};
    if (settings.autoPaymentMaintenance || !settings.autoPaymentEnabled) {
      return res.status(503).json({ error: 'Payments are temporarily unavailable.' });
    }

    const ref = `MNN-${uid.slice(0, 8)}-${Date.now()}`;
    const baseUrl = process.env.APP_BASE_URL.replace(/\/$/, '');

    const payload = {
      products: [process.env.POLAR_PRODUCT_ID],
      external_customer_id: uid,
      ...(email ? { customer_email: email } : {}),
      customer_ip_address: clientIp(req),
      // Sama seperti Tripay: halaman kembali BUKAN bukti sukses — client memverifikasi
      // lewat dokumen transactions/{ref} yang diperbarui oleh webhook.
      success_url: `${baseUrl}/?premium=return&ref=${encodeURIComponent(ref)}`,
      metadata: { uid, ref },
    };

    const r = await fetch(`${polarBase()}/v1/checkouts/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => ({}));

    if (!r.ok || !data.url) {
      console.error('[polar-create-checkout] Polar error:', r.status, JSON.stringify(data).slice(0, 500));
      return res.status(502).json({ error: 'Could not start checkout. Please try again in a moment.' });
    }

    await db.collection('transactions').doc(ref).set({
      uid,
      email: email || null,
      provider: 'polar',
      status: 'pending',
      checkoutId: data.id || null,
      amount: typeof data.amount === 'number' ? data.amount : null,
      currency: data.currency || null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // `paymentUrl` = nama field yang sama dengan flow Tripay di client
    return res.status(200).json({ paymentUrl: data.url, ref });
  } catch (err) {
    console.error('[polar-create-checkout] Unexpected error:', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};
