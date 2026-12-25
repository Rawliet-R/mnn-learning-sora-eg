const Module=require('module'); const crypto=require('crypto'); const {Webhook}=require('standardwebhooks');
// ---- in-memory Firestore mock
const store={}; 
function docRef(col,id){ return {col,id,
  async get(){ const d=(store[col]||{})[id]; return {exists:!!d,data:()=>d,ref:docRef(col,id)}; },
  async set(v,opt){ store[col]=store[col]||{}; store[col][id]=opt&&opt.merge?{...(store[col][id]||{}),...v}:v; },
  async update(v){ store[col][id]={...store[col][id],...v}; } }; }
function query(c,f,v){
  return { limit(){ return { async get(){
    const hits=Object.entries(store[c]||{}).filter(([k,d])=>d[f]===v);
    return {empty:!hits.length, docs:hits.map(([k,d])=>({ref:docRef(c,k),data:()=>d}))};
  } }; } };
}
const fsMock={
  collection(c){ return { doc:(i)=>docRef(c,i), where:(f,op,v)=>query(c,f,v) }; },
  batch(){ const ops=[]; return {
    set(r,v,o){ops.push(()=>r.set(v,o))}, update(r,v){ops.push(()=>r.update(v))},
    async commit(){ for(const f of ops) await f(); } }; }
};
const adminMock={apps:[1],initializeApp(){},credential:{cert:x=>x},firestore:Object.assign(()=>fsMock,{FieldValue:{serverTimestamp:()=>'TS'}})};
const orig=Module._load; Module._load=function(r,...a){ if(r==='firebase-admin') return adminMock; return orig.call(this,r,...a); };
process.env.FIREBASE_SERVICE_ACCOUNT='{}'; process.env.POLAR_ACCESS_TOKEN='tok'; process.env.POLAR_PRODUCT_ID='prod_1'; process.env.APP_BASE_URL='https://en.example.com'; process.env.POLAR_WEBHOOK_SECRET='polar_whs_testsecret123';
const create=require('../api/polar-create-checkout.js'); const hook=require('../api/polar-webhook.js');
const mkRes=()=>{const r={code:0,body:null,status(c){r.code=c;return r},json(b){r.body=b;return r}};return r};
const assert=require('assert');
(async()=>{
  // 1. signature: ours vs official library (secret base64-encoded like Polar's SDK does)
  const body=JSON.stringify({type:'x'}); const id='msg_1', ts=String(Math.floor(Date.now()/1000));
  const wh=new Webhook(Buffer.from(process.env.POLAR_WEBHOOK_SECRET,'utf8').toString('base64'));
  const sig=wh.sign(id,new Date(Number(ts)*1000),body);
  assert(hook.verifySignature(body,{'webhook-id':id,'webhook-timestamp':ts,'webhook-signature':sig},process.env.POLAR_WEBHOOK_SECRET),'official sig must verify');
  assert(!hook.verifySignature(body+' ',{'webhook-id':id,'webhook-timestamp':ts,'webhook-signature':sig},process.env.POLAR_WEBHOOK_SECRET),'tampered body must fail');
  assert(!hook.verifySignature(body,{'webhook-id':id,'webhook-timestamp':String(Number(ts)-4000),'webhook-signature':sig},process.env.POLAR_WEBHOOK_SECRET),'stale timestamp must fail');
  console.log('signature OK (matches standardwebhooks lib)');
  // 2. create-checkout with mocked Polar fetch
  store.config={appSettings:{autoPaymentEnabled:true}};
  let sent; global.fetch=async(url,opt)=>{ sent={url,opt,body:JSON.parse(opt.body)}; return {ok:true,status:201,json:async()=>({id:'co_123',url:'https://sandbox.polar.sh/checkout/co_123',amount:999,currency:'usd'})}; };
  let r=mkRes(); await create({method:'POST',headers:{'x-forwarded-for':'1.2.3.4, 5.6.7.8'},body:{uid:'user12345678abc',email:'a@b.c'}},r);
  assert.equal(r.code,200); assert(r.body.paymentUrl.includes('co_123'));
  console.log('create-checkout ->',sent.url,JSON.stringify(sent.body));
  assert.equal(sent.body.external_customer_id,'user12345678abc'); assert.equal(sent.body.customer_ip_address,'1.2.3.4'); assert(sent.body.success_url.startsWith('https://en.example.com/?premium=return&ref=MNN-user1234-'));
  const ref=r.body.ref; assert.equal(store.transactions[ref].status,'pending');
  // flag off -> 503
  store.config.appSettings.autoPaymentEnabled=false; r=mkRes(); await create({method:'POST',headers:{},body:{uid:'u'}},r); assert.equal(r.code,503); store.config.appSettings.autoPaymentEnabled=true;
  // 3. webhook order.paid
  const sendHook=async(evt,{badSig}={})=>{ const raw=JSON.stringify(evt); const id='msg_'+Math.random(), ts=String(Math.floor(Date.now()/1000)); const s=wh.sign(id,new Date(Number(ts)*1000),badSig?raw+'x':raw);
    const handlers={}; const req={method:'POST',headers:{'webhook-id':id,'webhook-timestamp':ts,'webhook-signature':s},on(e,f){handlers[e]=f}}; const res=mkRes(); const p=hook(req,res); handlers.data(raw); handlers.end(); await p; return res; };
  const paid={type:'order.paid',data:{id:'ord_1',product_id:'prod_1',checkout_id:'co_123',metadata:{uid:'user12345678abc',ref},customer:{external_id:'user12345678abc'}}};
  r=await sendHook(paid,{badSig:true}); assert.equal(r.code,403); assert(!store.users);
  r=await sendHook(paid); assert.equal(r.code,200); assert.equal(store.users.user12345678abc.isPremium,true); assert.equal(store.users.user12345678abc.premiumSource,'auto-polar'); assert.equal(store.transactions[ref].status,'paid');
  console.log('order.paid -> premium on, tx paid');
  // idempotent
  store.users.user12345678abc.isPremium='untouched'; r=await sendHook(paid); assert.equal(store.users.user12345678abc.isPremium,'untouched');
  // wrong product ignored
  r=await sendHook({type:'order.paid',data:{...paid.data,product_id:'other',id:'ord_2',metadata:{uid:'zzz'},customer:{external_id:'zzz'}}}); assert(!(store.users&&store.users.zzz));
  // fallback via checkout_id only (no metadata)
  store.transactions['MNN-x-1']={uid:'uX',status:'pending',checkoutId:'co_999'}; r=await sendHook({type:'order.paid',data:{id:'ord_3',product_id:'prod_1',checkout_id:'co_999'}}); assert.equal(store.users.uX.isPremium,true);
  // refund revokes only polar-sourced
  store.users.user12345678abc.isPremium=true; r=await sendHook({type:'order.refunded',data:{...paid.data}}); assert.equal(store.users.user12345678abc.isPremium,false);
  store.users.manualU={isPremium:true,premiumSource:'manual'}; store.transactions['MNN-m-1']={uid:'manualU',status:'paid',checkoutId:'co_m'}; r=await sendHook({type:'order.refunded',data:{id:'o9',product_id:'prod_1',checkout_id:'co_m'}}); assert.equal(store.users.manualU.isPremium,true);
  // unrelated event
  r=await sendHook({type:'customer.created',data:{}}); assert.equal(r.code,200);
  console.log('ALL TESTS PASSED');
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
