// ═══════════════════════════════════════════════════════════
//  MNN Learning (English edition) — Polar: Webhook
//  api/polar-webhook.js  (Vercel Function)
//
//  Polar POST ke URL ini saat ada event. Tugasnya (pola yang sama dengan
//  tripay-callback.js):
//    1. Validasi tanda tangan (Standard Webhooks) — wajib, tanpa ini siapa
//       pun bisa pura-pura "sudah bayar".
//    2. Idempotency — Polar bisa mengirim event yang sama lebih dari sekali.
//    3. order.paid     → users/{uid}.isPremium = true
//       order.refunded → cabut Premium (matikan dengan POLAR_REVOKE_ON_REFUND=false)
//
//  ENV VARS:
//    POLAR_WEBHOOK_SECRET     = signing secret dari endpoint webhook di Polar
//    POLAR_PRODUCT_ID         = (opsional tapi disarankan) hanya order produk ini yang dihitung
//    POLAR_REVOKE_ON_REFUND   = true (default) | false
//    FIREBASE_SERVICE_ACCOUNT = { ...JSON service account... }
//
//  Di dashboard Polar: Settings → Webhooks → Add endpoint
//    URL    : https://<domain-edisi-EN>/api/polar-webhook
//    Format : Raw
//    Events : order.paid, order.refunded
//
//  Body parser Vercel DIMATIKAN (lihat config di bawah) karena tanda tangan
//  dihitung dari body mentah.
// ═══════════════════════════════════════════════════════════

const crypto = require('crypto');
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

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

// Standard Webhooks: HMAC-SHA256 atas "{webhook-id}.{webhook-timestamp}.{body}".
// Kunci HMAC = secret persis seperti yang ditampilkan Polar (utf-8), bukan di-decode base64.
// (SDK resmi Polar meng-encode secret ke base64 lalu library Standard Webhooks men-decode-nya
//  kembali — hasil akhirnya sama dengan memakai bytes utf-8 secret langsung.)
function verifySignature(rawBody, headers, secret, toleranceSec = 300) {
  const id = headers['webhook-id'];
  const ts = headers['webhook-timestamp'];
  const sigHeader = headers['webhook-signature'];
  if (!id || !ts || !sigHeader) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(ts));
  if (!Number.isFinite(age) || age > toleranceSec) return false;

  const expected = crypto
    .createHmac('sha256', Buffer.from(secret, 'utf8'))
    .update(`${id}.${ts}.${rawBody}`)
    .digest();

  // Header bisa berisi beberapa tanda tangan dipisah spasi: "v1,<base64> v1,<base64>"
  return String(sigHeader)
    .split(' ')
    .some((part) => {
      const [version, sig] = part.split(',');
      if (version !== 'v1' || !sig) return false;
      let given;
      try { given = Buffer.from(sig, 'base64'); } catch (e) { return false; }
      return given.length === expected.length && crypto.timingSafeEqual(given, expected);
    });
}

async function findTransaction(db, order) {
  const meta = order.metadata || {};
  if (meta.ref) {
    const snap = await db.collection('transactions').doc(String(meta.ref)).get();
    if (snap.exists) return { ref: snap.ref, data: snap.data() };
  }
  const checkoutId = order.checkout_id || (order.checkout && order.checkout.id);
  if (checkoutId) {
    const q = await db.collection('transactions').where('checkoutId', '==', checkoutId).limit(1).get();
    if (!q.empty) return { ref: q.docs[0].ref, data: q.docs[0].data() };
  }
  return null;
}

function orderProductId(order) {
  return order.product_id || (order.product && order.product.id) || null;
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed. This endpoint only accepts POST from Polar.' });
  }

  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[polar-webhook] POLAR_WEBHOOK_SECRET is not set.');
    return res.status(500).json({ success: false, message: 'POLAR_WEBHOOK_SECRET is not set.' });
  }

  let db;
  try {
    db = initFirebase();
  } catch (err) {
    console.error('[polar-webhook] Firebase init failed:', err.message);
    return res.status(500).json({ success: false, message: 'Server is not fully configured: ' + err.message });
  }

  try {
    const rawBody = await readRawBody(req);

    if (!verifySignature(rawBody, req.headers, secret)) {
      console.error('[polar-webhook] Invalid signature — possible forged request.');
      return res.status(403).json({ success: false, message: 'Invalid signature' });
    }

    const event = JSON.parse(rawBody);
    const type = event.type;
    const order = event.data || {};

    if (type !== 'order.paid' && type !== 'order.refunded') {
      return res.status(200).json({ received: true }); // event lain: bukan urusan kita
    }

    // Hanya produk Premium kita
    const wantedProduct = process.env.POLAR_PRODUCT_ID;
    if (wantedProduct && orderProductId(order) && orderProductId(order) !== wantedProduct) {
      return res.status(200).json({ received: true, ignored: 'other product' });
    }

    const tx = await findTransaction(db, order);
    const uid = (tx && tx.data.uid) || (order.customer && order.customer.external_id) || (order.metadata && order.metadata.uid);
    if (!uid) {
      console.error('[polar-webhook] Cannot map order to a user:', order.id);
      return res.status(200).json({ received: true, warning: 'no uid' }); // 200 supaya Polar tidak retry terus
    }

    if (type === 'order.paid') {
      if (tx && tx.data.status === 'paid') return res.status(200).json({ received: true }); // idempotent

      const txRef = tx ? tx.ref : db.collection('transactions').doc(`POLAR-${order.id}`);
      const batch = db.batch();
      batch.set(
        txRef,
        {
          uid,
          provider: 'polar',
          status: 'paid',
          polarOrderId: order.id || null,
          paidAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      batch.set(
        db.collection('users').doc(uid),
        {
          isPremium: true,
          premiumSource: 'auto-polar',
          premiumActivatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      await batch.commit();
      console.log('[polar-webhook] Premium activated for uid:', uid);
    } else {
      // order.refunded
      if (tx) await tx.ref.set({ status: 'refunded', refundedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      if (process.env.POLAR_REVOKE_ON_REFUND !== 'false') {
        const userRef = db.collection('users').doc(uid);
        const u = await userRef.get();
        // Hanya cabut jika Premium-nya memang berasal dari Polar (jangan sentuh aktivasi manual/Tripay)
        if (u.exists && u.data().premiumSource === 'auto-polar') {
          await userRef.set({ isPremium: false, premiumRevokedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
          console.log('[polar-webhook] Premium revoked (refund) for uid:', uid);
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[polar-webhook] Unexpected error:', err);
    return res.status(500).json({ success: false, message: 'Internal error' }); // Polar akan retry
  }
}

module.exports = handler;
module.exports.verifySignature = verifySignature; // diekspor untuk pengujian
module.exports.config = { api: { bodyParser: false } };
