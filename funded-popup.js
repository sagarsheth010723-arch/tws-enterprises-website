(() => {
  if (!FundedOffer.active()) return;
  const offer = document.createElement('dialog');
  offer.id = 'newYear';
  offer.setAttribute('aria-labelledby','offerTitle');
  offer.innerHTML = `
    <style>
      #newYear{width:min(420px,92vw);padding:0;margin:auto;max-height:92dvh;overflow:auto;color:#f2fff9;background:radial-gradient(ellipse at 50% 13%,#13865e 0%,transparent 52%),#051c18;border:1px solid #80ffd95c;border-radius:28px;box-shadow:0 24px 100px #001e19aa;text-align:center;font:500 15px/1.5 Inter,Arial,sans-serif}
      #newYear::backdrop{background:#001610bb;backdrop-filter:blur(9px)}
      #newYear section{padding:26px 24px 28px;position:relative;overflow:hidden}
      #newYear button{position:absolute;right:12px;top:12px;z-index:2;border:1px solid #ffffff40;color:white;background:#00201966;cursor:pointer;border-radius:50%;width:36px;height:36px;font-size:23px;line-height:1}
      #newYear small{letter-spacing:.22em;color:#b4ffe1;font-size:11px;font-weight:700}
      #newYear img{width:100%;height:clamp(95px,23vh,198px);object-fit:contain;display:block;margin:10px auto;filter:drop-shadow(0 10px 24px #44ffa55e)}
      #newYear h2{font:800 clamp(46px,12vw,76px)/1 Inter,Arial;letter-spacing:-.07em;margin:0;color:#8affbc;background:linear-gradient(150deg,white,#57ffa2 70%);background-clip:text;-webkit-text-fill-color:transparent}
      #newYear p{margin:9px 0 22px;color:#e3fff1}
      #newYear a{display:block;padding:15px;background:#87ffb2;color:#041f14;font-weight:750;border-radius:15px;text-decoration:none;transition:transform .2s}
      #newYear a:hover{transform:translateY(-2px);background:#b4ffcd}
      #newYear footer{font:500 12px Inter,Arial;color:#b2cebf;margin:16px 0 0;padding:0;background:none}
      @media(prefers-reduced-motion:no-preference){
        #newYear[open]{animation:offerEntry .48s cubic-bezier(.2,.8,.2,1)}
        #newYear img{animation:giftFloat 3.6s ease-in-out infinite alternate}
      }
      @keyframes offerEntry{from{opacity:0;transform:translateY(24px) scale(.95)}}
      @keyframes giftFloat{to{transform:translateY(-7px) rotate(3deg)}}
    </style>
    <section>
      <button type="button" aria-label="Close offer">×</button>
      <small>NEW YEAR · 2027</small>
      <img src="funded-gift.webp" alt="">
      <h2 id="offerTitle">30% OFF</h2>
      <p>On the one-time fee for every plan.</p>
      <a href="funded-payment.html">Choose a plan &amp; save →</a>
      <footer>Applied automatically through 1 Jan 2027, IST</footer>
    </section>`;
  document.body.append(offer);
  offer.querySelector('button').onclick = () => offer.close();
  offer.onclick = event => { if (event.target === offer) offer.close(); };
  function show() {
    if (!FundedOffer.active() || offer.open) return;
    offer.querySelector('a').href = document.querySelector('.mini-offer')?.href || 'funded-payment.html';
    offer.showModal();
  }
  FundedOffer.bindExpiry(active => { if (!active) offer.close(); });
  addEventListener('pageshow',event => { if (event.persisted) show(); });
  show();
})();
