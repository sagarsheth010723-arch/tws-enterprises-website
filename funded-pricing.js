'use strict';

const FundedOffer = (() => {
  const api = 'https://fundedone-payment-backend.onrender.com/';
  const catalog = [
    ['Ignite',10000,99,99], ['Prime',25000,149,149], ['Elite',50000,249,299],
    ['Apex',100000,349,499], ['Pro',250000,599,799], ['Titan',500000,799,1099]
  ];
  const plans = new Map(catalog.map(([name,size,offer,regular])=>[size,{name,offer,regular}]));
  const end = Date.parse('2027-01-01T00:00:00+05:30');
  const oldEnd = Date.parse('2027-01-02T00:00:00+05:30');
  const revised = id => /^(?:F4F?|FP)_/.test(id);
  const promotional = id => /^(NY27_|F2NY_|F3NY_|F4F_)/.test(id);
  const legacy = order => order && !/^(F2_|F2NY_|F3_|F3NY_|F4F?_|FP_)/.test(order.id);
  const linkFor = plan => 'funded-payment.html?plan=' + plan;
  let info, offset = 0, user, revision = 0, timer;
  const now = () => Date.now()+offset;
  const active = () => !!info?.active && now()<end;
  const enabled = () => !!info?.enabled && (!info.active || active());
  const listeners = new Set();

  function forOrder(order) {
    if (revised(order.id)) return order.id.startsWith('F4F_');
    const time = order.createdAt?.toMillis?.() ?? order.createdAt?.seconds * 1000;
    return promotional(order.id) && Number.isFinite(time) && time < oldEnd;
  }
  function bundle(plan, founding, quantity = 1, resets = 0) {
    if (![1,2,3].includes(quantity) || ![0,1,2,3].includes(resets)) {
      throw new RangeError('Choose a valid pack and reset option.');
    }
    const regular = plan.regular * 100;
    const first = (founding ? plan.offer : plan.regular) * 100;
    const accountFees = [first, Math.round(first * 70 / 100), Math.round(first * 50 / 100)].slice(0,quantity);
    const protectionPercent = [0,15,25,35][resets];
    const subtotal = accountFees.reduce((sum,cents)=>sum+cents,0);
    const combo = first * quantity - subtotal;
    const protection = Math.round(subtotal * protectionPercent / 100);
    return {
      quantity, resets, accountFees:accountFees.map(cents=>cents/100), protectionPercent,
      deposit: regular * quantity / 100, foundingSavings: (regular-first)*quantity / 100,
      comboSavings: combo / 100, subtotal: subtotal / 100, protection: protection / 100,
      discount: ((regular-first)*quantity+combo) / 100, total: (subtotal+protection) / 100
    };
  }

  function price(amount, applied=active(), order) {
    if (!order || revised(order.id)) {
      const plan = plans.get(amount);
      if (order?.pack) return {...order.pack,total:order.feeUsd};
      const total = order?.feeUsd ?? (applied ? plan.offer : plan.regular);
      return {deposit:plan.regular,discount:plan.regular-total,total};
    }
    let deposit = {5000:250,10000:375,25000:750,40000:800}[amount];
    if (legacy(order)) deposit = amount / 10;
    else if (order.id.startsWith('F2')) deposit = {5000:175,10000:300,25000:500,40000:400}[amount];
    const discount = applied ? deposit * 0.3 : 0;
    return {deposit,discount,total:deposit-discount};
  }
  function valid(row) {
    return revised(row?.id) && !row.paymentReview && (!row.expiresAt || row.expiresAt>now());
  }
  function openRequest(orders, amount, quantity=1, resets=0) {
    return orders.find(row=>!row.privateId && row.amount===amount && (row.quantity ?? 1)===quantity &&
      (row.resets ?? 0)===resets && valid(row) && row.founding===active() &&
      row.depositStatus!=='received' && row.accepted && ['approved','pending'].includes(row.status));
  }
  async function call(path,identity,body) {
    const options = {cache:'no-store',signal:AbortSignal.timeout(90000)};
    if (identity) {
      options.method='POST';
      options.headers={Authorization:'Bearer '+await identity.getIdToken(),'Content-Type':'application/json'};
      options.body=JSON.stringify(body || {});
    }
    const response = await fetch(api+path,options);
    const result = await response.json();
    if (!response.ok || result.mode!=='live') throw new Error(result.error || 'Pricing unavailable. Please retry.');
    return result;
  }
  let previousState;
  function notify() {
    const text = !info ? 'Checking plan availability…' : active()
      ? 'Founding 100 · '+info.claimed+' paid · '+info.reserved+' reserved · '+info.available+' available'
      : info.waiting ? 'All remaining places are temporarily reserved.'
      : enabled() ? 'Standard fees' : 'Founding offer closed · Sales paused';
    for (const el of document.querySelectorAll('[data-availability]')) el.textContent=text;
    const state=[active(),enabled(),info?.used,info?.reserved,info?.claimed].join('/');
    if (previousState!==state || document.querySelector('#options')) {
      previousState=state;
      for (const render of listeners) render(active());
    }
  }
  async function refresh(identity=user) {
    user=identity;
    const version=++revision;
    clearTimeout(timer);
    try {
      const data=await call('offer',identity);
      if (version!==revision) return;
      if (data.end!==end || !data.plans.every(p=>plans.get(p.size)?.offer===p.offer &&
        plans.get(p.size)?.regular===p.regular) || data.plans.length!==plans.size) throw Error();
      offset=data.now-Date.now();
      info=data;
    } catch {
      if (version!==revision) return;
      info=null;
    }
    timer=setTimeout(()=>{
      if (info?.active && now()>=end) notify();
      refresh();
    },info ? Math.min(30000,end>now()?end-now()+1:30000) : 12000);
    notify();
    if (!info) for (const el of document.querySelectorAll('[data-availability]'))
      el.textContent='Pricing unavailable. Retrying…';
  }
  function bindExpiry(render) {
    listeners.add(render);
    render(active());
  }
  async function create(session,amount,quantity=1,resets=0) {
    if (!enabled()) throw Error('Check plan availability before paying.');
    const {fs,db,auth}=session;
    const nonce=fs.doc(fs.collection(db,'orders')).id;
    try {
      const founding=active();
      const pack=bundle(plans.get(amount),founding,quantity,resets);
      return await call('purchase',auth.currentUser,{nonce,amount,quantity,resets,accepted:true,founding,feeUsd:pack.total});
    } catch(error) {
      refresh(auth.currentUser);
      throw error;
    }
  }
  if (!/funded-(admin|offer)\.html$/.test(location.pathname)) {
    refresh();
    document.addEventListener('visibilitychange',()=>{if (!document.hidden) refresh();});
  }
  return {call,plans,bundle,end,now,active,enabled,valid,price,forOrder,promotional,legacy,openRequest,linkFor,bindExpiry,refresh,create};
})();
