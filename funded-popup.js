(() => {
  let shown = false;

  const offer = document.createElement('dialog');
  offer.id = 'newYear';
  offer.setAttribute('aria-labelledby', 'offerTitle');
  offer.setAttribute('aria-describedby', 'offerDetails');
  offer.innerHTML = `
    <div class="launch-pass">
      <button type="button" aria-label="Close offer" autofocus>×</button>
      <img src="fo-brand-720.webp" width="154" alt="FundedOne">
      <div class="pass-art" aria-hidden="true">
        <div class="pass-foil">
          <div class="pass-price"><span>Founding 100</span><b>$99</b><span>Starting fee</span></div>
          <div class="pass-stub"><i></i></div>
        </div>
      </div>
      <h2 id="offerTitle">Practice plans from <em>$99</em></h2>
      <p id="offerDetails">$10,000 to $500,000 virtual accounts · First 100 paid members</p>
      <div class="pass-end">Ends 31 Dec 2026, 11:59 PM IST or when all spots sell out</div>
      <div class="promo-clock" role="timer" aria-label="Time remaining"></div>
      <a href="#accounts">Explore plans &amp; rules <span aria-hidden="true">→</span></a>
      <small>Powered by TWS Enterprises Pvt. Ltd. · Trading involves risk. T&amp;C apply.</small>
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
    if (location.hash && location.hash!=='#overview') return;
    offer.showModal();
    document.dispatchEvent(new Event('funded-offer-visibility'));
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    tick();
  }

  offer.querySelector('a').onclick = () => offer.close();
  offer.querySelector('button').onclick = () => offer.close();
  offer.onclick = event => { if (event.target === offer) offer.close(); };
  offer.onclose = () => {
    clearInterval(timer);
    document.dispatchEvent(new Event('funded-offer-visibility'));
  };
  FundedOffer.bindExpiry(active => { if (!active) offer.close(); else if (!shown) { shown=true; show(); } });
  addEventListener('pageshow', event => { if (event.persisted) show(); });
})();
