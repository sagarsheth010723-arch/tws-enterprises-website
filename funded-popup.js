(() => {
  let shown = false;

  const offer = document.createElement('dialog');
  offer.id = 'newYear';
  offer.setAttribute('aria-labelledby', 'offerTitle');
  offer.setAttribute('aria-describedby', 'offerDetails');
  offer.innerHTML = `
    <div class="promo-panel">
      <button type="button" aria-label="Close offer" autofocus>×</button>
      <div class="promo-art">
        <img class="promo-bull" src="fo-bull-960.webp" alt="" fetchpriority="high">
        <img class="promo-logo" src="fo-brand-720.webp" alt="FundedOne">
        <div class="promo-event">Founding 100</div>
        <h2 id="offerTitle"><span>$49</span></h2>
        <p id="offerDetails">Starting fee · First 100 members</p>
        <p class="promo-plans">MT5 accounts from <strong>$10,000 to $500,000</strong></p>
      </div>
      <ul class="promo-perks">
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-13h-8z"/></svg>
          <div>No evaluation<small>Direct funding model</small></div>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>
          <div>No challenges<small>No profit targets</small></div>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/></svg>
          <div>Weekly settlements<small>Profit &amp; loss every Saturday</small></div>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v17h18M6 15l5-5 4 3 6-8m-6 0h6v6"/></svg>
          <div>100% profit share<small>Eligible net profits after review</small></div>
        </li>
      </ul>
      <div class="promo-action">
        <div class="promo-deadline">
          <div>Ends 31 Dec 2026 · 11:59 PM IST</div>
          <div class="promo-clock" aria-hidden="true"></div>
        </div>
        <a data-offer href="funded-payment.html">Choose your plan <span aria-hidden="true">→</span></a>
      </div>
      <div class="promo-note">Discount applied automatically at checkout.</div>
    </div>`;

  document.body.append(offer);
  const clock = offer.querySelector('.promo-clock');
  let timer;
  function tick() {
    const seconds = Math.ceil((FundedOffer.end - FundedOffer.now()) / 1000);
    if (seconds <= 0) return offer.close();
    const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60, seconds % 60];
    clock.textContent = values.map((value, i) =>
      String(value).padStart(2, '0') + 'dhms'[i]).join('  ');
  }
  function show() {
    if (!FundedOffer.active() || offer.open) return;
    offer.querySelector('a').href = document.querySelector('.mini-offer')?.href || 'funded-payment.html';
    offer.showModal();
    document.dispatchEvent(new Event('funded-offer-visibility'));
    tick();
    clearInterval(timer);
    timer = setInterval(tick, 1000);
  }

  offer.querySelector('button').onclick = () => offer.close();
  offer.onclick = event => { if (event.target === offer) offer.close(); };
  offer.onclose = () => {
    clearInterval(timer);
    document.dispatchEvent(new Event('funded-offer-visibility'));
  };
  FundedOffer.bindExpiry(active => { if (!active) offer.close(); else if (!shown) { shown=true; show(); } });
  addEventListener('pageshow', event => { if (event.persisted) show(); });
})();
