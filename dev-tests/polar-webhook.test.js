// Run: node dev-tests/polar-webhook.test.js   (firebase-admin is stubbed, no network)
const Module = require('module'), crypto = require('crypto'), assert = require('assert');
const store = {}; const authUsers = { 'buyer@example.com': 'UID1' };
const fakeDb = {
  collection: (c) => ({
    doc: (id) => ({ _k: c + '/' + id, get: async () => ({ exists: !!store[c + '/' + id], data: () => store[c + '/' + id] }),
      set: async (d) => { store[c + '/' + id] = Object.assign(store[c + '/' + id] || {}, d); } }),
    where: () => ({ limit: () => ({ get: async () => ({ empty: true, docs: [] }) }) }) }),
  batch: () => { const ops = []; return { set: (r, d) => ops.push([r, d]), commit: async () => { for (const [r, d] of ops) await r.set(d); } }; },
};
const adminStub = { apps: [1], initializeApp() {}, credential: { cert: () => ({}) },
  firestore: Object.assign(() => fakeDb, { FieldValue: { serverTimestamp: () => 'TS' } }),
  auth: () => ({ getUserByEmail: async (e) => { if (authUsers[e]) return { uid: authUsers[e] }; const x = new Error('nf'); x.code = 'auth/user-not-found'; throw x; } }) };
const orig = Module._load; Module._load = function (r, ...a) { return r === 'firebase-admin' ? adminStub : orig.call(this, r, ...a); };
process.env.POLAR_WEBHOOK_SECRET = 'whsec_' + Buffer.from('super-secret-key-bytes').toString('base64') + '\n'; process.env.FIREBASE_PROJECT_ID = 'p'; process.env.FIREBASE_CLIENT_EMAIL = 'e'; process.env.FIREBASE_PRIVATE_KEY = 'k';
let MODE = 'base64';
const handler = require('../api/webhook/polar.js');
function call(event, { badSig = false, stringBody = false } = {}) {
  const body = JSON.stringify(event), id = 'msg_1', ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.createHmac('sha256', MODE === 'utf8' ? Buffer.from(process.env.POLAR_WEBHOOK_SECRET.trim(), 'utf8') : Buffer.from('super-secret-key-bytes')).update(`${id}.${ts}.${body}`).digest('base64');
  const handlers = {}; const req = { method: 'POST', headers: { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': 'v1,' + (badSig ? 'AAAA' : sig) }, on: (e, f) => { handlers[e] = f; } };
  let out; const res = { status(c) { out = { code: c }; return this; }, json(j) { out.body = j; return this; } };
  if (stringBody) req.body = body;
  const p = handler(req, res); if (!stringBody) { handlers.data(body); handlers.end(); } return p.then(() => out);
}
(async () => {
  assert.strictEqual((await call({ type: 'order.paid', data: { id: 'o1', customer: { email: 'Buyer@Example.com' } } }, { badSig: true })).code, 403);
  assert.strictEqual((await call({ type: 'order.paid', data: { id: 'o1', customer: { email: 'Buyer@Example.com' } } })).code, 200);
  assert.strictEqual(store['users/UID1'].isPremium, true); assert.strictEqual(store['users/UID1'].premiumProvider, 'polar');
  assert.strictEqual(store['transactions/POLAR-o1'].status, 'paid');
  await call({ type: 'order.paid', data: { id: 'o2', customer: { email: 'nobody@example.com' } } });
  assert.strictEqual(store['transactions/POLAR-o2'].status, 'unmatched');
  store['users/UID1'].isPremium = false;
  await call({ type: 'checkout.updated', data: { id: 'c3', status: 'succeeded', customer_email: 'buyer@example.com' } });
  assert.strictEqual(store['users/UID1'].isPremium, true);
  await call({ type: 'checkout.updated', data: { id: 'c4', status: 'open', customer_email: 'buyer@example.com' } });
  await call({ type: 'order.refunded', data: { id: 'o1', customer: { email: 'buyer@example.com' } } });
  assert.strictEqual(store['users/UID1'].isPremium, false);
  MODE = 'utf8'; // older Polar: raw utf-8 secret as key
  assert.strictEqual((await call({ type: 'order.paid', data: { id: 'o9', customer: { email: 'buyer@example.com' } } })).code, 200);
  MODE = 'base64'; // body already read by the platform (string)
  assert.strictEqual((await call({ type: 'order.paid', data: { id: 'o10', customer: { email: 'buyer@example.com' } } }, { stringBody: true })).code, 200);
  console.log('polar webhook: all tests passed');
})().catch(e => { console.error(e); process.exit(1); });
