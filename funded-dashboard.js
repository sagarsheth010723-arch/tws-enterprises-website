'use strict';
const byId = id => document.getElementById(id);
const personal = byId('personal');
const payout = byId('payout');
const {money, amounts} = visitor;
const titles = {
  overview:'Overview', plans:'Buy Account', accounts:'My Accounts',
  profile:'My Profile', bank:'Bank & UPI', checkout:'Account details', review:'Review order'
};
let selected = visitor.plan;
let profile = {};
let bank = {};
let photo = '';
let draftPhoto = '';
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
    grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    plus:'M12 6v12M6 12h12M12 2a10 10 0 1 0 .01 0',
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

function plans() {
  for (const amount of amounts) {
    const card = add(byId('cards'),'article','');
    add(card,'small','Funded · USD');
    add(card,'strong',money(amount));
    add(card,'p',money(amount/10) + ' deposit');
    const buy = add(card,'button','Buy Account ↗');
    buy.className = 'action';
    buy.onclick = () => {
      selected = amount;
      reviewReady = false;
      location.hash = 'checkout';
    };
  }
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
  showAvatar(document.querySelector('header .avatar'),photo);
  const required = [...personal.querySelectorAll('[required]')];
  const progress = Math.round(required.filter(field=>profile[field.name]).length / required.length * 100);
  byId('progress').textContent = progress + '%';
  document.querySelector('progress').value = progress;
  byId('orderCount').textContent = orders.length;
  byId('orders').replaceChildren();
  if (!orders.length) add(byId('orders'),'p','Your demo orders will appear here.');
  orders.forEach(order => {
    const row = add(byId('orders'),'article','');
    add(row,'small','Demo · No payment taken');
    add(row,'strong',money(order.amount) + ' account');
    add(row,'span',money(order.amount/10) + ' deposit · ' + order.time);
  });
}

function summary() {
  byId('chosen').textContent = money(selected) + ' account';
  byId('limits').replaceChildren();
  for (const [label,value] of [['Deposit · 10%',money(selected/10)],['Opening daily risk · 5%',money(selected/20)],['Overall limit · 20%',money(selected/5)],['Platform','MT5']]) {
    const item = add(byId('limits'),'div','');
    add(item,'span',label);
    add(item,'strong',value);
  }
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

function route() {
  setMenu(false);
  page = location.hash.slice(1);
  if (!Object.hasOwn(titles,page)) page = 'overview';
  if (page === 'review' && !reviewReady) page = 'checkout';
  if (['checkout','review'].includes(page) && !selected) page = 'plans';
  const checkout = page === 'checkout' || page === 'review';
  const url = new URL(location.href);
  url.search = checkout ? '?plan=' + selected : '';
  url.hash = page;
  history.replaceState(null,'',url);
  byId('message').textContent = '';
  byId('title').textContent = titles[page];
  for (const section of document.querySelectorAll('main section')) section.hidden = true;
  for (const link of document.querySelectorAll('nav a[href^="#"]')) {
    if (link.hash === '#' + (checkout ? 'plans' : page)) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (draftPhoto && draftPhoto !== photo) URL.revokeObjectURL(draftPhoto);
  draftPhoto = photo;
  fill(personal,profile);
  fill(payout,{});
  if (checkout) {
    summary();
    byId('summary').hidden = false;
  }
  if (page === 'profile' || page === 'checkout') {
    byId('details').hidden = false;
    byId('save').textContent = checkout ? 'Save & review →' : 'Save profile';
    byId('photo').hidden = checkout;
    showAvatar(document.querySelector('#photo .avatar'),photo);
  } else {
    byId(page).hidden = false;
  }
  if (page === 'overview') {
    byId('plans').hidden = false;
    drawWaves();
  }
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
  window.scrollTo(0,0);
  byId('title').focus({preventScroll:true});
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
function changePhoto(url) {
  if (draftPhoto && draftPhoto !== photo) URL.revokeObjectURL(draftPhoto);
  draftPhoto = url;
  showAvatar(document.querySelector('#photo .avatar'),url);
}
byId('image').onchange = async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  input.setCustomValidity('Checking photo…');
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>2*1024*1024) throw Error();
    await image.decode();
    if (input.files[0] !== file) return URL.revokeObjectURL(url);
    changePhoto(url);
    input.setCustomValidity('');
  } catch {
    URL.revokeObjectURL(url);
    if (input.files[0] === file) {
      input.setCustomValidity('Choose a valid PNG, JPEG or WebP photo up to 2 MB.');
      input.reportValidity();
    }
  }
};
byId('remove').onclick = () => {
  byId('image').value = '';
  byId('image').setCustomValidity('');
  changePhoto('');
};
const cutoff = new Date();
cutoff.setFullYear(cutoff.getFullYear()-18);
personal.elements.dob.max = [cutoff.getFullYear(),String(cutoff.getMonth()+1).padStart(2,'0'),String(cutoff.getDate()).padStart(2,'0')].join('-');
personal.elements.phone.oninput = event => event.target.setCustomValidity('');
personal.onsubmit = event => {
  event.preventDefault();
  const values = data(personal);
  if (!/^\+?\d{7,15}$/.test(values.phone.replace(/[ ()-]/g,''))) {
    personal.elements.phone.setCustomValidity('Enter a phone number with 7 to 15 digits.');
    return personal.elements.phone.reportValidity();
  }
  profile = values;
  if (photo && photo !== draftPhoto) URL.revokeObjectURL(photo);
  photo = draftPhoto;
  updateOverview();
  if (page === 'checkout') {
    reviewReady = true;
    location.hash = 'review';
  } else notify('Profile saved for this preview.');
};

payout.oninput = () => {
  for (const input of payout.querySelectorAll('input')) input.setCustomValidity('');
};
payout.onsubmit = event => {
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
  bank = values;
  route();
  notify('Payout details saved for this preview.');
};
byId('clearBank').onclick = () => {
  if (!confirm('Remove the bank and UPI details from this preview?')) return;
  bank = {};
  route();
};
byId('confirm').onclick = () => {
  if (!reviewReady || page !== 'review') return;
  reviewReady = false;
  orders.unshift({amount:selected,time:new Date().toLocaleString()});
  selected = null;
  updateOverview();
  location.hash = 'accounts';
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
    const uid = session.auth.currentUser.uid;
    profile.email = session.auth.currentUser.email;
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
start().catch(() => {
  byId('loading').textContent = 'Unable to open dashboard. Check browser storage permissions and reload.';
});
