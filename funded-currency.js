'use strict';

// Conversion is display-only. Orders keep the original USD account size.
(() => {
  const hosts = document.querySelectorAll('#wallet,#cards,#options,#selection,#purchase,#quickSizes');
  if (!hosts.length) return;
  let rate, rateDate, locked, revision = 0;
  const forced = () => !!document.querySelector('#options') || /^#(checkout|review|payment)(\/|$)/.test(location.hash);
  let rupees = false;
  try { rupees = localStorage.getItem('fo-currency') === 'INR'; } catch {}
  const originals = new WeakMap();
  const controls = [];
  const style = document.createElement('style');
  style.textContent = `
     .fo-currency button[hidden], .fo-currency a[hidden]{display:none}
    .inr-loading :is(#options .plan-price,#options .fo-amount,#bill strong,#bill b,#chosen,#limits,#appliedPrice,#orderSelect){visibility:hidden}
    .fo-currency { display:flex; align-items:center; justify-content:center; gap:8px; margin:12px 0; flex-wrap:wrap }
    .fo-currency button { border:1px solid #6f9d9080; border-radius:24px; display:flex; padding:3px; background:#122824; color:white; font:600 12px Inter,Arial; cursor:pointer }
    .fo-currency span { padding:7px 12px; border-radius:20px }
    .fo-currency button[aria-checked=false] span:first-child,.fo-currency button[aria-checked=true] span:last-child { background:#86ffbf;color:#06261a }
    .fo-currency output { font:500 12px Inter,Arial; color:inherit }
    html.fo-inr .fo-face .fo-amount {font-size:8.6cqw}
    html.fo-inr :is(.fo-tab,#quickSizes button) {font-size:clamp(9px,2.35vw,13px);padding-inline:2px}
    html.fo-inr .fo-metrics .fo-value {font-size:clamp(13px,3vw,19px)}
    html.fo-inr .plan-price {font-size:clamp(10px,2.65vw,14px)}
    html.fo-inr #quickSizes {width:min(100%,470px)}
    .portal #purchase > .fo-currency {grid-column:1/-1; margin:0}
    .portal #purchase:not(:has(#summary:not([hidden]))) > .fo-currency {display:none}
    html.fo-inr #total {font-size:clamp(23px,6vw,32px)}
  `;
  document.head.append(style);
  const format = new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
  const targets = '#quickSizes,#quickDeposit,#wallet,#comparison,#planRange,#ruleSize,#riskDaily,#riskOverall,#cards,#selection,.fo-preview,#options,#bill,#chosen,#limits,#appliedPrice,#orders,#orderSelect';
  const observer = new MutationObserver(records => {
    if (!(rupees || forced()) || !rate) return;
    if (records.some(record => record.target.closest(targets))) update();
  });
  function update() {
    observer.disconnect();
    const enabled = Boolean((rupees || forced()) && rate);
    document.documentElement.classList.toggle('inr-loading',forced() && !rate);
    document.documentElement.classList.toggle('fo-inr',enabled);
    for (const {button, note} of controls) {
      button.hidden = forced();
      button.setAttribute('aria-checked',String(enabled));
      note.textContent = enabled ? '$1 = ₹' + rate + ' · Frankfurter ' + rateDate + (locked ? ' · locked' : ' · estimate') : forced() ? 'Loading INR…' : '';
    }
    for (const root of document.querySelectorAll(targets)) {
      const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement.closest('.fo-currency')) continue;
        const source = originals.get(node) ?? node.data;
        if (!source.includes('$') && !source.includes('MT5   /   USD')) continue;
        originals.set(node,source);
        const label = enabled ? source.replace(/\$([0-9,]+(?:\.\d+)?)/g, (_, usd) =>
          '₹' + format.format(Math.round(Number(usd.replaceAll(',','')) * 100) * Math.round(rate * 100) / 10000))
          .replace('MT5   /   USD','MT5   /   INR') : source;
        if (node.data !== label) node.data = label;
      }
    }
    observer.observe(document.body,{childList:true,subtree:true});
  }
  async function load() {
    const version = ++revision;
    try {
      const res = await fetch('https://fundedone-payment-backend.onrender.com/rate',{signal:AbortSignal.timeout(45000)});
      const data = await res.json();
      if (version !== revision) return;
      if (!res.ok || data.mode !== "live" || !Number.isFinite(data.usdInr) || data.usdInr <= 0) throw Error();
      rate = data.usdInr;
      rateDate = data.rateDate;
      update();
    } catch {
      if (version !== revision) return;
      rupees = false;
      for (const control of controls) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'INR unavailable · Retry';
        retry.onclick = () => { rupees = true; load(); };
        control.note.replaceChildren(retry);
      }
    }
  }
  for (const host of hosts) {
    const bar = document.createElement('div');
    bar.className = 'fo-currency';
    bar.innerHTML = '<button type="button" role="switch" aria-label="Show prices in Indian rupees"><span>$ USD</span><span>₹ INR</span></button><output></output>';
    const button = bar.querySelector('button');
    const note = bar.querySelector('output');
    controls.push({button,note});
    button.onclick = () => {
      rupees = !rupees;
      try { localStorage.setItem('fo-currency', rupees ? 'INR' : 'USD'); } catch {}
      if (rupees && !rate) {
        note.textContent = 'Loading rate…';
        load();
      } else update();
    };
    if (host.id === 'purchase') host.querySelector('#chosen').before(bar);
    else host.before(bar);
  }
  function refresh() {
    revision++;
    locked = false;
    rate = null;
    update();
    if (rupees || forced()) load();
  }
  addEventListener('hashchange',refresh,true);
  addEventListener('clear-quote',() => { if (locked) refresh(); });
  addEventListener('locked-rate',({detail}) => {
    revision++;
    locked = true;
    rate = detail.usdInr;
    rateDate = detail.rateDate;
    update();
  });
  refresh();
})();
