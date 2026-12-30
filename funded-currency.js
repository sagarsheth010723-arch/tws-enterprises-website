'use strict';

(() => {
  // Keep USD values intact. Render a second line for INR without rewriting the source text.
  const targets = '.localPrice,#receiptAmount,#summitValue,.fo-amount,.fo-limit:first-child .fo-value,.plan-price,#quickDeposit,#selection,#comparison td:nth-child(-n+2),#bill strong,#netUsd,#savedUsd';
  const preferred=document.getElementById('preferredPlan');
  const hosts = document.querySelectorAll('#wallet,#options,#cards,#selection,#chosen,#preferredPlan');
  const format = new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
  let reference, locked, loading;
  const notes=[];
  for (const host of hosts) {
    const note=document.createElement('div');
    note.className='fo-rate';
    host.before(note);
    notes.push({host,note});
  }
  const observer=new MutationObserver(records=>{
    if (records.some(record=>record.target.closest?.(targets) ||
        [...record.addedNodes].some(node=>node.matches?.(targets+",#preferredPlan option") || node.querySelector?.(targets)))) update();
  });
  function update() {
    observer.disconnect();
    const fx=locked || reference;
    for (const {host,note} of notes) {
      note.hidden=host.hidden;
      note.textContent=fx ? '$1 = ₹'+fx.usdInr+' · '+fx.rateDate+(locked?' · Locked':' · Estimated INR') :
        loading ? 'Loading INR…' : 'INR unavailable · ';
      if (!fx && !loading) {
        const button=document.createElement('button');
        button.type='button';
        button.textContent='Retry';
        button.onclick=load;
        note.append(button);
      }
    }
    if (preferred && fx) {
      for (const option of preferred.options) {
        if (!option.value) continue;
        const size=Number(option.value);
        option.textContent=FundedOffer.plans.get(size).name+' · '+visitor.money(size)+' · ₹'+
          format.format(size*Math.round(fx.usdInr*100)/100);
      }
    }
    for (const target of document.querySelectorAll(targets)) {
      const values=Array.from(target.textContent.matchAll(/\$([\d,]+(?:\.\d+)?)/g));
      if (!values.length || !fx) {
        target.removeAttribute('data-inr');
        continue;
      }
      const paise=Math.round(fx.usdInr*100);
      target.dataset.inr=values.map(([,value])=>{
        const cents=Math.round(Number(value.replaceAll(',',''))*100);
        return '₹'+format.format(Math.round(cents*paise/100)/100);
      }).join(' · ');
    }
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  async function load() {
    if (loading) return;
    loading=true;
    update();
    try {
      const response=await fetch('https://fundedone-payment-backend.onrender.com/rate',
        {signal:AbortSignal.timeout(90000),cache:'no-store'});
      const fx=await response.json();
      if (!response.ok || fx.mode!=='live' || !Number.isFinite(fx.usdInr) || fx.usdInr<=0) throw Error();
      reference=fx;
    } catch { reference=null; }
    loading=false;
    update();
  }
  function clear() {
    locked=null;
    update();
  }
  addEventListener('hashchange',clear,true);
  addEventListener('clear-quote',clear);
  addEventListener('locked-rate',({detail})=>{locked=detail;update();});
  load();
  setInterval(()=>{ if (!document.hidden && !locked) load(); },900000);
})();
