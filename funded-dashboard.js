'use strict';
const byId = id => document.getElementById(id);
const personal = byId('personal');
const payout = byId('payout');
const {money, amounts} = visitor;
const titles = {
  analytics:'Analytics', history:'Trade history', calendar:'P&L calendar', settlement:'Weekly settlement',
  withdraw:'Withdrawals', deposit:'Fees & refunds', transactions:'Transactions', docs:'Documents',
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
let reviewedOffer = false;
const orders = [];

function add(parent, tag, text) {
  const child = document.createElement(tag);
  child.textContent = text;
  parent.append(child);
  return child;
}

function icons() {
  const paths = {
    menu:'M3 5h18M3 12h18M3 19h18',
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

const indiaDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Kolkata'});
const indiaTime = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'});
const labelDay = (date, options = {day:'numeric',month:'short'}) =>
  date.toLocaleDateString('en-GB', {timeZone:'UTC',...options});
const dayKey = date => date.toISOString().slice(0,10);
const dayMillis = 86400000;
let shownDay;
let calendarMonth;
let chartRange = 0;

function refreshClock() {
  const now = new Date();
  const today = indiaDay.format(now);
  const time = byId('localTime');
  time.textContent = indiaTime.format(now) + ' IST';
  time.dateTime = now.toISOString();
  if (today === shownDay) return;
  shownDay = today;
  const date = new Date(today);
  byId('localDate').textContent = labelDay(date,{weekday:'long',month:'short',day:'numeric',year:'numeric'});
  const daysLeft = (6 - date.getUTCDay() + 7) % 7;
  const saturday = new Date(date.getTime() + daysLeft * dayMillis);
  const strip = byId('weekStrip');
  strip.replaceChildren();
  for (let offset = -6; offset <= 0; offset++) {
    const day = new Date(saturday.getTime() + offset * dayMillis);
    const cell = add(strip,'div','');
    add(cell,'span',labelDay(day,{weekday:'short'}));
    add(cell,'b',day.getUTCDate());
    if (dayKey(day) === today) cell.setAttribute('aria-current','date');
  }
  byId('settlementDate').textContent = 'Saturday, ' + labelDay(saturday);
  byId('untilSaturday').textContent = ['Settlement day', 'Tomorrow'][daysLeft] || 'In ' + daysLeft + ' days';
}

function menuGroups(active) {
  for (const trigger of document.querySelectorAll('.nav-group > button')) {
    trigger.setAttribute('aria-expanded', String(trigger === active));
  }
}

function setMenu(open) {
  menuGroups(null);
  byId('navigation').classList.toggle('open',open);
  byId('menu').setAttribute('aria-expanded',String(open));
  byId('menu').setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
}

function setupWorkspace() {
  const nav = byId('navigation');
  const menu = byId('menu');
  const narrow = matchMedia('(max-width: 960px)');
  narrow.addEventListener('change', () => setMenu(false));
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  nav.onclick = event => {
    const trigger = event.target.closest('.nav-group > button');
    if (!trigger) {
      if (event.target.closest('a,button')) setMenu(false);
      return;
    }
    menuGroups(trigger.getAttribute('aria-expanded') === 'true' ? null : trigger);
  };
  nav.addEventListener('keydown',event => {
    const group = event.target.closest('.nav-group');
    if (event.key === 'Escape') {
      if (nav.classList.contains('open')) menu.focus();
      else group?.querySelector('button').focus();
    }
    if (narrow.matches || !group || !['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const trigger = group.querySelector('button');
    menuGroups(trigger);
    const items = [...group.querySelectorAll('.nav-pop :is(a,button):not([hidden])')];
    const index = items.indexOf(document.activeElement);
    const down = event.key === 'ArrowDown';
    const next = index < 0 ? (down ? 0 : items.length-1) : index + (down ? 1 : -1);
    items[(next + items.length) % items.length].focus();
  });
  const dismiss = event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
    else if (!narrow.matches) {
      const current = nav.querySelector('button[aria-expanded=true]');
      if (current && !current.parentElement.contains(event.target)) menuGroups(null);
    }
  };
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  refreshClock();
  setInterval(refreshClock, 30000);
  document.addEventListener('visibilitychange',refreshClock);
}

function updateGreeting() {
  const greeting = orders.length || liveAccounts.length ? 'Welcome back, ' : 'Welcome, ';
  byId('title').textContent = greeting + (profile.fullName?.trim().split(/\s+/)[0] || 'trader') + '.';
}

function namedLink(parent, href, label) {
  const item = add(parent, 'a', label);
  item.href = href;
  return item;
}

function panelHeading(parent, title, href, label) {
  const head = add(parent,'div','');
  head.className = 'tile-head';
  add(head,'h2',title);
  if (href) namedLink(head,href,label);
  return head;
}

function renderSummit(active, latest) {
  const account = active[0] || liveAccounts[0];
  const order = account ? orders.find(o => o.id === account.orderId) : latest;
  const action = byId('summitLink');
  const status = byId('summitStatus');
  const other = byId('switchAccount');
  const label = byId('summitType');
  const value = byId('summitValue');
  const meta = byId('summitDetail');
  const ready = !live || (liveLoaded.has('orders') && liveLoaded.has('tradingAccounts'));
  other.hidden = liveAccounts.length < 2;
  other.textContent = 'All accounts (' + liveAccounts.length + ')';
  action.hidden = !ready;
  status.hidden = !account && !order;
  status.classList.toggle('is-active', account?.status === 'active');
  value.classList.toggle('is-copy',!account && !order);
  if (!ready) {
    label.textContent = 'MT5 account';
    value.textContent = 'Loading…';
    meta.textContent = '';
    return;
  }
  if (account) {
    label.textContent = order ? 'Account size' : 'Trading account';
    value.textContent = order ? money(order.amount) : 'MetaTrader 5';
    status.textContent = account.status || 'Pending';
    meta.textContent = ['MT5',account.login ? 'ID ' + account.login : '',account.server].filter(Boolean).join('   /   ');
    action.textContent = 'Account details →';
    action.href = '#accounts';
  } else if (order) {
    label.textContent = 'Latest order';
    value.textContent = money(order.amount);
    status.textContent = purchaseState(order)[1];
    meta.textContent = 'MT5   /   ' + (order.depositStatus === 'received' ? 'Awaiting account assignment' : 'Account size');
    action.textContent = eligible(order) ? 'Pay fee →' : 'View payment →';
    action.href = paymentLink(order.id);
  } else {
    label.textContent = 'MetaTrader 5';
    value.textContent = 'Your first account';
    meta.textContent = 'Compare account sizes and one-time fees.';
    action.textContent = 'Explore plans →';
    action.href = '#plans';
  }
}

// Combine settlements from the same week across the trader's accounts.
function weeklyResults() {
  const grouped = new Map();
  for (const row of liveSettlements) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.period) || !Number.isFinite(row.net)) continue;
    if (!Number.isFinite(Date.parse(row.period)) || dayKey(new Date(row.period)) !== row.period) continue;
    grouped.set(row.period,(grouped.get(row.period) || 0) + Math.round(row.net * 100));
  }
  return [...grouped].sort(([a],[b]) => a.localeCompare(b))
    .map(([date,cents]) => ({date, net:cents / 100}));
}

function renderJourney(root, progress, active, purchases) {
  root.replaceChildren();
  const paid = purchases.some(order => order.depositStatus === 'received');
  const steps = [
    ['Trader profile',progress === 100,progress + '% complete','#profile'],
    ['Account purchase',paid,paid ? 'Payment received' : purchases.length ? 'Check payment status' : 'Choose your plan',purchases.length ? '#payment' : '#plans'],
    ['MT5 access',!!active.length,active.length ? 'Account active' : 'View account details','#accounts'],
    ['First settlement',false,'Weekly results appear here once published','#settlement']
  ];
  panelHeading(root,'Account progress', '#accounts','My accounts →');
  const list = add(root,'div','');
  list.className = 'journey';
  for (const [i,[title,done,caption,href]] of steps.entries()) {
    const row = namedLink(list,href,'');
    if (done) row.className = 'completed';
    add(row,'b',done ? '✓' : i+1);
    const labels = add(row,'div','');
    add(labels,'strong',title);
    add(labels,'span',caption);
    add(row,'span','→');
  }
}

function renderActivity(purchases, list, limit) {
  const items = [];
  for (const order of purchases) {
    items.push({label:money(order.amount)+' account',status:purchaseState(order)[1], stamp:order.createdAt,href:paymentLink(order.id),symbol:'▤'});
  }
  for (const row of liveRequests) {
    const label = {support:'Support ticket',refund:'Refund request',withdrawal:'Withdrawal'}[row.type];
    if (!label) continue;
    items.push({label:label + (row.type === 'withdrawal' ? ' · ' + money(row.amount) : ''),
      status:row.status || 'pending',stamp:row.createdAt,
      href:{support:'#help',refund:'#deposit',withdrawal:'#withdraw'}[row.type], symbol:'→'});
  }
  for (const row of liveSettlements) {
    items.push({label:'Settlement · ' + row.period,status:pnl(row.net),stamp:row.updatedAt,href:'#settlement',symbol:'∑'});
  }
  list.replaceChildren();
  items.sort((a,b) => (b.stamp?.seconds || 0) - (a.stamp?.seconds || 0));
  if (!items.length) {
    add(list,'p',live && liveLoaded.size < 4 ? 'Loading activity…' : 'Your purchases, requests and weekly settlements will appear here.');
  }
  for (const item of items.slice(0,limit)) {
    const row = namedLink(list,item.href,'');
    add(row,'b',item.symbol).setAttribute('aria-hidden','true');
    const details = add(row,'div','');
    add(details,'strong',item.label);
    if (item.stamp) add(details,'span',liveDate(item.stamp));
    add(row,'span',item.status);
  }
}

function renderDashboard(progress, purchases) {
  if (page === 'overview') updateGreeting();
  const active = liveAccounts.filter(a => a.status === 'active');
  const weeks = weeklyResults();
  const net = Math.round(sum(weeks.map(week=>week.net))*100) / 100;
  renderSummit(active,purchases[0]);
  byId('orderCount').textContent = live && !liveLoaded.has('orders') ? '—' : orders.length;
  byId('activeCount').textContent = live && !liveLoaded.has('tradingAccounts') ? '—' : active.length;
  byId('orderCaption').textContent = purchases.length ? purchases.filter(order => order.depositStatus === 'received').length + ' paid' : 'Order history';
  byId('progress').textContent = progress + '%';
  byId('progress').parentElement.style.setProperty('--completion',progress + '%');
  const result = byId('netResult');
  result.textContent = weeks.length ? pnl(net) : '—';
  result.className = weeks.length ? statusColor(net) : '';
  byId('netCaption').textContent = weeks.length ? 'All settlements' : 'Awaiting results';
  if (weeks.length) {
    if (page === 'overview') renderPerformance(byId('performance'),weeks);
  } else if (!live || liveLoaded.size === 4) renderJourney(byId('performance'),progress,active,purchases);
  else byId('performance').textContent = 'Loading account progress…';
  renderActivity(purchases,byId('activity'),4);
}

function renderPerformance(root, weeks) {
  root.replaceChildren();
  const header = panelHeading(root,'Settlement P&L');
  const filters = add(header,'div','');
  filters.className = 'desk-filters';
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','Published weeks to include');
  for (const n of [4,12,0]) {
    const button = add(filters,'button',n ? n + ' wk' : 'All');
    button.setAttribute('aria-pressed',String(chartRange === n));
    button.disabled = n > 0 && weeks.length <= n && chartRange !== n;
    button.onclick = () => {
      chartRange = n;
      renderPerformance(root,weeks);
      root.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
  }

  const rows = weeks.slice(-chartRange);
  let cents = 0;
  const totals = rows.map(row => {
    cents += Math.round(row.net * 100);
    return cents / 100;
  });
  const summary = add(root,'div','');
  summary.className = 'desk-total';
  const display = add(summary,'strong','');
  const detail = add(summary,'span','');
  const low = Math.min(0,...totals);
  const high = Math.max(0,...totals);
  const range = high - low || 1;
  const chart = add(root,'div','');
  chart.className = 'desk-plot';
  const x = i => rows.length === 1 ? 50 : (i * 100 / (rows.length - 1));
  const y = v => high === low ? 50 : (high - v) / range * 100;
  const line = totals.map((v,i) => x(i) + ',' + y(v)).join(' ');
  const color = totals.at(-1) < 0 ? 'var(--negative)' : 'var(--green)';
  chart.style.setProperty('--curve',color);
  const gradient = root.id + '-area';
  // Paths contain numeric coordinates only. The labels use textContent.
  chart.innerHTML = `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs><linearGradient id="${gradient}" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/>
    </linearGradient></defs>
    <line x1="0" x2="100" y1="${y(0)}" y2="${y(0)}" vector-effect="non-scaling-stroke" />
    <polygon points="${x(0)},100 ${line} ${x(rows.length-1)},100" fill="url(#${gradient})" stroke="none"/>
    <polyline points="${line}" vector-effect="non-scaling-stroke"/>
  </svg>`;
  const marker = add(chart,'span','');
  marker.className = 'desk-marker';
  const axis = add(root,'div','');
  axis.className = 'desk-axis';
  const ticks = Math.min(rows.length,4);
  for (let i=0; i<ticks; i++) {
    const index = Math.round(i*(rows.length-1)/Math.max(ticks-1,1));
    const date = new Date(rows[index].date);
    const tick = add(axis,'span',labelDay(date));
    tick.style.left = x(index) + '%';
  }
  const scrub = add(chart,'input','');
  scrub.type = 'range';
  scrub.min = 0;
  scrub.max = rows.length-1;
  scrub.setAttribute('aria-label','Cumulative net P&L by week');
  function select(i) {
    const date = labelDay(new Date(rows[i].date),{month:'short',day:'numeric',year:'numeric'});
    display.textContent = pnl(totals[i]);
    display.className = statusColor(totals[i]);
    detail.textContent = 'Through ' + date + '  ·  Week ' + pnl(rows[i].net);
    marker.style.left = x(i) + '%';
    marker.style.top = y(totals[i]) + '%';
    scrub.value = i;
    scrub.setAttribute('aria-valuetext',display.textContent + ' cumulative, ' + detail.textContent);
  }
  scrub.oninput = () => select(scrub.valueAsNumber);
  scrub.onpointermove = event => {
    if (event.pointerType !== 'mouse') return;
    const rect = scrub.getBoundingClientRect();
    const fraction = Math.min(1,Math.max(0,(event.clientX-rect.left) / rect.width));
    select(Math.round(fraction*(rows.length-1)));
  };
  scrub.onpointerleave = () => {
    if (!scrub.matches(':focus-visible')) select(rows.length-1);
  };
  scrub.onblur = () => select(rows.length-1);
  select(rows.length-1);
  const foot = add(root,'div','');
  foot.className = 'desk-plot-foot';
  add(foot,'span','Cumulative USD · ' + rows.length + (rows.length === 1 ? ' published week' : ' published weeks'));
  namedLink(foot,'#settlement','Statements →');
}

function renderAnalytics() {
  const weeks = weeklyResults();
  const plot = add(screenContent,'div','');
  plot.className = 'tile desk-feature';
  plot.id = 'analysisChart';
  if (!weeks.length) {
    panelHeading(plot,'Settlement P&L');
    add(plot,'p', liveLoaded.has('settlements') ? 'Your performance chart will appear when the first weekly settlement is published.' : 'Loading weekly settlements…');
    namedLink(plot,'#accounts','View MT5 accounts →');
    return;
  }
  renderPerformance(plot,weeks);
  renderWeeklyStats(weeks);
}

function renderWeeklyStats(weeks) {
  const stats = add(screenContent,'div','');
  stats.className = 'tile weekly-stats';
  panelHeading(stats,'All published weeks','#calendar','Calendar →');
  const values = weeks.map(w=>w.net);
  const totalNet = sum(values);
  const entries = [
    ['Average weekly net',pnl(Math.round(totalNet / values.length * 100) / 100)],
    ['Best week',pnl(Math.max(...values))],
    ['Lowest week',pnl(Math.min(...values))],
    ['Positive weeks',values.filter(v => v>0).length + ' of ' + values.length]
  ];
  for (const [key,value] of entries) {
    const row = add(stats,'div','');
    add(row,'span',key);
    add(row,'strong',value);
  }
}

function renderMonth() {
  const weeks = weeklyResults();
  if (!calendarMonth && liveLoaded.has('settlements')) calendarMonth = (weeks.at(-1)?.date || shownDay).slice(0,7);
  const first = new Date((calendarMonth || shownDay.slice(0,7)) + '-01');
  const key = dayKey(first).slice(0,7);
  const thisMonth = weeks.filter(row => row.date.startsWith(key));
  const card = add(screenContent,'div','');
  card.className = 'tile month-card';
  const head = panelHeading(card,labelDay(first,{month:'long',year:'numeric'}));
  const controls = add(head,'div','');
  controls.className = 'month-controls';
  for (const [step,label,aria] of [[-1,'‹','Previous month'],[0,'Today','Current month'],[1,'›','Next month']]) {
    const button = add(controls,'button',label);
    button.setAttribute('aria-label',aria);
    button.onclick = () => {
      first.setUTCMonth(first.getUTCMonth() + step);
      calendarMonth = (step ? dayKey(first) : shownDay).slice(0,7);
      renderScreen();
      screenContent.querySelector('[aria-label="'+aria+'"]').focus({preventScroll:true});
    };
  }
  const description = thisMonth.length ? 'Settled net P&L  ·  ' + pnl(Math.round(sum(thisMonth.map(row=>row.net))*100)/100) : 'No settlements published for this month.';
  add(card,'p',liveLoaded.has('settlements') ? description : 'Loading settlements…');
  const grid = add(card,'div','');
  grid.className = 'month-grid';
  for (const name of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']) add(grid,'span',name);
  for (let i=0;i<first.getUTCDay();i++) add(grid,'div','');
  const date = new Date(first);
  while (date.getUTCMonth() === first.getUTCMonth()) {
    const record = thisMonth.find(row=>row.date === dayKey(date));
    const cell = add(grid, record ? 'a' : 'div',date.getUTCDate());
    if (dayKey(date) === shownDay) cell.setAttribute('aria-current','date');
    if (record) {
      cell.href = '#settlement';
      const amount = add(cell,'strong',pnl(record.net));
      amount.className = statusColor(record.net);
      cell.setAttribute('aria-label',record.date + ' settled net ' + amount.textContent + ', open statements');
    }
    date.setUTCDate(date.getUTCDate()+1);
  }
  namedLink(card,'#settlement','View weekly settlements →');
}

function renderShortcuts(title, rows) {
  const card = add(screenContent,'div','');
  card.className = 'tile options-card';
  panelHeading(card,title);
  for (const [label,note,href] of rows) {
    const item = namedLink(card,href,'');
    const caption = add(item,'div','');
    add(caption,'strong',label);
    add(caption,'span',note);
    add(item,'span','→');
  }
}

let focusPlan;
function plans() {
  focusPlan = FundedPlans.create(byId('cards'), {
    amounts,
    initial: selected,
    onSelect(amount) {
      byId('comparePlans').href = 'funded.html?plan=' + amount + '#accounts';
      byId('plans').querySelector('[data-offer]').href = FundedOffer.linkFor(amount);
    },
    onBuy(amount) {
      location.assign(FundedOffer.linkFor(amount));
    }
  });
}

let testReceipts=[];
let receiptsUnavailable=false;
let loadingReceipts=false;

function planLabel(order) {
  const name=FundedOffer.plans.get(order.amount)?.name;
  return (order.quantity || 1)+' × '+(name ? name+' · ' : '')+money(order.amount);
}

function renderReceipts() {
  const root=byId('paymentReceipts');
  root.replaceChildren();
  root.hidden=true;
  if (!live || !['overview','accounts'].includes(page)) return;
  const overview=page==='overview';
  const paid=orders.filter(order=>order.depositStatus==='received' && !order.paymentReview && !order.testMode)
    .sort((a,b)=>(b.paidAt?.seconds || 0)-(a.paidAt?.seconds || 0));
  if (overview && paid.length) {
    const card=add(root,'div','');
    card.className='receipt';
    add(card,'strong',planLabel(paid[0]));
    add(card,'span','Purchased'+(paid[0].paidPaise ? ' · '+privateINR(paid[0].paidPaise) : ''));
    add(card,'a','Purchase history →').href='#accounts';
  }
  for (const test of overview ? testReceipts.slice(0,1) : testReceipts) {
    const card=add(root,'div','');
    card.className='receipt trial';
    add(card,'strong','TEST · '+planLabel(test));
    add(card,'span','Test payment '+privateINR(test.feePaise)+' · ₹0 debited · No account issued');
    add(card,'span',new Date(test.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST');
    if (overview) add(card,'a','View history →').href='#accounts';
  }
  if (receiptsUnavailable) {
    const retry=add(root,'button','Could not load test payments. Retry');
    retry.onclick=loadTestReceipts;
  }
  root.hidden=!root.childElementCount;
}

async function loadTestReceipts() {
  const user=live?.auth.currentUser;
  if (!user || user.uid!==uid || loadingReceipts) return;
  loadingReceipts=true;
  try {
    const result=await FundedOffer.call('private',user,{action:'testReceipts'});
    if (live.auth.currentUser?.uid!==user.uid) return;
    testReceipts=result.receipts;
    receiptsUnavailable=false;
  } catch {
    receiptsUnavailable=true;
  } finally {
    loadingReceipts=false;
    renderReceipts();
  }
}

function sortedOrders() {
  return [...orders].sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

function setupAccountMenu() {
  const toggle = byId('accountToggle');
  const panel = byId('accountPanel');
  const container = toggle.parentElement;
  const actions = [...panel.querySelectorAll('a, button')];

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (open) setMenu(false);
  }

  toggle.onclick = () => setOpen(panel.hidden);
  panel.addEventListener('click', event => {
    if (event.target.closest('a, button')) {
      setOpen(false);
      toggle.focus({preventScroll:true});
    }
  });
  byId('accountLogout').onclick = () => byId('logout').click();
  container.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      toggle.focus();
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (panel.hidden) setOpen(true);
    const down = event.key === 'ArrowDown';
    const index = actions.indexOf(document.activeElement);
    const next = index < 0 ? (down ? 0 : actions.length - 1) : index + (down ? 1 : -1);
    actions[(next + actions.length) % actions.length].focus();
  });
  function dismiss(event) {
    if (!panel.hidden && !container.contains(event.target)) setOpen(false);
  }
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  window.addEventListener('hashchange', () => setOpen(false));
}

function updateOverview() {
  const fullName = profile.fullName?.trim() || 'Trader';
  const parts = fullName.split(/\s+/);
  const name = parts[0];
  const initials = name[0] + (parts.length > 1 ? parts.at(-1)[0] : '');
  byId('displayName').textContent = name;
  byId('profileName').textContent = fullName;
  byId('profileMail').textContent = profile.email || '';
  byId('accountName').textContent = fullName;
  byId('accountEmail').textContent = profile.email || '';
  for (const avatar of document.querySelectorAll('header .avatar, #profileInitials')) {
    avatar.textContent = initials.toUpperCase();
  }
  const required = [...personal.querySelectorAll('[required]')];
  const progress = Math.round(required.filter(field=>profile[field.name]).length / required.length * 100);
  renderReceipts();
  const purchases = sortedOrders();
  renderDashboard(progress,purchases);
  byId('orders').replaceChildren();
  if (!orders.length) add(byId('orders'),'p','Your purchase requests will appear here.');
  for (const order of purchases) {
    const row = add(byId('orders'), 'article', '');
    const thumbnail = FundedPlans.front(order.amount);
    thumbnail.setAttribute('aria-hidden','true');
    row.append(thumbnail);
    const details = add(row, 'div', '');
    add(details, 'small', eligible(order) ? 'Payment due' : order.depositStatus === 'received' ? 'Paid' : String(order.status || 'pending'));
    add(details, 'strong', planLabel(order)+' live account');
    if (order.privateId) add(details,'p','Private offer · '+describeRisk(order.riskTerms));
    if (order.resets) add(details,'span','Protection · '+order.resets+' prepaid reset(s) per account');
    if (order.paidPaise) {
      const inr=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
      add(details,'span','Allocation '+inr.format(order.amount*(order.quantity || 1)*order.usdInr)+' · Paid '+inr.format(order.paidPaise/100));
    }
    const deposit = order.depositStatus === 'received' ? 'Received' : 'Unconfirmed';
    const date = liveDate(order.createdAt);
    const applied = FundedOffer.forOrder(order);
    const invalid = FundedOffer.promotional(order.id) && !applied;
    const price = (order.feePaise ? privateINR(order.feePaise) : money(FundedOffer.price(order.amount, applied, order).total)) + ' fee' + (applied ? (order.founding ? ' · Founding 100' : ' · 30% off') : '');
    add(details, 'span', invalid ? 'Offer expired' : price + ' · ' + deposit + ' · ' + date);
    if (order.depositStatus === 'received') {
      const assigned = liveAccounts.filter(account => account.orderId === order.id).length;
      add(details,'p',assigned+' of '+(order.quantity || 1)+' MT5 accounts assigned.');
    }
    const link = add(row, 'a', eligible(order) ? 'Pay fee →' : 'View payment →');
    link.className = 'action';
    link.href = paymentLink(order.id);
  }
}

let paymentOrderId = '';
let autoPayId = '';
const {eligible, draw:drawTest, pay:openCheckout} = createFundedGateway({
  session:() => live,
  currentOrder:() => page === 'payment' ? orders.find(row => row.id === paymentOrderId) : null
});

function paymentLink(id) {
  return '#payment/' + encodeURIComponent(id);
}

function purchaseState(order) {
  if ((order.founding || order.privateId) && !order.paymentReview && order.depositStatus!=='received' && !FundedOffer.valid(order)) {
    return ['expired','Reservation expired','Choose a plan to check current pricing.'];
  }
  if (order.paymentReview) return ['pending','Payment under review','Contact support before retrying.'];
  if (FundedOffer.promotional(order.id) && !FundedOffer.forOrder(order)) {
    return ['expired', 'Offer unavailable', 'This request missed the offer deadline. Choose a new plan to review current pricing.'];
  }
  if (order.status === 'rejected') {
    return ['rejected', 'Request declined', 'Contact support if you have a question about this decision.'];
  }
  if (order.depositStatus === 'received') {
    const note = order.status === 'approved'
      ? 'Your payment is confirmed. Check Account & MT5 for your account details.'
      : 'Your payment is confirmed. Your account request is still under review.';
    return ['received', 'Payment received', note];
  }
  if (eligible(order)) return ['ready','Ready to pay','Confirm your payment in Razorpay.'];
  return ['pending', 'Previous order', 'Choose a current plan to pay online or contact support about this order.'];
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
  summary(order.amount, order);
  if (order.usdInr) window.dispatchEvent(new CustomEvent('locked-rate',{detail:order}));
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

  const approved = eligible(order) || order.status === 'approved';
  const declined = order.status === 'rejected';
  const received = order.depositStatus === 'received';
  const steps = [...track.children];
  steps[1].textContent = declined ? 'Declined' : approved ? 'Checkout' : 'In review';
  steps[2].textContent = received ? 'Received' : 'Fee';
  const complete = [true, approved, received];
  steps.forEach((step, i) => {
    step.classList.toggle('cleared', complete[i]);
    step.classList.toggle('declined', i === 1 && declined);
    if (!declined && i === complete.indexOf(false)) step.setAttribute('aria-current','step');
    else step.removeAttribute('aria-current');
  });
  if (status === 'expired') add(state, 'a', 'Choose a new plan →').href = '#plans';
  if (status === 'rejected') add(state, 'a', 'Contact support →').href = '#help';
  if (status === 'approved' && !eligible(order)) add(state, 'a', 'Ask about your payment →').href = '#help';
  if (status === 'received') add(state, 'a', 'Account & MT5 →').href = '#accounts';
  if (eligible(order)) {
    drawTest(order);
    if (autoPayId === order.id) {
      autoPayId = '';
      openCheckout();
    }
  }
}

byId('orderSelect').onchange = event => {
  location.hash = paymentLink(event.target.value);
};

function summary(amount, order) {
  const chosen = byId('chosen');
  const applied = order ? FundedOffer.forOrder(order) : FundedOffer.active();
  const {discount, total} = FundedOffer.price(amount, applied, order);
  byId('appliedPrice').hidden = !applied;
  byId('savedUsd').previousElementSibling.textContent=order && !order.founding ? 'Previous discount' : 'Founding 100 savings';
  byId('savedUsd').textContent = '−' + money(discount);
  byId('netUsd').textContent = money(total);
  byId('priceNote').textContent = order ? (order.founding ? 'Founding 100' : 'Previous offer') :
    'First 100 members · 31 Dec 2026, 11:59 PM IST';
  if (order?.pack) {
    byId('appliedPrice').hidden=!discount;
    byId('savedUsd').previousElementSibling.textContent='Total savings';
    byId('priceNote').textContent=order.quantity+' × '+money(amount)+' · '+order.pack.accountFees.map(money).join(' + ')+
      (order.resets?' · Protection '+money(order.pack.protection)+' ('+order.resets+' resets each)':'');
  }
  if (order?.feePaise) {
    byId('netUsd').textContent=privateINR(order.feePaise);
    byId('appliedPrice').hidden=true;
    byId('priceNote').textContent=order.quantity+' × '+money(amount)+' · Fixed INR fee';
  }
  if (order?.privateId) byId('priceNote').textContent+=' · '+describeRisk(order.riskTerms);
  byId('changePlan').href = applied ? FundedOffer.linkFor(amount) : '#plans';
  if (chosen.dataset.amount !== String(amount)) {
    chosen.dataset.amount = amount;
    chosen.replaceChildren(FundedPlans.front(amount));
  }
  const limits=FundedPlans.metrics(amount, order);
  if (order?.feePaise) limits.querySelector('.fo-value').textContent=privateINR(order.feePaise);
  byId('limits').replaceChildren(limits);
  byId('changePlan').hidden = page === 'payment';
}

function fill(form, values) {
  form.reset();
  for (const field of form.querySelectorAll('input, select')) {
    field.setCustomValidity('');
    if (field.name) field.value = values[field.name] || '';
  }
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
  if (hash !== 'payment/' + autoPayId) autoPayId = '';
  const moveCard = hash === 'checkout' && page === 'plans' &&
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
  renderReceipts();
  if (page === 'review' && !reviewReady) page = 'checkout';
  if (['checkout','review'].includes(page) && !selected) page = 'plans';
  const checkout = page === 'checkout' || page === 'review';
  const url = new URL(location.href);
  url.search = checkout ? '?plan=' + selected : '';
  url.hash = page === 'payment' ? hash : page;
  if(location.protocol==='file:') url.search=location.search;
  history.replaceState(null,'',url);
  byId('message').textContent = '';
  if (page === 'overview') updateGreeting();
  else byId('title').textContent = titles[page];
  for (const section of document.querySelectorAll('main section')) section.hidden = true;
  for (const link of document.querySelectorAll('#navigation a[href^="#"], .dock a, .account-links a, .identity-links a')) {
    if (link.hash === '#' + (checkout ? 'plans' : page)) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }

  updateStep();
  if (page === 'plans') focusPlan(selected);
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
  if (page === 'overview' && liveLoaded.has('settlements')) {
    const weeks = weeklyResults();
    if (weeks.length) renderPerformance(byId('performance'),weeks);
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
  if (page === 'review') {
    reviewedOffer = FundedOffer.active();
    byId('accept').reset();
  }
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
  if (reviewedOffer !== FundedOffer.active()) return refreshOffer();
  const amount = selected;
  const open = FundedOffer.openRequest(sortedOrders(), amount, 1, 0);
  if (open) {
    autoPayId = open.id;
    location.replace(paymentLink(open.id));
    return;
  }
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.textContent = 'Preparing checkout…';
  try {
    const order = await FundedOffer.create(live,amount);
    if (page === 'review' && amount === selected) {
      reviewReady = false;
      selected = null;
      autoPayId = order.id;
      location.replace(paymentLink(order.id));
    }
  } catch (error) {
    notify(error.message || 'Request failed.');
  } finally {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.textContent = 'Make Payment';
  }
};
function refreshOffer() {
  if (page !== 'checkout' && page !== 'review') return;
  summary(selected);
  if (page === 'review' && reviewedOffer !== FundedOffer.active() && !byId('confirm').disabled) {
    reviewedOffer = FundedOffer.active();
    byId('accept').reset();
    notify('The offer has ended. Review the updated total before submitting.');
  }
}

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
    const signed = session.auth.currentUser;
    if (!await visitor.ready(signed, selected)) return;
    if (signed.uid !== session.auth.currentUser?.uid) return location.reload();
    live=session; uid=session.auth.currentUser.uid;
    startOneTrade(session,signed);
    FundedOffer.refresh(session.auth.currentUser);
    const [p,b]=await Promise.all([live.fs.getDoc(ref('users')),live.fs.getDoc(ref('bankDetails'))]);
    profile=p.data()||{};bank=b.data()||{};
    // Several collections can publish initial snapshots during the same frame.
    let overviewFrame = 0;
    function scheduleOverview() {
      if (overviewFrame) return;
      overviewFrame = requestAnimationFrame(() => {
        overviewFrame = 0;
        updateOverview();
      });
    }
    const watch=(name,callback)=>live.fs.onSnapshot(live.fs.query(live.fs.collection(live.db,name),live.fs.where('uid','==',uid)),snap=>{
      callback(snap.docs.map(d=>({id:d.id,...d.data()})));liveLoaded.add(name);
      if(!byId('workspace').hidden){
        scheduleOverview();
        if (page === 'payment' && name === 'orders') drawPayment();
        else if (page === 'accounts' && ['tradingAccounts','orders'].includes(name)) renderScreen();
        else if (['analytics','calendar','settlement'].includes(page) && name === 'settlements') renderScreen();
        else if(['alerts','withdraw','deposit','transactions','settlement','help'].includes(page))refreshLiveRecords();
      }
    },e=>notify('Unable to load '+name+': '+e.code));
    loadTestReceipts();
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) loadTestReceipts();
    });
    watch('orders',rows=>{orders.splice(0,orders.length,...rows)});
    watch('tradingAccounts',rows=>{liveAccounts=rows});
    watch('portalRequests',rows=>{liveRequests=rows});
    watch('settlements',rows=>{liveSettlements=rows});
    profile.email = session.auth.currentUser.email;
    personal.elements.email.readOnly = true;
    session.sdk.onAuthStateChanged(session.auth,user => {
      if (user?.uid !== uid) location.replace('funded-login.html');
    });
  } else if (sessionStorage.getItem('fundedDemo') !== 'preview') return login();
  byId('logout').onclick = async () => {
    try {
      if (session) {
        try { await fetch('https://onetrade.twsenterprises.in/logout',{credentials:'include',method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(3500)}) } catch {}
        await session.sdk.signOut(session.auth)
      }
      sessionStorage.removeItem('fundedDemo');
      location.replace('funded-login.html');
    } catch { notify('Sign out failed. Please try again.'); }
  };
  icons();
  setupPortal();
  setupAccountMenu();
  setupWorkspace();
  byId('mode').hidden=true;byId('sample').hidden=true;
  plans();
  FundedOffer.bindExpiry(refreshOffer);
  updateOverview();
  byId('loading').hidden = true;
  byId('workspace').hidden = false;
  window.addEventListener('hashchange',route);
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
const rulesFile = 'funded-policies.html#rules';
// Demo-only records. The authenticated backend will supply the owner's record.
const demoLogins = new Map([
  ['FO-10284', {login:'10284', server:'FundedOne-Demo', password:'Example-Only-10284'}]
]);
let hideTimer;
function maskPassword(){
  for (const button of document.querySelectorAll('.desk-password[aria-pressed=true]')) button.click();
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
  ${table(['Milestone','Details'],[['Allocation',money(a.capital)],['Fee',money(a.capital/10)],['Purchased & activated',a.fresh?'22 Dec 2026':'01 Dec 2026'],['First trade',a.fresh?'Awaiting trade':'01 Dec 2026'],['Account status',a.locked?'Locked on 22 Dec · Overall drawdown reached':'Active'],['KYC','Simulated approval'],['Profit share','100% of eligible net profit']])}
  <p>${a.locked?'Trading is suspended. Review the breach before requesting a reset.':'Only one verified profile is allowed. Review eligibility before requesting any change.'}</p>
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
function liveDate(value) {
  const date = value?.toDate?.();
  if (!date) return 'Pending';
  return date.toLocaleString('en-IN',{
    timeZone:'Asia/Kolkata', day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'
  }) + ' IST';
}
let resetAccount;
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
    if (type==='support' && resetAccount) {
      input.value='Please check the overall drawdown lock and apply one prepaid reset to account '+resetAccount+'.';
      resetAccount=null;
    }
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
      const request = await live.fs.addDoc(live.fs.collection(live.db,'portalRequests'),{uid,type,...fields,status:'pending',createdAt:live.fs.serverTimestamp()});
      form.reset();
      feedback.textContent = type === 'withdrawal' ? 'Withdrawal submitted · Reference FO-W-' + request.id : 'Submitted. You can track the status below.';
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
    if (row.type === 'withdrawal') {
      const reference = add(item,'code','FO-W-' + row.id);
      reference.style.userSelect = 'all';
      reference.style.overflowWrap = 'anywhere';
    }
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
  if (page === 'alerts') {
    if (liveAccounts.some(account => account.status === 'active' && account.login)) {
      namedLink(root,'#accounts','Your MT5 credentials are available →');
    }
    const timeline = add(root,'div','');
    timeline.className = 'desk-feed';
    renderActivity(sortedOrders(),timeline);
  }
  if(page==='deposit'||page==='transactions'){
    const ledger = add(root,'div','');
    add(ledger,'h3','Purchase & fee records');
    if(!liveLoaded.has('orders'))add(ledger,'p','Loading purchase requests…');
    else if(!orders.length)add(ledger,'p','No purchase requests yet.');
    for(const row of sortedOrders()){
      const item=add(ledger,'div','');item.className='live-record';
      add(item,'strong',money(row.amount)+' account');add(item,'span',(row.status||'pending')+' · Payment '+(row.depositStatus==='received'?'received':'unconfirmed'));
      if(eligible(row))add(item,'p','Ready for payment.');
      add(item, 'a', 'View payment →').href = paymentLink(row.id);
    }
    const requests = add(root,'div','');
    add(requests,'h3',page === 'deposit' ? 'Refund requests' : 'Financial requests');
    requestRows(requests,page === 'deposit' ? ['refund'] : ['withdrawal','refund']);
  }
  if(page==='settlement'){
    if(!liveLoaded.has('settlements'))add(root,'p','Loading settlement records…');
    else if(!liveSettlements.length)add(root,'p','No verified weekly settlements have been published.');
    for(const row of [...liveSettlements].sort((a,b)=>String(b.period).localeCompare(String(a.period)))){
      const item=add(root,'div','');item.className='live-record';add(item,'strong','Week ending '+row.period);add(item,'span','Verified net P&L · '+pnl(row.net));if(row.note)add(item,'p',row.note);
    }
  }
}
function renderLiveScreen() {
  if (page === 'analytics') return renderAnalytics();
  if (page === 'calendar') return renderMonth();
  if (page === 'settings') {
    renderShortcuts('Manage account',[
      ['Personal details','Name, phone and address','#profile'],
      ['Payout details','Bank account and UPI ID','#bank'],
      ['Account access','MT5 login and server details','#accounts']
    ]);
    renderShortcuts('Preferences & support',[
      ['Account notifications','Orders, payments and support activity','#alerts'],
      ['Privacy policy','How FundedOne handles your information','funded-policies.html#privacy'],
      ['Get help','Open or track a support ticket','#help']
    ]);
    return;
  }
  if (page === 'rules') {
    renderShortcuts('Risk limits',[
      ['Starter · 1% daily pause · 4% static drawdown','15 min hold · 1 position · 10 trades per day','funded-policies.html#drawdown'],
      ['Professional · No daily cap · 7.5% static drawdown','5 min hold · 10 positions · Unlimited trades','funded-policies.html#drawdown'],
      ['Trading conduct','Order types, holding times and account rules','funded-policies.html#rules']
    ]);
    renderShortcuts('Account policies',[
      ['Profit share and payouts','Saturday settlement and bank transfers','funded-policies.html#payouts'],
      ['Account changes','Resets, upgrades and downgrades','funded-policies.html#changes'],
      ['Fees and refunds','Eligibility and cancellation terms','funded-policies.html#refunds']
    ]);
    return;
  }
  if (page === 'history') {
    renderShortcuts('MT5 history',[
      ['Open History in your MT5 terminal','Find your trading login and server in Account & MT5.','#accounts'],
      ['Weekly statements','Review completed settlements here.','#settlement']
    ]);
    return;
  }
  if (page === 'settlement') {
    add(screenContent,'p','Saturday settlement · 100% of eligible net profits. Request your bank transfer in Withdrawals.');
    const weeks = weeklyResults();
    if (weeks.length) renderWeeklyStats(weeks);
  }
  if (page === 'withdraw') {
    add(screenContent,'p','You receive 100% of eligible net profits. We settle every Saturday and transfer verified withdrawals to your bank within 24–48 hours of settlement.');
    liveRequestForm('withdrawal');
  }
  if (page === 'deposit') liveRequestForm('refund');
  if (page === 'help') {
    liveRequestForm('support');
    const contact = namedLink(byId('live-request'),'https://wa.me/919833344392','Contact support on WhatsApp →');
    contact.target = '_blank';
    contact.rel = 'noopener';
  }
  const card = add(screenContent,'article','');
  const headings = {withdraw:'Withdrawal history',help:'Ticket history',deposit:'Orders & refunds',settlement:'Published statements',alerts:'Activity feed',transactions:'Account ledger'};
  add(card,'h2',headings[page] || titles[page]);
  if (Object.hasOwn(headings,page)) {
    add(card,'div','').id = 'live-records';
    refreshLiveRecords();
    return;
  }
  add(card,'p','No verified records available.');
}

function renderAccounts() {
  const root = byId('accountBody');
  if (!liveAccounts.length) {
    const empty = add(root,'article','');
    add(empty,'h2','MetaTrader 5');
    add(empty,'p',liveLoaded.has('tradingAccounts') ? 'Your login details will appear here once your MT5 account is assigned.' : 'Loading accounts…');
    namedLink(empty,orders.length ? '#payment' : '#plans',orders.length ? 'View payment status →' : 'Explore plans →');
  }
  for (const account of liveAccounts) {
    const card = add(root,'article','');
    card.className = 'desk-mt';
    const order = orders.find(o => o.id === account.orderId);
    const head = panelHeading(card,order ? money(order.amount) + ' · MT5 '+(account.slot || 1)+' of '+(order.quantity || 1) : 'MT5 account');
    add(head,'span',account.status || 'Pending');
    add(card,'p','Account ID · ' + account.id);
    if (order?.resets) {
      const remaining = Math.max(0,order.resets-(account.resetsUsed || 0));
      add(card,'p','Account Protection · '+remaining+' of '+order.resets+' resets left');
      if (remaining) {
        const request = namedLink(card,'#help','Request a reset →');
        request.onclick = () => { resetAccount = account.id; };
      }
    }
    if (account.status !== 'active' || !account.login || !account.server || !account.password) {
      add(card,'p','Awaiting account activation or credentials.');
      continue;
    }
    for (const key of ['login','server','password']) {
      const row = add(card,'div','');
      row.className = 'mtRow';
      add(row,'span',key);
      const secret = key === 'password';
      const value = add(row,'code',secret ? '••••••••' : String(account[key]));
      const button = add(row,'button',secret ? 'Show' : 'Copy');
      if (secret) {
        let timeout;
        const hide = () => {
          clearTimeout(timeout);
          value.textContent = '••••••••';
          button.textContent = 'Show';
          button.setAttribute('aria-pressed','false');
        };
        button.className = 'desk-password';
        button.setAttribute('aria-pressed','false');
        button.onclick = () => {
          if (button.getAttribute('aria-pressed') === 'true') return hide();
          value.textContent = String(account.password);
          button.textContent = 'Hide';
          button.setAttribute('aria-pressed','true');
          timeout = setTimeout(hide,15000);
        };
      } else {
        button.onclick = async () => {
          try {
            await navigator.clipboard.writeText(String(account[key]));
            button.textContent = 'Copied';
            setTimeout(() => button.textContent = 'Copy',1500);
          } catch { notify('Select the value to copy it manually.'); }
        };
      }
    }
  }
}

function renderScreen(){
  if(live){
    screenContent.replaceChildren();byId('accountBody').replaceChildren();
    if (page === 'payment') return;
    if (page === 'accounts') return renderAccounts();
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
  const events=isNew?[]:[['Fee',money(a.capital/10),'Demo · Recorded'],...(request?[['Withdrawal',money(request),'Demo · Under review']]:[])];
  const notices=isNew?['Your profile is ready. Choose a plan to get started.']:[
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
    deposit:()=>`<article><h2>One-time fees &amp; refunds</h2>
      <p>Request cancellation by day seven (payment date is day one, IST). All accounts in the order must be unused. Report duplicate charges or service issues separately.</p>
      <a href="funded-policies.html#refunds" target="_blank" rel="noopener">Refund terms ↗</a></article>`,
    transactions:()=>'<article><h2>Transaction history</h2>'+table(['Type','Amount','Status'],events)+'<p>Preview ledger · No funds transferred.</p><button onclick="window.print()">Print / Save PDF</button></article>',
    docs:()=>`<article><h2>Programme documents</h2><p>Draft for review</p>
      <a class="action" href="${rulesFile}" target="_blank">View rules & terms ↗</a>
      ${Object.entries({terms:'Account terms',rules:'Trading rules',payouts:'Profit share and payouts',refunds:'Refund policy',privacy:'Privacy policy',risk:'Risk disclosure'}).map(([id,label])=>`<a class="line" href="funded-policies.html#${id}" target="_blank">${label} ↗</a>`).join('')}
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
      <details><summary>Can I get a refund?</summary>For voluntary cancellation, request by day seven with no trades across the order. See Refund policy in Documents.</details>
      <p><a href="https://wa.me/919833344392" target="_blank" rel="noopener">Contact relationship manager on WhatsApp ↗</a></p></article>
      <form id="ticket"><h2>Raise a ticket</h2><label>Topic<select>${['Account','Payment','Trading rules','Reset','Upgrade','Downgrade','Other'].map(v=>'<option>'+v+'</option>').join('')}</select></label>
      <label>Message<textarea required maxlength="900" placeholder="Use sample details only"></textarea></label>
      <button class="action">Create demo ticket</button><p id="ticketStatus">Local preview · No message sent</p></form><article><h2>Ticket history</h2><div id="tickets"></div></article>`,
    alerts:()=>'<article><h2>Account updates</h2>'+notices.map(msg=>'<p class="line">'+msg+'</p>').join('')+'<button id="read">'+(read?'All caught up':'Mark all read')+'</button></article>'
  };
  document.querySelector('[href="#alerts"]').classList.toggle('unread',!read);
  document.querySelector('#navigation [data-icon="plus"]').hidden=!isNew;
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
  const status = byId('loading');
  status.textContent = 'Could not open your dashboard. ';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Retry';
  retry.onclick = () => location.reload();
  status.append(retry);
});

async function startOneTrade(session,signed){
 const link=byId('otOpen'),panel=byId('otStatus')
 const original=link.innerHTML
 const picker=document.createElement('select')
 picker.setAttribute('aria-label','OneTrade test account')
 picker.style.cssText='padding:9px;border-radius:9px;background:white;color:#074e3b;margin:6px'
 picker.hidden=true
 panel.before(picker)
 let account,timer,busy=false
 const present=()=>session.auth.currentUser?.uid===signed.uid
 async function refresh(launch=false){
  if(!present()||busy)return
  clearTimeout(timer)
  busy=true
  picker.disabled=true
  if(launch){
   link.hidden=true
   panel.hidden=false
   panel.textContent='Checking OneTrade test access…'
  }
  try{
   const headers={Authorization:'Bearer '+await signed.getIdToken(),'Content-Type':'application/json'}
   if(launch){
    const status=await fetch('https://fundedone-payment-backend.onrender.com/onetrade',{method:'POST',headers,body:JSON.stringify({action:'access'}),signal:AbortSignal.timeout(15000)})
    if(!status.ok)throw Error('OneTrade service unavailable. Reload to retry.')
    const access=await status.json()
    if(!present())return
    if(access.status!=='active'){
     const latest=sortedOrders().find(o=>o.status!=='rejected'&&purchaseState(o)[0]!=='expired')
     const paid=access.status==='pending'||latest?.depositStatus==='received'
     const suspended=access.status==='suspended'
     const label=suspended?'Trading disabled':paid?'Activation pending':latest?.paymentReview?'Payment under review':latest?'Payment pending':'Purchase Plan'
     panel.textContent='OneTrade · '+label
     link.textContent='OneTrade · '+label
     link.hidden=false
     link.removeAttribute('target')
     link.href=suspended?'#help':paid?'#accounts':latest?paymentLink(latest.id):'#plans'
     picker.hidden=true
     timer=setTimeout(()=>refresh(true),60000)
     return
    }
    if(picker.value)headers['X-OneTrade-Account']=picker.value
    const r=await fetch('https://onetrade.twsenterprises.in/launch',{credentials:'include',method:'POST',headers,signal:AbortSignal.timeout(12000)})
    if(!r.ok)throw Error(r.status===403?'OneTrade · Awaiting an approved test account.':'OneTrade service unavailable.')
    const data=await r.json()
    if(!present())return
    account=data.account
    picker.replaceChildren(...data.accounts.map(id=>new Option(data.labels?.[id]||id,id)))
    picker.value=account
    picker.hidden=data.accounts.length<2
    delete headers['X-OneTrade-Account']
   }
   const r=await fetch('https://onetrade.twsenterprises.in/state?client='+encodeURIComponent(account),{credentials:'include',headers,signal:AbortSignal.timeout(6000)})
   if(!r.ok)throw Error('OneTrade session changed. Reload to reconnect.')
   const b=(await r.json()).account
   if(!b||b.id!==account||!present())throw Error()
   const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:b.scale?b.display:b.ccy}).format(n*(b.scale??1))
   panel.textContent=[b.staging?'OneTrade · TEST':'OneTrade · Virtual',b.id,b.status,'Balance '+money(b.balance),'Equity '+money(b.equity),'Today '+money(b.today),b.stale?'Stale prices':''].filter(Boolean).join('  ·  ')
   if(link.target!=='_blank'){link.innerHTML=original;link.target='_blank'}
   link.href='onetrade.html?desk='+encodeURIComponent(account)
   link.hidden=false
   timer=setTimeout(()=>refresh(),5000)
  }catch(e){
   link.hidden=true
   link.removeAttribute('href')
   picker.hidden=true
   panel.textContent=e.message.startsWith('OneTrade')?e.message:'OneTrade is unavailable. Reload to retry.'
  }finally{busy=false;picker.disabled=false}
 }
 picker.onchange=()=>refresh(true)
 await refresh(true)
}
