'use strict';
const byId = id => document.getElementById(id);
const personal = byId('personal');
const payout = byId('payout');
const {money, amounts} = visitor;
const titles = {
  analytics:'Analytics', history:'Trade history', calendar:'P&L calendar', settlement:'Weekly settlement',
  withdraw:'Withdrawals', deposit:'Deposit & refund', transactions:'Transactions', docs:'Documents',
  rules:'Rule monitor',cert:'Certificates',kyc:'Verification',settings:'Settings',help:'Help & tickets',alerts:'Notifications',
  overview:'Overview', plans:'Buy Account', payment:'Payments', accounts:'Trading account',
  profile:'My Profile', bank:'Bank & UPI', checkout:'Account details', review:'Review order'
};
let selected = visitor.plan;
let profile = {};
let bank = {};
let live, uid;
const ref=(name,id=uid)=>live.fs.doc(live.db,name,id);
const save=async(name,value)=>live.fs.setDoc(ref(name),value);
let liveAccounts=[];
let liveRequests=[];
let liveSettlements=[];
const liveLoaded = new Set();
let page;
let reviewReady = false;
const orders = [];

function add(parent, tag, text) {
  const child = document.createElement(tag);
  child.textContent = text;
  parent.append(child);
  return child;
}

function icons() {
  const paths = {
    chart:'M3 3v18h18M7 16l5-6 4 3 5-8',
    clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
    shield:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 11l3 3 5-5',
    arrow:'M5 19L19 5M7 5h12v12',
    calendar:'M3 5h18v16H3zM7 2v6M17 2v6M3 11h18M8 15h1m5 0h1',
    award:'M12 2a7 7 0 1 0 .01 0M8 15l-2 7 6-3 6 3-2-7',
    settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zM13 14h4v6h-4z',
    panel:'M2 4h20v16H2zM9 4v16',
    sun:'M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    bell:'M3 18h18l-2-4V9a7 7 0 0 0-14 0v5zM10 21h4',
    grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    plus:'M12 6v12M6 12h12M12 2a10 10 0 1 0 .01 0',
    card:'M2 5h20v14H2zM2 10h20M6 15h4',
    wallet:'M21 10V6H5a2 2 0 0 1 0-4h13v4M3 4v15q0 2 2 2h16v-5M22 10h-6a3 3 0 0 0 0 6h6z',
    user:'M12 3a4 4 0 1 0 .01 0M4 21a8 7 0 0 1 16 0',
    bank:'M2 8l10-6 10 6H2zM5 11v7M12 11v7M19 11v7M2 21h20',
    file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6',
    help:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17v.1',
    exit:'M11 3H4v18h7M10 12h12l-5-5M22 12l-5 5'
  };
  for (const element of document.querySelectorAll('[data-icon]')) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',paths[element.dataset.icon]);
    svg.append(path);
    element.prepend(svg);
  }
}

function drawWaves() {
  const canvas = document.querySelector('canvas');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width) return;
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  const gradient = ctx.createLinearGradient(0,0,width,0);
  gradient.addColorStop(.3,'#89ffb000');
  gradient.addColorStop(.78,'#8cffa8aa');
  gradient.addColorStop(1,'#9dffba33');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = .85;
  for (let i=0; i<50; i++) {
    const t = i / 50;
    ctx.beginPath();
    ctx.moveTo(width * .23,height);
    ctx.bezierCurveTo(width * .62,height * (1.5-t),width * .69,height * (-1+t*2),width * 1.12,height * (width<620 ? 1.6 : .95-t));
    ctx.stroke();
  }
}

let focusPlan;
function plans() {
  focusPlan = FundedPlans.create(byId('cards'), {
    amounts,
    initial: selected,
    onSelect(amount) {
      byId('comparePlans').href = 'funded.html?plan=' + amount + '#accounts';
      byId('plans').querySelector('[data-offer-chat]').href = FundedOffer.linkFor(amount);
    },
    onBuy(amount) {
      selected = amount;
      reviewReady = false;
      location.hash = 'checkout';
    }
  });
}

function sortedOrders() {
  return [...orders].sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

function showAvatar(target,url) {
  target.textContent = (profile.fullName || 'Trader')[0].toUpperCase();
  if (url) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = url;
    target.replaceChildren(img);
  }
}

function updateOverview() {
  const name = profile.fullName?.split(' ')[0] || 'Trader';
  byId('displayName').textContent = name;
  byId('greeting').textContent = profile.fullName ? 'Welcome, ' + name + '.' : 'Welcome, trader.';
  showAvatar(document.querySelector('header .avatar'),'');
  const required = [...personal.querySelectorAll('[required]')];
  const progress = Math.round(required.filter(field=>profile[field.name]).length / required.length * 100);
  byId('progress').textContent = progress + '%';
  document.querySelector('progress').value = progress;
  byId('orderCount').textContent = orders.length;
  byId('activeCount').textContent = liveAccounts.filter(a=>a.status==='active').length;
  const purchases = sortedOrders();
  const latest = purchases[0];
  byId('latestOrder').textContent = latest
    ? money(latest.amount) + ' account · ' + purchaseState(latest)[1]
    : 'No purchase requests yet.';
  byId('latestPayment').hidden = !latest;
  if (latest) byId('latestPayment').href = paymentLink(latest.id);
  byId('orders').replaceChildren();
  if (!orders.length) add(byId('orders'),'p','Your purchase requests will appear here.');
  for (const order of purchases) {
    const row = add(byId('orders'), 'article', '');
    const thumbnail = FundedPlans.front(order.amount);
    thumbnail.setAttribute('aria-hidden','true');
    row.append(thumbnail);
    const details = add(row, 'div', '');
    add(details, 'small', String(order.status || 'pending'));
    add(details, 'strong', money(order.amount) + ' account');
    const deposit = order.depositStatus === 'received' ? 'Received' : 'Unconfirmed';
    const date = order.createdAt?.toDate().toLocaleString() || 'Pending';
    add(details, 'span', money(order.amount / 10) + ' deposit · ' + deposit + ' · ' + date);
    if (order.status === 'approved') add(details, 'p', 'MT5 credentials will appear here when assigned.');
    const link = add(row, 'a', eligible(order) ? 'Pay deposit (test) →' : 'View payment →');
    link.className = 'action';
    link.href = paymentLink(order.id);
  }
}

// Test checkout only. Backend independently enforces TEST_UID and payment verification.
const paymentTester = 'DUR1rIrNP1aOk40CKWxpABst22g2';
let razorpayLoader;
async function paymentAPI(path, orderId, extra = {}) {
  const user = live?.auth.currentUser;
  if (!user || user.uid !== paymentTester || !user.emailVerified) throw new Error('Test access required');
  const response = await fetch('https://fundedone-payment-backend.onrender.com/'+path, {
    method:'POST', headers:{Authorization:'Bearer '+await user.getIdToken(), 'Content-Type':'application/json'},
    body:JSON.stringify({...extra,orderId}), signal:AbortSignal.timeout(90000)
  });
  const result = await response.json();
  if (!response.ok || result.mode !== 'test') throw new Error(result.error || 'Test service unavailable');
  return result;
}
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoader) razorpayLoader = new Promise((resolve,reject)=>{
    const script=document.createElement('script'); script.src='https://checkout.razorpay.com/v1/checkout.js';
    const timeout = setTimeout(() => {
      script.remove();
      reject(new Error('Razorpay took too long to load. Try again.'));
    }, 20000);
    script.onload = () => {
      clearTimeout(timeout);
      if (window.Razorpay) resolve();
      else reject(new Error('Checkout unavailable'));
    };
    script.onerror = () => {
      clearTimeout(timeout);
      script.remove();
      reject(new Error('Could not load Razorpay'));
    };
    document.head.append(script);
  }).catch(error=>{razorpayLoader=null;throw error;});
  return razorpayLoader;
}
const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR'});
const testState = new Map();
let paymentOrderId = '';
let gatewayOpen = false;

function paymentLink(id) {
  return '#payment/' + encodeURIComponent(id);
}

function eligible(order) {
  return live?.auth.currentUser?.uid === paymentTester && uid === paymentTester &&
    order?.uid === uid && order.status === 'approved' && order.accepted === true &&
    order.depositStatus !== 'received' && amounts.includes(order.amount);
}

function purchaseState(order) {
  if (order.status === 'rejected') {
    return ['rejected', 'Request declined', 'Contact support if you have a question about this decision.'];
  }
  if (order.depositStatus === 'received') {
    const note = order.status === 'approved'
      ? 'Your deposit is confirmed. Check Account & MT5 for your account details.'
      : 'Your deposit is confirmed. Your account request is still under review.';
    return ['received', 'Deposit received', note];
  }
  if (order.status === 'approved') {
    return ['approved', 'Request approved', 'The team will confirm your deposit separately.'];
  }
  return ['pending', 'Awaiting approval', 'Your request is with the team. This page updates when the review is complete.'];
}

function drawPayment() {
  const choices = sortedOrders();
  if (!paymentOrderId && choices.length) paymentOrderId = choices[0].id;
  const order = choices.find(row => row.id === paymentOrderId);
  byId('flow').hidden = !order;
  const picker = byId('orderSelect');
  picker.replaceChildren();
  for (const row of choices) {
    picker.add(new Option(money(row.amount) + ' · ' + (row.status || 'pending') + ' · ' + row.id, row.id));
  }
  picker.value = order?.id || '';
  byId('switchOrder').hidden = !order || choices.length < 2;
  byId('gateway').hidden = !eligible(order);
  byId('summary').hidden = !order;
  const track = document.querySelector('.payment-track');
  track.hidden = !order;
  const state = byId('paymentState');
  state.replaceChildren();

  if (!order) {
    state.dataset.state = 'empty';
    if (!liveLoaded.has('orders')) {
      add(state, 'p', 'Loading purchase requests…');
    } else if (paymentOrderId) {
      add(state, 'h3', 'Order unavailable');
      add(state, 'a', 'Return to your purchase history →').href = '#accounts';
    } else {
      add(state, 'h3', 'No purchase requests yet');
      add(state, 'a', 'Choose a plan →').href = '#plans';
    }
    return;
  }

  const [status, heading, note] = purchaseState(order);
  state.dataset.state = status;
  summary(order.amount);
  add(state, 'span', '').className = 'status-symbol';
  add(state, 'h3', heading);
  add(state, 'p', note);
  const reference = add(state, 'div', '');
  reference.className = 'pay-reference';
  add(reference, 'span', 'Order ID');
  add(reference, 'b', order.id);
  const copy = add(reference, 'button', 'Copy ID');
  copy.type = 'button';
  copy.setAttribute('aria-live','polite');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      copy.textContent = 'Copied ✓';
    } catch {
      copy.textContent = 'Select the ID to copy';
    }
  };

  // Deposit confirmation and approval are independent admin actions.
  const approved = order.status === 'approved';
  const declined = order.status === 'rejected';
  const received = order.depositStatus === 'received';
  const steps = [...track.children];
  steps[1].textContent = declined ? 'Declined' : approved ? 'Approved' : 'In review';
  steps[2].textContent = received ? 'Received' : 'Deposit';
  const complete = [true, approved, received];
  steps.forEach((step, i) => {
    step.classList.toggle('cleared', complete[i]);
    step.classList.toggle('declined', i === 1 && declined);
    if (!declined && i === complete.indexOf(false)) step.setAttribute('aria-current','step');
    else step.removeAttribute('aria-current');
  });
  if (status === 'rejected') add(state, 'a', 'Contact support →').href = '#help';
  if (status === 'approved' && !eligible(order)) add(state, 'a', 'Ask about your deposit →').href = '#help';
  if (status === 'received') add(state, 'a', 'Account & MT5 →').href = '#accounts';
  if (eligible(order)) drawTest(order);
}

byId('orderSelect').onchange = event => {
  location.hash = paymentLink(event.target.value);
};

function drawTest(order) {
  if (testState.has(order.id) && testState.get(order.id).plan !== order.amount) testState.delete(order.id);
  const state = testState.get(order.id) || {};
  const quote = state.quote;
  const captured = state.captured === true;
  const busy = !!state.busy || gatewayOpen;
  byId('quote').hidden = !quote;
  byId('inr').textContent = quote ? inr.format(quote.amount / 100) : '';
  byId('rate').textContent = quote ? '1 USD = ' + inr.format(quote.usdInr) : '';
  const message = byId('testMessage');
  message.textContent = state.message || '';
  message.dataset.status = state.phase || 'idle';
  const pay = byId('payTest');
  pay.hidden = captured || !!state.pendingResponse;
  pay.disabled = busy;
  pay.textContent = state.busy || (quote ? 'Pay ' + inr.format(quote.amount / 100) + ' · Test' : 'Prepare test checkout');
  pay.setAttribute('aria-busy', String(busy));
  byId('checkTest').disabled = busy;
}

function currentOrder() {
  return orders.find(row => row.id === paymentOrderId);
}

// Keep the backend quote tied to this specific approved order. A capture only
// changes the test panel. Firestore's deposit status drives the real receipt.
async function requestTest(path, order, response) {
  const state = testState.get(order.id);
  if (!state || !eligible(order) || state.busy) return;
  state.busy = {checkout: 'Preparing checkout…', verify: 'Verifying payment…', status: 'Checking status…'}[path];
  state.phase = 'loading';
  state.message = path === 'verify' ? 'Waiting for server confirmation.' : 'Connecting to the test payment service…';
  if (page === 'payment' && order.id === paymentOrderId) drawTest(order);
  try {
    let result = await paymentAPI(path, order.id, response);
    // A lost verification response can be retried without opening a second checkout.
    if (path === 'status' && result.status === 'created' && state.pendingResponse &&
        state.quote?.order_id === result.order_id && eligible(currentOrder()) && currentOrder().id === order.id) {
      result = await paymentAPI('verify', order.id, state.pendingResponse);
    }
    if (!/^rzp_test_[a-zA-Z0-9]+$/.test(result.key) ||
        !/^order_[a-zA-Z0-9]+$/.test(result.order_id) ||
        !Number.isSafeInteger(result.amount) || result.amount <= 0 ||
        result.currency !== 'INR' || !Number.isFinite(result.usdInr) ||
        result.amount !== order.amount / 10 * Math.round(result.usdInr * 100) ||
        (state.quote && (state.quote.order_id !== result.order_id || state.quote.amount !== result.amount))) {
      throw new Error('Unable to confirm the test amount.');
    }
    if (result.status === 'captured') {
      delete state.pendingResponse;
      state.quote = result;
      state.captured = true;
      state.phase = 'success';
      state.message = 'Test payment verified. Your actual deposit still needs confirmation.';
    } else if (result.status === 'created' && path !== 'verify' && !state.pendingResponse && !state.captured) {
      await loadRazorpay();
      state.quote = result;
      state.phase = 'ready';
      state.message = 'Review the test amount before opening Razorpay.';
    } else {
      state.phase = 'waiting';
      state.message = 'Capture pending. Check the test payment again shortly.';
    }
  } catch (error) {
    if (!state.pendingResponse && !state.captured) delete state.quote;
    state.phase = 'error';
    state.message = error.message + (path === 'verify' ? ' Check the test payment again.' : '');
  } finally {
    state.busy = '';
    if (page === 'payment' && paymentOrderId === order.id && eligible(currentOrder())) {
      drawTest(currentOrder());
      const panel = byId('gateway');
      const bounds = panel.getBoundingClientRect();
      if (bounds.top > 0 && bounds.top < innerHeight && bounds.bottom > innerHeight) {
        panel.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      }
    }
  }
}

function testAction(checkStatus) {
  const order = currentOrder();
  if (!eligible(order) || gatewayOpen) return;
  if (!testState.has(order.id)) testState.set(order.id, {plan: order.amount});
  const state = testState.get(order.id);
  if (state.busy || state.plan !== order.amount) return;
  if (checkStatus || state.pendingResponse || state.captured) return requestTest('status', order);
  if (!state.quote) return requestTest('checkout', order);

  // Open directly on the click, with the SDK loaded during the quote step.
  const quote = state.quote;
  let settled = false;
  function closeGateway(message) {
    if (settled) return;
    settled = true;
    gatewayOpen = false;
    state.phase = 'waiting';
    state.message = message;
    if (page === 'payment') drawPayment();
  }
  try {
    const gateway = new window.Razorpay({
      key: quote.key, order_id: quote.order_id, amount: quote.amount, currency: 'INR',
      name: 'FundedOne TEST', description: 'Simulated deposit only',
      theme: {color: '#066643'},
      handler(response) {
        if (settled) return;
        closeGateway('Checking test payment…');
        state.pendingResponse = response;
        requestTest('verify', order, response);
      },
      modal: {ondismiss: () => closeGateway('Checkout closed. Check the test payment before retrying.')}
    });
    gateway.on('payment.failed', () => {
      if (settled) return;
      state.phase = 'error';
      state.message = 'Test payment failed. Retry in Razorpay or close checkout.';
      if (page === 'payment' && paymentOrderId === order.id) drawTest(order);
    });
    gatewayOpen = true;
    state.message = 'Razorpay test checkout is open.';
    state.phase = 'loading';
    drawTest(order);
    gateway.open();
  } catch {
    closeGateway('Unable to open Razorpay. Check the test payment and try again.');
  }
}

byId('payTest').onclick = () => testAction(false);
byId('checkTest').onclick = () => testAction(true);

function summary(amount) {
  const chosen = byId('chosen');
  const ticket = byId('summary').querySelector('.season-ticket');
  ticket.querySelector('a').href = FundedOffer.linkFor(amount);
  ticket.classList.toggle('past-order', page === 'payment' &&
    ['received', 'rejected'].includes(byId('paymentState').dataset.state));
  if (chosen.dataset.amount !== String(amount)) {
    chosen.dataset.amount = amount;
    chosen.replaceChildren(FundedPlans.front(amount));
    byId('limits').replaceChildren(FundedPlans.metrics(amount));
  }
  byId('changePlan').hidden = page === 'payment';
}

function fill(form, values) {
  form.reset();
  for (const field of form.querySelectorAll('input, select')) {
    field.setCustomValidity('');
    if (field.name) field.value = values[field.name] || '';
  }
}

function setMenu(open) {
  byId('navigation').classList.toggle('open',open);
  byId('menu').setAttribute('aria-expanded',String(open));
  byId('menu').textContent = open ? 'Close ×' : 'Menu ☰';
}

function updateStep() {
  const flow = byId('flow');
  const step = ['plans', 'checkout', 'review', 'payment'].indexOf(page);
  flow.hidden = step < 0;
  document.body.dataset.view = page;
  if (flow.hidden) return;
  flow.style.setProperty('--step', step);
  Array.from(flow.children).forEach((item, index) => {
    item.classList.toggle('done', index < step);
    if (index === step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
}

function countFields() {
  const fields = [...personal.querySelectorAll('[required]')];
  const count = fields.filter(field => field.value.trim() && field.validity.valid).length;
  byId('fieldCount').textContent = count + ' / ' + fields.length + ' complete';
  byId('fieldProgress').style.setProperty('--fraction', count / fields.length);
}

personal.addEventListener('input', countFields);

function route() {
  setMenu(false);
  const hash = location.hash.slice(1);
  const moveCard = hash === 'checkout' && ['plans', 'overview'].includes(page) &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const origin = moveCard && byId('cards').querySelector('.fo-pass[data-slot="0"]').getBoundingClientRect();
  page = hash.startsWith('payment/') ? 'payment' : hash;
  paymentOrderId = '';
  if (page === 'payment' && hash.includes('/')) {
    try { paymentOrderId = decodeURIComponent(hash.slice('payment/'.length)); }
    catch { paymentOrderId = hash; }
  }
  if (page === 'checkout' || page === 'review') {
    const requested = Number(new URLSearchParams(location.search).get('plan'));
    if (amounts.includes(requested) && selected !== requested) {
      selected = requested;
      reviewReady = false;
    }
  }
  if (!Object.hasOwn(titles,page)) page = 'overview';
  if (mode !== 'new' && ['plans','checkout','review'].includes(page)) page = 'accounts';
  if (page === 'review' && !reviewReady) page = 'checkout';
  if (['checkout','review'].includes(page) && !selected) page = 'plans';
  const checkout = page === 'checkout' || page === 'review';
  const url = new URL(location.href);
  url.search = checkout ? '?plan=' + selected : '';
  url.hash = page === 'payment' ? hash : page;
  if(location.protocol==='file:') url.search=location.search;
  history.replaceState(null,'',url);
  byId('message').textContent = '';
  byId('title').textContent = titles[page];
  for (const section of document.querySelectorAll('main section')) section.hidden = true;
  for (const link of document.querySelectorAll('nav a[href^="#"], .dock a')) {
    if (link.hash === '#' + (checkout ? 'plans' : page)) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }

  updateStep();
  if (page === 'plans' || page === 'overview') focusPlan(selected);
  fill(personal,profile);
  countFields();
  fill(payout,{});
  if (checkout) {
    summary(selected);
    byId('summary').hidden = false;
  }
  if (page === 'profile' || page === 'checkout') {
    byId('details').hidden = false;
    byId('save').textContent = checkout ? 'Save & review →' : 'Save profile';

  } else {
    (byId(page) || byId('screen')).hidden = false;
  }
  if (page === 'overview' && mode === 'new') {
    byId('plans').hidden = false;
    drawWaves();
  }
  if (page === 'payment') drawPayment();
  if (page === 'bank') {
    fill(payout,{...bank,repeat:bank.number});
    byId('masked').textContent = [bank.number && 'Saved bank •••• ' + bank.number.slice(-4),bank.upi && 'UPI ID saved'].filter(Boolean).join(' · ') || 'No payout details saved.';
    payout.elements.repeat.type = bank.number ? 'password' : 'text';
  }
  if (page === 'review') {
    byId('info').replaceChildren();
    for (const field of personal.querySelectorAll('[required]')) {
      const pair = add(byId('info'),'div','');
      add(pair,'dt',field.parentElement.firstChild.textContent);
      add(pair,'dd',profile[field.name]);
    }
  } else reviewReady = false;
  if(page==='review') byId('accept').reset();
  renderScreen();
  window.scrollTo(0,0);
  byId('title').focus({preventScroll:true});
  if (origin && origin.bottom > 0 && origin.top < innerHeight && page === 'checkout') {
    const target = byId('chosen');
    const end = target.getBoundingClientRect();
    const dx = origin.left - end.left;
    const dy = origin.top - end.top;
    target.animate([
      {transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${origin.width / end.width}, ${origin.height / end.height})`},
      {transformOrigin: 'top left', transform: 'none'}
    ], {duration: 590, easing: 'cubic-bezier(.2,.8,.22,1)'});
  }
}

function notify(text) {
  byId('message').textContent = text;
  window.scrollTo(0,0);
}

function data(form) {
  return Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,value.trim()]));
}

byId('sample').onclick = () => {
  fill(personal,{fullName:'Alex Shah',email:'alex@example.com',phone:'+91 90000 00000',dob:'1995-06-12',
    address:'12 Sample Street',city:'Mumbai',state:'Maharashtra',zip:'400001',country:'India',experience:'1–3 years',profession:'Designer'});
};
const cutoff = new Date();
cutoff.setFullYear(cutoff.getFullYear()-18);
personal.elements.dob.max = [cutoff.getFullYear(),String(cutoff.getMonth()+1).padStart(2,'0'),String(cutoff.getDate()).padStart(2,'0')].join('-');
personal.elements.phone.oninput = event => event.target.setCustomValidity('');
personal.onsubmit = async event => {
  event.preventDefault();
  const values = data(personal);
  if (!/^\+?\d{7,15}$/.test(values.phone.replace(/[ ()-]/g,''))) {
    personal.elements.phone.setCustomValidity('Enter a phone number with 7 to 15 digits.');
    return personal.elements.phone.reportValidity();
  }
  const button = byId('save');
  if (button.disabled) return;
  const currentPage = page;
  const plan = selected;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  try {
    await save('users', values);
  } catch (error) {
    return notify('Profile save failed: ' + error.code);
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
  profile = values;
  updateOverview();
  if (page !== currentPage || selected !== plan) return;
  if (page === 'checkout') {
    reviewReady = true;
    location.hash = 'review';
  } else notify('Profile saved.');
};

payout.oninput = () => {
  for (const input of payout.querySelectorAll('input')) input.setCustomValidity('');
};
payout.onsubmit = async event => {
  event.preventDefault();
  const values = data(payout);
  const fields = ['holder','bankName','number','repeat','ifsc'];
  if (fields.some(key => values[key])) {
    for (const key of fields) {
      if (!values[key]) payout.elements[key].setCustomValidity('Complete all bank fields.');
    }
    if (values.number !== values.repeat) payout.elements.repeat.setCustomValidity('Account numbers must match.');
  } else if (!values.upi) payout.elements.upi.setCustomValidity('Add bank details or a UPI ID.');
  if (!payout.reportValidity()) return;
  delete values.repeat;
  try{await save('bankDetails',values);}catch(e){return notify('Bank details save failed: '+e.code);}
  bank = values;
  route();
  notify('Payout details saved.');
};
byId('clearBank').onclick = async () => {
  if (!confirm('Remove your saved bank and UPI details?')) return;
  try{await live.fs.deleteDoc(ref('bankDetails'));}catch(e){return notify('Unable to clear details.');}
  bank = {};
  route();
};
byId('accept').onsubmit = async event => {
  event.preventDefault();
  const button = byId('confirm');
  if (button.disabled || !reviewReady || !selected) return;
  const amount = selected;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.textContent = 'Submitting…';
  try {
    const order = await live.fs.addDoc(live.fs.collection(live.db, 'orders'), {
      uid, amount, status: 'pending', accepted: true, createdAt: live.fs.serverTimestamp()
    });
    if (page === 'review' && amount === selected) {
      reviewReady = false;
      selected = null;
      location.replace(paymentLink(order.id));
    }
  } catch (error) {
    notify('Request failed: ' + error.code);
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.textContent = 'Submit purchase request';
  }
};
byId('menu').onclick = () => setMenu(!byId('navigation').classList.contains('open'));
byId('navigation').onclick = () => setMenu(false);

function login() {
  location.replace('funded-login.html' + (selected ? '?plan=' + selected : ''));
}
async function start() {
  let session;
  if (visitor.configured) {
    session = await visitor.connect();
    await session.auth.authStateReady();
    if (!session.auth.currentUser) return login();
    if(!session.auth.currentUser.emailVerified)return login();
    live=session; uid=session.auth.currentUser.uid;
    const [p,b]=await Promise.all([live.fs.getDoc(ref('users')),live.fs.getDoc(ref('bankDetails'))]);
    profile=p.data()||{};bank=b.data()||{};
    const watch=(name,callback)=>live.fs.onSnapshot(live.fs.query(live.fs.collection(live.db,name),live.fs.where('uid','==',uid)),snap=>{
      callback(snap.docs.map(d=>({id:d.id,...d.data()})));liveLoaded.add(name);
      if(!byId('workspace').hidden){
        updateOverview();
        if (page === 'payment' && name === 'orders') drawPayment();
        else if(page==='accounts' && name==='tradingAccounts')renderScreen();
        else if(['alerts','withdraw','deposit','transactions','settlement','help'].includes(page))refreshLiveRecords();
      }
    },e=>notify('Unable to load '+name+': '+e.code));
    watch('orders',rows=>{orders.splice(0,orders.length,...rows)});
    watch('tradingAccounts',rows=>{liveAccounts=rows});
    watch('portalRequests',rows=>{liveRequests=rows});
    watch('settlements',rows=>{liveSettlements=rows});
    profile.email ||= session.auth.currentUser.email;
    session.sdk.onAuthStateChanged(session.auth,user => {
      if (user?.uid !== uid) location.replace('funded-login.html');
    });
  } else if (sessionStorage.getItem('fundedDemo') !== 'preview') return login();
  byId('logout').onclick = async () => {
    try {
      if (session) await session.sdk.signOut(session.auth);
      sessionStorage.removeItem('fundedDemo');
      location.replace('funded-login.html');
    } catch { notify('Sign out failed. Please try again.'); }
  };
  icons();
  setupPortal();
  byId('mode').hidden=true;byId('sample').hidden=true;
  plans();
  updateOverview();
  byId('loading').hidden = true;
  byId('workspace').hidden = false;
  window.addEventListener('hashchange',route);
  window.addEventListener('resize',drawWaves);
  window.addEventListener('pageshow',event => { if (event.persisted) location.reload(); });
  route();
  window.addEventListener('load', () => window.scrollTo(0,0), {once:true});
}
let mode = 'new';
let period = 30;
let month = 11;
let read = false;
const tickets = [];
const requests = new Map();
const screenContent = byId('screen');
const dates = [1,2,3,4,7,8,9,10,11,14,15,16,17,18,21,22];
const net = [95,-60,145,40,-85,180,45,-65,100,85,-40,150,-70,80,110,-55];
const symbols = ['XAUUSD','EURUSD','XAUUSD','GBPUSD','USDJPY'];
const trades = net.map((profit,index)=>({
  id: 71001+index, day:dates[index], profit, symbol:symbols[index%5],
  direction:index%3===1?'Sell':'Buy', minutes:12+index*3,
  session:['Asia','London','New York'][index%3]
}));
const total = rows=>rows.reduce((value,row)=>value+row.profit,0);
const sum = values=>values.reduce((a,b)=>a+b,0);
const pnl = value=>(value<0?'−':value>0?'+':'')+money(Math.abs(value));
const pct = value=>Math.round(value*100)+'%';
const statusColor = value=>value<0?'loss':'gain';
const link = (page,label)=>'<a href="#'+page+'">'+label+' →</a>';
const rulesFile = 'FundedOne-Trading-Rules-and-Terms.pdf';
// Demo-only records. The authenticated backend will supply the owner's record.
const demoLogins = new Map([
  ['FO-10284', {login:'10284', server:'FundedOne-Demo', password:'Example-Only-10284'}]
]);
let hideTimer;
function maskPassword(){
  clearTimeout(hideTimer);
  const field = byId('mtPassword');
  if(!field) return;
  field.textContent = '••••••••••';
  byId('revealMt').textContent = 'Show';
  byId('revealMt').setAttribute('aria-pressed','false');
}
function mtStatus(account){
  if(account.locked) return 'MT5 access suspended';
  return demoLogins.has(account.account) ? 'MT5 login details ready' : 'Awaiting MT5 details';
}
function mtPanel(account){
  const card = add(byId('accountBody'),'article','');
  card.className = 'mtPanel';
  const heading=add(card,'div','');
  heading.className='mtHeading';
  add(heading,'small','MetaTrader 5  /  Demo');
  add(heading,'h2','MT5 login details');
  add(heading,'span',account.account+'  ·  '+mtStatus(account));
  const record = demoLogins.get(account.account);
  if(account.locked || !record){
    add(card,'p',account.locked ? 'Account locked. Contact support to review your account.' :
      'Your login ID, password and server will appear here when the team assigns them.');
    if(!account.locked && !visitor.configured){
      const simulate = add(card,'button','Simulate assignment');
      simulate.className='action';
      simulate.onclick=()=>{
        demoLogins.set(account.account,{login:'20001',server:'FundedOne-Demo',password:'Example-Only-20001'});
        read=false;
        renderScreen();
        notify('Demo MT5 details assigned.');
      };
    }
    return;
  }
  const feedback = document.createElement('div');
  feedback.setAttribute('role','status');
  for(const [label,value] of [['Login ID',record.login],['Password',record.password],['Server',record.server]]){
    const row = add(card,'div','');
    row.className='mtRow';
    add(row,'span',label);
    const display = add(row,'code',label==='Password'?'••••••••••':value);
    if(label==='Password'){
      display.id='mtPassword';
      const reveal=add(row,'button','Show');
      reveal.id='revealMt';
      reveal.setAttribute('aria-pressed','false');
      reveal.onclick=()=>{
        if(reveal.getAttribute('aria-pressed')==='true') return maskPassword();
        display.textContent=value;
        reveal.textContent='Hide';
        reveal.setAttribute('aria-pressed','true');
        hideTimer=setTimeout(maskPassword,15000);
      };
    }
    const copy=add(row,'button','Copy');
    let resetCopy;
    copy.setAttribute('aria-label','Copy '+label);
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(value);
        feedback.textContent=label+' copied.';
        clearTimeout(resetCopy);
        copy.textContent='Done ✓';
        copy.classList.toggle('copied',true);
        resetCopy=setTimeout(()=>{
          copy.textContent='Copy';
          copy.classList.toggle('copied',false);
        },1600);
      }catch{
        feedback.textContent='Clipboard unavailable. Select and copy the displayed value manually.';
      }
    };
  }
  card.append(feedback);
  add(card,'p','Sample values only. The password hides after 15 seconds.');
}

function setupPortal(){
  document.addEventListener('visibilitychange',maskPassword);
  window.addEventListener('pagehide',maskPassword);
  byId('mode').value=mode;
  byId('mode').onchange=event=>{
    mode=event.target.value;
    read=false;
    if(mode==='new'){orders.length=0;demoLogins.delete('FO-NEW');}
    selected=null;
    reviewReady=false;
    if(location.hash==='#overview') route();
    else location.hash='overview';
  };
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      maskPassword();
      setMenu(false);
    }
  });
  function syncTheme(dark) {
    document.body.classList.toggle('night', dark);
    byId('theme').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  let dark = true;
  try { dark = localStorage.getItem('fo-theme') !== 'light'; } catch {}
  syncTheme(dark);
  byId('theme').onclick = () => {
    const night = !document.body.classList.contains('night');
    syncTheme(night);
    try { localStorage.setItem('fo-theme', night ? 'dark' : 'light'); } catch {}
  };

}
function snapshot(){
  const fresh = mode==='active' && orders.length>0;
  const capital = fresh?orders[0].amount:10000;
  const locked = mode==='locked';
  const rows = fresh||mode==='new'?[]:trades.map(row=>({...row}));
  if(locked) rows.at(-1).profit=-capital*.2-total(rows.slice(0,-1));
  const opening=capital+total(rows.filter(row=>row.day<22));
  const floating=locked||fresh?0:-32;
  const balance=capital+total(rows);
  const equity=balance+floating;
  const weekly=total(rows.filter(row=>row.day>=21));
  const account=fresh?'FO-NEW':locked?'FO-LOCK':'FO-10284';
  return {fresh,capital,locked,rows,opening,floating,balance,equity,weekly,account};
}
function metrics(items){
  return '<div class="stats">'+items.map(([label,value,hint=''])=>
    `<article><span>${label}</span><strong>${value}</strong><div class="sub">${hint}</div></article>`).join('')+'</div>';
}
function table(head,rows){
  return '<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function meter(label,used,max){
  const fraction=Math.min(1,Math.max(0,used/max));
  return `<div class="meter"><div class="row"><b>${label}</b><b>${pct(fraction)}</b></div>
    <div class="bar"><div style="width:${pct(fraction)};background:${fraction>=.9?'#ed625b':fraction>=.7?'#efa736':'#0eb77a'}"></div></div>
    <div class="row sub"><span>${money(Math.max(0,used))} used</span><span>${money(max)} limit</span></div></div>`;
}
function health(a){
  return `<article><div class="row"><h2>Account health</h2><b class="${a.locked?'loss':'gain'}">${a.locked?'Locked':'Healthy'}</b></div>
    ${meter('Daily risk',a.opening-a.equity,Math.round(a.opening*5)/100)}
    ${meter('Overall drawdown',a.capital-a.equity,a.capital*.2)}
    <p>Equity floor today <b>${money(Math.round(a.opening*95)/100)}</b><br>Daily buffer <b>${money(Math.max(0,Math.round(a.equity*100-a.opening*95)/100))}</b><br>Account lock level <b>${money(a.capital*.8)}</b></p>
    ${link('rules','View risk limits')}</article>`;
}
function chart(a){
  if(!a.rows.length)return '<article><h2>Balance history</h2><p>Your first closed trade will start this chart.</p></article>';
  const all=[{day:0,value:a.capital}];
  for(const row of a.rows) all.push({day:row.day,value:all.at(-1).value+row.profit});
  const series=period===7?all.filter(point=>point.day>=15):all;
  const values=series.map(p=>p.value);
  const low=Math.floor(Math.min(...values)/100)*100;
  const high=Math.ceil(Math.max(...values)/100)*100;
  const points=series.map((p,i)=>[60+i*510/(series.length-1),190-(p.value-low)*165/(high-low)]);
  const path='M'+points.join(' L');
  return `<article class="plot"><div class="row"><h2>Balance history</h2><div class="switches">
    ${[7,30].map(days=>`<button data-period="${days}" aria-pressed="${period===days}">${days===7?'1W':'All'}</button>`).join('')}</div></div>
    <output class="reading">22 Dec · ${money(a.balance)}</output>
    <svg class="graph" viewBox="0 0 590 225" tabindex="0" role="img" aria-label="Closing balance in US dollars by trading day. Use arrow keys to inspect values.">
    <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#15cf8a" stop-opacity=".32"/><stop offset="1" stop-color="#15cf8a" stop-opacity="0"/></linearGradient></defs>
    ${[0,1,2,3,4].map(i=>`<path stroke="var(--line)" stroke-dasharray="4 5" d="M60 ${25+i*41.25}H570"/><text x="0" y="${29+i*41.25}">${money(Math.round(high-i*(high-low)/4))}</text>`).join('')}
    <path fill="url(#area)" d="${path} L570 190H60Z"/><path stroke="#0bb67a" stroke-width="3" class="trace" d="${path}"/>
    <path class="cross" d="M570 25V190"/>
    ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#10bd80"><title>${series[i].day?series[i].day+' Dec':'Opening'} · ${money(series[i].value)}</title></circle>
    ${i%Math.ceil(points.length/6)===0||i===points.length-1?`<text x="${x}" y="217" text-anchor="middle">${series[i].day?series[i].day+' Dec':'Start'}</text>`:''}`).join('')}</svg>
    <div class="row sub">Closed trades · USD ${link('analytics','Analytics')}</div></article>`;
}
function bindHistory(a){
  const plot=document.querySelector('.plot');
  if(!plot || !a.rows.length)return;
  const graph=plot.querySelector('.graph');
  const dots=[...graph.querySelectorAll('circle')];
  if(!dots.length)return;
  const cross=plot.querySelector('.cross');
  const reading=plot.querySelector('.reading');
  let index=-1;
  function inspect(next){
    next=Math.max(0,Math.min(next,dots.length-1));
    if(index===next)return;
    if(index>=0)dots[index].classList.remove('selected');
    index=next;
    const dot=dots[index];
    dot.classList.add('selected');
    cross.setAttribute('transform','translate('+(dot.cx.baseVal.value-570)+' 0)');
    reading.textContent=dot.textContent;
  }
  function track(event){
    const transform=graph.getScreenCTM();
    if(!transform)return;
    const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse());
    inspect(Math.round((local.x-60)*(dots.length-1)/510));
  }
  graph.onpointerdown=track;
  graph.onpointermove=track;
  graph.onkeydown=event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    inspect(index+(event.key==='ArrowLeft'?-1:1));
  };
  inspect(dots.length-1);
  plot.querySelectorAll('[data-period]').forEach(button=>button.onclick=()=>{
    if(period===Number(button.dataset.period))return;
    period=Number(button.dataset.period);
    plot.outerHTML=chart(a);
    bindHistory(a);
    document.querySelector('.plot [aria-pressed="true"]').focus({preventScroll:true});
  });
}
function breakdown(a){
  if(!a.rows.length)return '';
  const buys=a.rows.filter(t=>t.direction==='Buy');
  const sell=a.rows.filter(t=>t.direction==='Sell');
  return `<div class="bias"><small>Trade direction</small>
    <div><b>${pct(buys.length/a.rows.length)} Long</b>　 /　 ${pct(sell.length/a.rows.length)} Short</div>
    <span>${pnl(total(buys))}　 /　 ${pnl(total(sell))}</span></div>`;
}
function directionBar(a){
  const long=a.rows.filter(row=>row.direction==='Buy').length;
  const fraction=long/a.rows.length;
  return `<article class="direction">
    <div class="row"><h2>Trade direction</h2>${link('analytics','Breakdown')}</div>
    <div class="split"><div style="width:${pct(fraction)}"></div></div>
    <div class="row sub"><b>Long · ${pct(fraction)}</b><b>Short · ${pct(1-fraction)}</b></div>
  </article>`;
}
function overview(a){
  return `<div class="intro"><div><small>${a.account}　 /　 MT5　 /　 USD</small><h2 id="welcome"></h2></div>
    <a class="action" href="#accounts">MT5 details ↗</a></div>
    ${!a.locked&&!demoLogins.has(a.account)?'<article>Awaiting MT5 details · <a href="#accounts">Check status →</a></article>':''}
    ${a.locked?'<article class="loss">Account locked · Overall loss limit reached on 22 Dec. '+link('accounts','Review options')+'</article>':''}
    ${metrics([['Balance',money(a.balance),money(a.capital)+' allocation'],['Equity',money(a.equity),pnl(a.floating)+' floating'],['Weekly P&L',pnl(a.weekly),'21 – 22 Dec · realised'],['Next settlement','26 Dec','Saturday · 2026']])}
    <div class="pair">${chart(a)}${health(a)}</div>
    ${a.rows.length?directionBar(a):''}
    <article><div class="row"><h2>Recent trades</h2>${link('history','All trades')}</div>${tradeTable(a.rows.slice(-4))}</article>`;
}
function tradeTable(rows){
  if(!rows.length)return '<p>No matching trades.</p>';
  return table(['Trade','Dec 2026','Instrument','Side','Session','Duration','Net P&L'],rows.slice().reverse().map(t=>
    ['#'+t.id,t.day+' Dec',t.symbol,t.direction,t.session,t.minutes+' min','<b class="'+statusColor(t.profit)+'">'+pnl(t.profit)+'</b>']));
}
function analytics(a){
  const wins=a.rows.filter(row=>row.profit>0);
  const losses=a.rows.filter(row=>row.profit<0);
  const avg=rows=>Math.round(total(rows)/rows.length);
  const ratio=avg(wins)/-avg(losses);
  const rate=wins.length/a.rows.length;
  const values=a.rows.map(t=>t.profit);
  const groups=(key)=>[...new Set(a.rows.map(t=>t[key]))].map(name=>{
    const rows=a.rows.filter(t=>t[key]===name);
    return [name,rows.length,pct(rows.filter(t=>t.profit>0).length/rows.length),pnl(total(rows))];
  });
  const score=[rate,Math.min(1,ratio/2),Math.max(0,Math.min(1,(a.equity-a.capital*.8)/(a.capital*.2))),a.locked?0:1,1];
  const labels=['Wins','Payoff','Buffer','Limits','Holding'];
  const polygon=(weights,r)=>weights.map((v,i)=>[150+Math.sin(i*2*Math.PI/5)*r*v,122-Math.cos(i*2*Math.PI/5)*r*v]);
  const unit=score.map(()=>1);
  return metrics([['Win rate',pct(rate),wins.length+' wins · '+losses.length+' losses'],['Average win',money(avg(wins))],['Average loss',pnl(avg(losses))],['Average hold',Math.round(sum(a.rows.map(t=>t.minutes))/a.rows.length)+' min']])+
  `<div class="pair">${chart(a)}<article><div class="row"><h2>Trader score</h2><b>${Math.round(sum(score)*20)} / 100</b></div>
  <svg class="graph" viewBox="0 0 300 235">${[20,40,60,80].map(r=>`<polygon stroke="var(--line)" points="${polygon(unit,r).join(' ')}"/>`).join('')}
  <polygon points="${polygon(score,80).join(' ')}" stroke="#0cbc80" fill="#0cbc8044"/>
  ${polygon(unit,112).map(([x,y],i)=>`<text x="${x}" y="${y+5}" text-anchor="middle">${labels[i]}</text>`).join('')}</svg>
  <details><summary>How it works</summary>Five equal parts. Win rate, average win divided by twice average loss (capped at 1), remaining overall risk fraction (capped at 1), no limit breach and holding compliance. An illustrative score only.</details></article></div>`+
  breakdown(a)+metrics([['Best day',pnl(Math.max(...values))],['Worst day',pnl(Math.min(...values))],
  ...[1,-1].map(sign=>{
    let run=0,best=0;
    for(const value of values){run=value*sign>0?run+1:0;best=Math.max(run,best)}
    return [sign===1?'Win streak':'Loss streak',best,'Longest run'];
  })])+
  ['session','symbol'].map(key=>'<article><h2>'+(key==='session'?'Sessions':'Instruments')+'</h2>'+table(['Group','Trades','Wins','Net P&L'],groups(key))+'</article>').join('')+
  '<article><h2>Weekly performance</h2>'+table(['Week of','Realised P&L'],[1,7,14,21].map(start=>[start+' Dec',pnl(total(a.rows.filter(t=>t.day>=start&&t.day<start+(start===1?6:7))))]))+'</article>';
}
function calendar(a){
  const date=new Date(2026,month,1);
  const label=date.toLocaleString('en-US',{month:'long',year:'numeric'});
  let cells='<span></span>'.repeat((date.getDay()+6)%7);
  for(let day=1;day<=new Date(2026,month+1,0).getDate();day++){
    const trade=month===11&&a.rows.find(t=>t.day===day);
    cells+=trade?`<button data-day="${day}" class="${statusColor(trade.profit)}">${day}<br>${pnl(trade.profit)}</button>`:'<span>'+day+'</span>';
  }
  return `<article><div class="row"><button id="prev" aria-label="Previous month">←</button><h2>${label}</h2><button id="next" aria-label="Next month">→</button></div>
    <div class="days">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(day=>'<b>'+day+'</b>').join('')}${cells}</div>
    <div id="dayDetail">Select a trading day to see its trades. Sample history covers December 2026.</div></article>`;
}
function accounts(a){
  if(mode==='new')return '<article><h2>No active account</h2><p>Choose your allocation to start.</p>'+link('plans','Buy Account')+'</article>';
  return `<article><div class="row"><h2>${a.account} · MT5</h2><b>${a.locked?'Locked':'Active'}</b></div>
  <p>Sample account · One account per trader · No fixed expiry</p>
  ${table(['Milestone','Details'],[['Allocation',money(a.capital)],['Deposit',money(a.capital/10)],['Purchased & activated',a.fresh?'22 Dec 2026':'01 Dec 2026'],['First trade',a.fresh?'Awaiting trade':'01 Dec 2026'],['Account status',a.locked?'Locked on 22 Dec · Overall drawdown reached':'Active'],['KYC','Simulated approval'],['Profit share','100% of eligible net profit']])}
  <p>${a.locked?'Trading is suspended. Review the breach before requesting a reset.':'Only one trading account is allowed. Review eligibility before requesting any change.'}</p>
  <div class="buttons">${link('rules','Rule monitor')}<a href="funded-policies.html#changes" target="_blank">Reset, upgrade & downgrade rules ↗</a></div></article>
  <article><h2>Account changes</h2><p>Requests require team review. The preview creates a local ticket.</p><div class="buttons">
  ${(a.locked?['Reset','Downgrade']:['Upgrade','Reset',...(a.balance<a.capital?['Downgrade']:[])]).map(action=>`<button data-change="${action}">Request ${action.toLowerCase()} →</button>`).join('')}</div></article>`+health(a);
}
function portalField(form,label,name,type='text') {
  const wrapper=add(form,'label',label);
  const input=add(wrapper,type==='select'?'select':type==='textarea'?'textarea':'input','');
  input.name=name;input.required=true;
  if(input.tagName==='INPUT')input.type=type;
  return input;
}
function populateOptions(select,rows,label) {
  if(!select)return;
  const previous=select.value;
  select.replaceChildren();
  const placeholder=add(select,'option','Select an option');placeholder.value='';
  rows.forEach(row=>{const option=add(select,'option',label(row));option.value=row.id;});
  if(rows.some(row=>row.id===previous))select.value=previous;
}
function liveDate(value){return value?.toDate?value.toDate().toLocaleString():'Pending';}
function liveRequestForm(type) {
  const form=add(screenContent,'form','');form.id='live-request';form.dataset.type=type;
  add(form,'h2',type==='withdrawal'?'Request a withdrawal':type==='refund'?'Request a refund':'Open a support ticket');
  if(type==='withdrawal'){
    add(form,'p','Enter an amount in USD. The team will review verified trading results and saved payout details before approval.');
    portalField(form,'Trading account','accountId','select');
    const amount=portalField(form,'Requested amount (USD)','amount','number');amount.min='0.01';amount.step='0.01';amount.max='1000000000';
    const link=add(form,'a','Edit bank and UPI details');link.href='#bank';
  }else if(type==='refund'){
    add(form,'p','Select the order and provide the reason for your refund request. Eligibility and the amount will be reviewed under the programme rules.');
    portalField(form,'Purchase order','orderId','select');
  }
  if(type!=='withdrawal'){
    const input=portalField(form,type==='support'?'Your message':'Refund reason','message','textarea');input.maxLength=2000;input.rows=4;
  }
  const submit=add(form,'button',type==='support'?'Submit ticket':'Submit request');submit.className='action';submit.type='submit';
  const feedback=add(form,'p','');feedback.setAttribute('role','status');
  form.onsubmit=async event=>{
    event.preventDefault(); if(submit.disabled)return;
    const fields=data(form);
    if(type==='withdrawal')fields.amount=Number(fields.amount);
    else if(!fields.message){feedback.textContent='Enter a message.';return;}
    submit.disabled=true;feedback.textContent='Submitting…';
    try{
      await live.fs.addDoc(live.fs.collection(live.db,'portalRequests'),{uid,type,...fields,status:'pending',createdAt:live.fs.serverTimestamp()});
      form.reset();feedback.textContent='Submitted. You can track the status below.';
    }catch(error){feedback.textContent='Unable to submit: '+error.code;}finally{submit.disabled=false;}
  };
}
function requestRows(root,types){
  if(!liveLoaded.has('portalRequests')){add(root,'p','Loading requests…');return;}
  const rows=liveRequests.filter(r=>types.includes(r.type)).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
  if(!rows.length){add(root,'p','No requests yet.');return;}
  for(const row of rows){
    const item=add(root,'div','');item.className='live-record';
    add(item,'strong',row.type==='withdrawal'?'Withdrawal · '+money(row.amount):row.type==='refund'?'Refund request':'Support ticket');
    add(item,'span',String(row.status||'pending')+' · '+liveDate(row.createdAt));
    if(row.message)add(item,'p',row.message);
    if(row.reply)add(item,'p','Support reply: '+row.reply);
    if(row.status==='approved'&&row.type!=='support')add(item,'p','Approved. Awaiting payment confirmation.');
    if(row.status==='completed')add(item,'p','Payment recorded as completed.');
  }
}
function refreshLiveRecords(){
  const root=byId('live-records');if(!root)return;
  const form=byId('live-request');
  if(form?.dataset.type==='withdrawal')populateOptions(form.elements.accountId,liveAccounts.filter(a=>a.status==='active'),a=>'MT5 · '+(a.login||a.id));
  if(form?.dataset.type==='refund')populateOptions(form.elements.orderId,orders,o=>money(o.amount)+' · '+o.id);
  root.replaceChildren();
  if(page==='withdraw')requestRows(root,['withdrawal']);
  if(page==='help')requestRows(root,['support']);
  if(page==='deposit'||page==='transactions'||page==='alerts'){
    add(root,'h3',page==='alerts'?'Account updates':'Purchase & deposit records');
    if(!liveLoaded.has('orders'))add(root,'p','Loading purchase requests…');
    else if(!orders.length)add(root,'p','No purchase requests yet.');
    for(const row of orders){
      const item=add(root,'div','');item.className='live-record';
      add(item,'strong',money(row.amount)+' account');add(item,'span',(row.status||'pending')+' · Deposit '+(row.depositStatus==='received'?'received':'unconfirmed'));
      if(row.status==='approved')add(item,'p','Your purchase request has been approved.');
      add(item, 'a', 'View payment →').href = paymentLink(row.id);
    }
    if(page==='alerts'&&liveAccounts.some(a=>a.status==='active'&&a.login)){const link=add(root,'a','Your MT5 credentials are available →');link.href='#accounts';}
    add(root,'h3',page==='deposit'?'Refund requests':'Financial requests');requestRows(root,page==='deposit'?['refund']:['withdrawal','refund']);
    if(page==='alerts'){add(root,'h3','Support updates');requestRows(root,['support']);}
  }
  if(page==='settlement'){
    if(!liveLoaded.has('settlements'))add(root,'p','Loading settlement records…');
    else if(!liveSettlements.length)add(root,'p','No verified weekly settlements have been published.');
    for(const row of [...liveSettlements].sort((a,b)=>String(b.period).localeCompare(String(a.period)))){
      const item=add(root,'div','');item.className='live-record';add(item,'strong','Week ending '+row.period);add(item,'span','Verified net P&L · '+pnl(row.net));if(row.note)add(item,'p',row.note);
    }
  }
}
function renderLiveScreen(){
  if(page==='settings'){const card=add(screenContent,'article','');add(card,'h2','Account settings');const link=add(card,'a','Edit profile');link.href='#profile';return;}
  if(page==='withdraw')liveRequestForm('withdrawal');
  if(page==='deposit')liveRequestForm('refund');
  if(page==='help'){
    liveRequestForm('support');const contact=add(screenContent,'article','');const link=add(contact,'a','Contact support on WhatsApp');link.href='https://wa.me/919833344392';link.target='_blank';link.rel='noopener';
  }
  const card=add(screenContent,'article','');add(card,'h2',titles[page]);
  if(['withdraw','deposit','transactions','alerts','settlement','help'].includes(page)){
    const root=add(card,'div','');root.id='live-records';refreshLiveRecords();return;
  }
  add(card,'p','No verified trading data available. Check your broker platform for current figures.');
}
function renderScreen(){
  if(live){
    screenContent.replaceChildren();byId('accountBody').replaceChildren();
    if (page === 'payment') return;
    if(page==='accounts'){
      for(const account of liveAccounts){
        const card=add(byId('accountBody'),'article','');add(card,'h2','MT5 account · '+account.id);add(card,'p','Status: '+(account.status||'pending'));
        if(account.status==='active'&&account.login&&account.server&&account.password){
          for(const key of ['login','server','password']){const row=add(card,'div','');row.className='mtRow';add(row,'span',key);const value=add(row,'code',key==='password'?'••••••••':String(account[key]));const btn=add(row,'button',key==='password'?'Show':'Copy');btn.onclick=()=>{if(key==='password'){value.textContent=String(account[key]);setTimeout(()=>value.textContent='••••••••',15000);}else navigator.clipboard.writeText(String(account[key])).catch(()=>notify('Copy failed'));};}
        }else add(card,'p','Awaiting account activation or credentials.');
      }
      if(!liveAccounts.length)add(byId('accountBody'),'p','No assigned trading accounts yet.');updateOverview();return;
    }
    if(['overview','plans','profile','bank','checkout','review'].includes(page))return;
    screenContent.hidden=false;
    renderLiveScreen();
    return;
  }

  const a=snapshot();
  const isNew=mode==='new';
  const request=requests.get(a.account);
  const available=Math.max(0,a.balance-a.capital);
  const eligible=!isNew&&a.fresh;
  const items=[['Account',a.account],['Period','21 – 22 Dec 2026'],['Opening balance',money(a.balance-a.weekly)],['Realised P&L',pnl(a.weekly)],['Floating P&L',pnl(a.floating)],['Closing balance',money(a.balance)],['Profit above allocation',money(available)],['Review','Saturday, 26 Dec 2026']];
  const events=isNew?[]:[['Deposit',money(a.capital/10),'Demo · Recorded'],...(request?[['Withdrawal',money(request),'Demo · Under review']]:[])];
  const notices=isNew?['Complete your profile to get started.']:[
    mtStatus(a),
    a.locked?'Trading locked · Overall drawdown threshold reached.':'Trading account activated · '+a.account,
    'Saturday settlement review · 26 Dec 2026',...(request?['Withdrawal under review · '+money(request)]:[])];
  const screens={
    overview:()=>overview(a),
    analytics:()=>analytics(a),
    calendar:()=>calendar(a),
    history:()=>`<article><div class="row"><h2>Closed trades</h2><button id="csv">Export CSV ↓</button></div>
      <div class="fields"><label>Instrument<select id="instrument"><option value="">All instruments</option>${[...new Set(symbols)].map(s=>'<option>'+s+'</option>').join('')}</select></label>
      <label>Result<select id="result"><option value="">All results</option><option>Profit</option><option>Loss</option></select></label></div><div id="trades"></div></article>`,
    rules:()=>health(a)+`<article><h2>Rule checks</h2>
      ${table(['Rule','Limit','Sample status'],[['Daily risk','5% of opening balance',a.locked?'Breached':'Within limit'],['Overall loss','20% of allocation',a.locked?'Locked':'Within limit'],['Initial hold','5 min',a.fresh?'No trades':'Passed'],['Re-entry hold','15 min','No re-entries'],['Market entries','Market only',a.fresh?'No trades':'Passed'],['Intraday','Close 15 min before market close',a.fresh?'No trades':'Passed']])}
      <p>${a.locked?'Trade #71016 · 22 Dec 2026 · 15:30 IST. Equity fell to $8,000. Overall lock takes priority. ':''}Risk includes floating P&L and charges. Actual losses can exceed the lock level. No orders are executed here.</p>
      <a href="funded-policies.html#rules" target="_blank">All rules ↗</a></article>`,
    settlement:()=>`<article id="statement"><small>FundedOne · Sample statement</small><h2>Weekly settlement</h2>${table(['Item','USD / details'],items)}
      <p>Snapshot on Tuesday, 22 December · 4 days until Saturday. Prior settlement outstanding $0. Final amounts depend on review.</p>
      <div class="buttons"><button onclick="window.print()">Print / Save PDF</button>${link('withdraw','Withdrawals')}</div></article>`,
    withdraw:()=>`<article><h2>Profit available for review</h2><strong>${money(available)}</strong><p>Requests open on Saturdays. This demo can simulate Saturday with this balance. Payment requires compliance approval and verified bank details.</p>
      ${request?`<h2>Sample request · ${money(request)}</h2><ol><li>Submitted</li><li class="gain">Compliance review in progress</li><li>Approval pending</li><li>Payment pending</li><li>Receipt pending</li></ol>`:available?
      `<form id="cash"><label>Withdrawal in USD<input type="number" step=".01" min=".01" max="${available}" required></label>
      <button class="action">Simulate Saturday request</button></form>`:'<p>No eligible profit above allocation.</p>'}
      ${link('bank','Payout details')}</article>`,
    deposit:()=>`<article><h2>Security deposit · 10%</h2><strong>${money(a.capital/10)}</strong>
      <p>${eligible?'No trades recorded. A request within seven calendar days qualifies for a full deposit refund. After seven days the refund is '+money(a.capital*.05)+' (5% of capital).':'Non-refundable because trading has started.'}</p>
      <p>Eligible requests must be sent from the registered email address.</p><div class="buttons">${eligible?'<a href="mailto:director@twsenterprises.in?subject=FundedOne%20refund%20enquiry">Email support ↗</a>':''}<a href="funded-policies.html#refunds" target="_blank">Refund terms ↗</a></div></article>`,
    transactions:()=>'<article><h2>Transaction history</h2>'+table(['Type','Amount','Status'],events)+'<p>Preview ledger · No funds transferred.</p><button onclick="window.print()">Print / Save PDF</button></article>',
    docs:()=>`<article><h2>Programme documents</h2><p>Draft for review</p>
      <a class="action" href="${rulesFile}" download>Download rules & terms ↓</a>
      ${Object.entries({terms:'Account terms',rules:'Trading rules',payouts:'Profit retention & payouts',refunds:'Refund policy',privacy:'Privacy policy',risk:'Risk disclosure'}).map(([id,label])=>`<a class="line" href="funded-policies.html#${id}" target="_blank">${label} ↗</a>`).join('')}
      <p>Signed trader and profit-sharing agreements are pending issuance.</p>
      <div class="buttons">${link('transactions','Transactions')}${link('settlement','Statements')}${link('cert','Certificates')}</div></article>`,
    cert:()=>'<article><h2>Payout certificates</h2><p>No completed payouts. Certificates become available after a verified payout.</p>'+link('withdraw','Check withdrawals')+'</article>',
    kyc:()=>`<article><h2>${isNew?'Verification pending':'Demo verification complete'}</h2>
      <p>Check your full name and birth date, government ID and PAN, contact details and matching bank account. Document uploads are disabled in preview.</p>
      <div class="buttons">${link('profile','Edit profile')}${link('bank','Bank details')}</div></article>`,
    settings:()=>'<article><h2>Preferences</h2><button class="line" onclick="byId(\'theme\').click()">Switch light / dark mode</button><a class="line" href="#profile">Edit profile →</a><a class="line" href="#kyc">Verification →</a><button class="line" onclick="byId(\'logout\').click()">Sign out</button></article>',
    help:()=>`<article><h2>Help centre</h2>
      <details><summary>When can I withdraw?</summary>Submit a request on Saturday. Approved withdrawals are scheduled within 24–48 hours of the request.</details>
      <details><summary>Why is trading disabled?</summary>A daily breach pauses trading for the day. An overall breach locks the account. Review your rule monitor.</details>
      <details><summary>Can I get a refund?</summary>Only unused accounts qualify. See the refund terms in Documents.</details>
      <p><a href="https://wa.me/919833344392" target="_blank" rel="noopener">Contact relationship manager on WhatsApp ↗</a></p></article>
      <form id="ticket"><h2>Raise a ticket</h2><label>Topic<select>${['Account','Payment','Trading rules','Reset','Upgrade','Downgrade','Other'].map(v=>'<option>'+v+'</option>').join('')}</select></label>
      <label>Message<textarea required maxlength="900" placeholder="Use sample details only"></textarea></label>
      <button class="action">Create demo ticket</button><p id="ticketStatus">Local preview · No message sent</p></form><article><h2>Ticket history</h2><div id="tickets"></div></article>`,
    alerts:()=>'<article><h2>Account updates</h2>'+notices.map(msg=>'<p class="line">'+msg+'</p>').join('')+'<button id="read">'+(read?'All caught up':'Mark all read')+'</button></article>'
  };
  document.querySelector('[href="#alerts"]').classList.toggle('unread',!read);
  document.querySelector('nav [href="#plans"]').hidden=!isNew;
  maskPassword();
  byId('accountBody').replaceChildren();
  screenContent.replaceChildren();
  if(page==='accounts'){
    updateOverview();
    if(!isNew) mtPanel(a);
    byId('accountBody').insertAdjacentHTML('beforeend',accounts(a));
    document.querySelectorAll('[data-change]').forEach(button=>button.onclick=()=>{
      location.hash='help';
      window.addEventListener('hashchange',()=>{if(byId('ticket'))byId('ticket').querySelector('select').value=button.dataset.change},{once:true});
    });
    return;
  }
  if(!Object.hasOwn(screens,page)||(isNew&&page==='overview'))return;
  byId('overview').hidden=true;
  screenContent.hidden=false;
  if(isNew&&!['help','settings','docs','kyc','alerts','cert'].includes(page)){
    screenContent.innerHTML='<article><h2>No trading account yet</h2><p>Activate a sample plan or choose Demo · Active above to explore trading data.</p>'+link('plans','Buy Account')+'</article>';
    return;
  }
  if(page==='analytics'&&!a.rows.length){
    screenContent.innerHTML='<article>Analytics will appear after your first closed trade.</article>';
    return;
  }
  screenContent.innerHTML=screens[page]();
  if(page==='overview'){
    const profileCard=document.createElement('article');
    profileCard.className='row profileCard';
    const identity=add(profileCard,'div','');
    add(identity,'small','Trader profile');
    add(identity,'h2',profile.fullName||'Demo Trader');
    add(identity,'p',(profile.country||'India')+' · '+a.account+' · KYC simulated');
    const edit=add(profileCard,'a','Edit profile →');
    edit.href='#profile';
    screenContent.append(profileCard);
  }
  if(byId('welcome'))byId('welcome').textContent='Welcome back, '+(profile.fullName?.split(' ')[0]||'Trader')+'.';
  if(page==='overview'||page==='analytics')bindHistory(a);
  if(page==='calendar'){
    byId('prev').onclick=()=>{month--;renderScreen()};
    byId('next').onclick=()=>{month++;renderScreen()};
    document.querySelectorAll('[data-day]').forEach(button=>button.onclick=()=>{
      byId('dayDetail').innerHTML=tradeTable(a.rows.filter(row=>row.day===Number(button.dataset.day)));
    });
  }
  if(page==='history'){
    let filtered;
    function filter(){
      const symbol=byId('instrument').value;
      const result=byId('result').value;
      filtered=a.rows.filter(t=>(!symbol||t.symbol===symbol)&&(!result||(result==='Profit')===(t.profit>0)));
      byId('trades').innerHTML=tradeTable(filtered);
    }
    byId('instrument').onchange=byId('result').onchange=filter;
    filter();
    byId('csv').onclick=()=>{
      const csv=['Demo ID,Day (Dec 2026),Profit USD,Symbol,Side,Minutes,Session',...filtered.map(t=>Object.values(t).join(','))].join('\r\n');
      const file=document.createElement('a');
      file.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
      file.download='FundedOne-demo-trades.csv';
      file.click();
      setTimeout(()=>URL.revokeObjectURL(file.href),1000);
    };
  }
  if(byId('cash'))byId('cash').onsubmit=event=>{
    event.preventDefault();
    requests.set(a.account,Number(event.target.querySelector('input').value));
    read=false;
    renderScreen();
  };
  if(byId('read'))byId('read').onclick=()=>{read=true;renderScreen()};
  if(byId('ticket')){
    const form=byId('ticket');
    function showTickets(){
      const list=byId('tickets');
      list.replaceChildren();
      if(!tickets.length)add(list,'p','No tickets created.');
      for(const ticket of tickets){
        const row=add(list,'details','');
        add(row,'summary',ticket.title);
        add(row,'p',ticket.message);
      }
    }
    showTickets();
    form.onsubmit=event=>{
      event.preventDefault();
      const message=form.querySelector('textarea').value.trim();
      if(!message)return;
      const title='#'+(tickets.length+1)+' · '+form.querySelector('select').value+' · Local draft';
      tickets.unshift({title,message});
      form.reset();
      showTickets();
      byId('ticketStatus').textContent='Demo ticket created locally. No message sent.';
    };
  }
}
start().catch(error => {
  byId('loading').textContent = 'Unable to open dashboard. Reload or contact support. '+(error.code||'');
});
