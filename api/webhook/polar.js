// MNN Learning (English edition) — Polar webhook → Firebase Firestore
// Endpoint: POST https://mnn-en.rawliet-app.uk/api/webhook/polar
//
// Env vars (Vercel → Project → Settings → Environment Variables):
//   POLAR_WEBHOOK_SECRET   signing secret of the Polar webhook endpoint
//   FIREBASE_PROJECT_ID    Firebase project id
//   FIREBASE_CLIENT_EMAIL  service account client_email
//   FIREBASE_PRIVATE_KEY   service account private_key (keep the \n line breaks)
//   POLAR_REVOKE_ON_REFUND (optional) "false" to keep Premium after a refund
//
// Events handled: order.paid, checkout.updated (status "succeeded"), order.refunded.
// The buyer is matched by email: the app opens the Polar Checkout Link with ?customer_email=<Firebase email>.

const crypto = require('crypto');
const admin = require('firebase-admin');

function initFirebase() {
  if (!admin.apps.length) {
    const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
    if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
      throw new Error('ENV_MISSING: FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY');
    }
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  }
  return admin.firestore();
}

// Raw body: with bodyParser disabled the request is an unread stream. If something already consumed it
// (req.body set, or a Buffer/string), reuse that instead of waiting for stream events that never come.
async function readRawBody(req) {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf8');
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (typeof req.body === 'string') return req.body;
  if (req.body && typeof req.body === 'object' && (req.readableEnded || req.complete || req.destroyed)) {
    return JSON.stringify(req.body); // last resort: key order may differ, signature can then fail
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// Standard Webhooks: HMAC-SHA256 over "{webhook-id}.{webhook-timestamp}.{rawBody}".
// Main key: base64-decoded secret without the "whsec_" prefix. Fallback: raw utf-8 secret (older Polar behaviour).
function verifySignature(rawBody, headers, secret, toleranceSec = 300) {
  const id = headers['webhook-id'];
  const ts = headers['webhook-timestamp'];
  const sigHeader = headers['webhook-signature'];
  if (!id || !ts || !sigHeader || !secret) return false;

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(ts));
  if (!Number.isFinite(age) || age > toleranceSec) return false;

  const cleanSecret = String(secret).trim();
  const keys = [
    Buffer.from(cleanSecret.replace(/^whsec_/, ''), 'base64'),
    Buffer.from(cleanSecret, 'utf8'),
  ];
  const payload = `${id}.${ts}.${rawBody}`;
  const expectedSigs = keys.map((k) => crypto.createHmac('sha256', k).update(payload).digest());

  return String(sigHeader).split(' ').some((part) => {
    const [version, sig] = part.split(',');
    if (version !== 'v1' || !sig) return false;
    let given;
    try { given = Buffer.from(sig, 'base64'); } catch (e) { return false; }
    return expectedSigs.some((exp) => given.length === exp.length && crypto.timingSafeEqual(given, exp));
  });
}

function buyerEmail(data) {
  const e = (data.customer && data.customer.email) || data.customer_email || (data.user && data.user.email) || '';
  return String(e).trim().toLowerCase();
}

async function findUid(db, email) {
  if (!email) return null;
  try {
    const u = await admin.auth().getUserByEmail(email);
    return u.uid;
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
  }
  const q = await db.collection('users').where('email', '==', email).limit(1).get();
  return q.empty ? null : q.docs[0].id;
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'POST only' });

  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) return res.status(500).json({ success: false, message: 'POLAR_WEBHOOK_SECRET is not set' });

  let db;
  try { db = initFirebase(); }
  catch (err) { console.error('[polar-webhook]', err.message); return res.status(500).json({ success: false, message: err.message }); }

  try {
    const rawBody = await readRawBody(req);
    if (!verifySignature(rawBody, req.headers, secret)) {
      console.error('[polar-webhook] invalid signature');
      return res.status(403).json({ success: false, message: 'Invalid signature' });
    }

    const event = JSON.parse(rawBody);
    const type = event.type;
    const data = event.data || {};

    const isPaid = type === 'order.paid' || (type === 'checkout.updated' && data.status === 'succeeded');
    const isRefund = type === 'order.refunded';
    if (!isPaid && !isRefund) return res.status(200).json({ received: true });

    const email = buyerEmail(data);
    const orderId = data.id || data.order_id || data.checkout_id || crypto.randomUUID();
    const txRef = db.collection('transactions').doc(`POLAR-${orderId}`);

    const uid = await findUid(db, email);
    if (!uid) {
      // 200 so Polar does not retry forever; keep a record so support can activate manually.
      await txRef.set({ provider: 'polar', status: 'unmatched', email, type, createdAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      console.warn('[polar-webhook] no Firebase user for email:', email);
      return res.status(200).json({ received: true, warning: 'no matching user' });
    }

    if (isPaid) {
      const existing = await txRef.get();
      if (existing.exists && existing.data().status === 'paid') return res.status(200).json({ received: true }); // idempotent
      const now = admin.firestore.FieldValue.serverTimestamp();
      const batch = db.batch();
      batch.set(txRef, { uid, email, provider: 'polar', status: 'paid', paidAt: now }, { merge: true });
      batch.set(db.collection('users').doc(uid), {
        isPremium: true,
        premiumProvider: 'polar',
        premiumSource: 'auto-polar',
        premiumUpdatedAt: now,
      }, { merge: true });
      await batch.commit();
      console.log('[polar-webhook] Premium activated for uid:', uid);
    } else if (process.env.POLAR_REVOKE_ON_REFUND !== 'false') {
      const userRef = db.collection('users').doc(uid);
      const u = await userRef.get();
      if (u.exists && u.data().premiumProvider === 'polar') {
        await userRef.set({ isPremium: false, premiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      }
      await txRef.set({ uid, email, provider: 'polar', status: 'refunded', refundedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    }
    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[polar-webhook] error:', err);
    return res.status(500).json({ success: false, message: 'Internal error' }); // Polar retries
  }
}

module.exports = handler;
module.exports.verifySignature = verifySignature;
module.exports.config = { api: { bodyParser: false } };
