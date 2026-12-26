'use strict';

const FundedOffer = (() => {
  // Valid through the entire final day in India, wherever the visitor is located.
  const end = Date.parse('2027-01-02T00:00:00+05:30');
  const dialog = document.getElementById('newYear');
  const ribbon = document.getElementById('ribbonTime');
  const digits = dialog?.querySelectorAll('time b');
  const sections = document.querySelectorAll('[data-campaign]');
  let timer;

  function linkFor(amount) {
    const plan = amount ? ' for the $' + amount.toLocaleString('en-US') + ' account' : '';
    const question = 'Please confirm the FundedOne 30% New Year offer' + plan +
      ' and the final amount payable. Offer valid through 1 January 2027.';
    return 'https://wa.me/919833344392?text=' + encodeURIComponent(question);
  }

  function update() {
    clearTimeout(timer);
    const remaining = end - Date.now();
    const active = remaining > 0;
    document.documentElement.toggleAttribute('data-new-year', active);
    for (const section of sections) section.hidden = !active;
    if (!active) {
      if (dialog?.open) dialog.close();
      return;
    }
    if (dialog?.open || ribbon) {
      const seconds = Math.ceil(remaining / 1000);
      const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60, seconds % 60];
      if (ribbon) {
        const [days,hours,minutes,secondsLeft] = units.map(n => String(n).padStart(2,'0'));
        ribbon.textContent = days + 'd  ' + hours + 'h  ' + minutes + 'm  ' + secondsLeft + 's';
      }
      digits.forEach((digit, i) => {
        const next = String(units[i]).padStart(2, '0');
        if (digit.textContent !== next) digit.textContent = next;
      });
    }
    timer = setTimeout(update, Math.min(remaining, dialog?.open || ribbon ? 1000 : 60000));
  }

  if (sections.length) {
    for (const link of document.querySelectorAll('[data-offer-chat]')) {
      link.href = linkFor(Number(document.querySelector('.fo-wallet')?.dataset.amount));
    }
    addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
    document.addEventListener('click', event => {
      if (event.target.closest('[data-offer-chat]') && Date.now() >= end) {
        event.preventDefault();
        update();
      }
    });
    if (dialog) {
      function open() {
        if (Date.now() < end && !dialog.open) dialog.showModal();
        update();
      }
      for (const button of document.querySelectorAll('[data-new-year-open]')) button.onclick = open;
      dialog.querySelector('.dismiss').onclick = () => dialog.close();
      dialog.querySelector('.explore').onclick = () => dialog.close();
      dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
      dialog.onclose = update;

    }
    update();
  }
  return {linkFor};
})();

(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  for (const panel of document.querySelectorAll('[data-glass]')) {
    panel.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduce.matches || root.hasAttribute('data-paused')) return;
      const box = panel.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      panel.style.setProperty('--hot-x', x * 100 + '%');
      panel.style.setProperty('--hot-y', y * 100 + '%');
      panel.style.setProperty('--turn', (x - .5) * 16 + 'deg');
      panel.style.setProperty('--lean', (.5 - y) * 12 + 'deg');
    });
    panel.addEventListener('pointerleave', () => {
      for (const key of ['--hot-x','--hot-y','--turn','--lean']) panel.style.removeProperty(key);
    });
  }
  const book = document.getElementById('index');
  if (book && document.body.classList.contains('rulebook')) {
    const toggle = document.getElementById('chapters');
    const compact = matchMedia('(max-width: 780px)');
    function showMenu(open) {
      toggle.setAttribute('aria-expanded', String(open));
      book.hidden = !open;
    }
    toggle.onclick = () => showMenu(book.hidden);
    book.addEventListener('click', event => {
      if (compact.matches && event.target.closest('a')) showMenu(false);
    });
    compact.onchange = () => showMenu(!compact.matches);
    showMenu(!compact.matches);
    function progress() {
      const length = document.documentElement.scrollHeight - innerHeight;
      root.style.setProperty('--read', length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 0);
    }
    addEventListener('scroll', progress, {passive:true});
    addEventListener('resize', progress);
    progress();
  }

  // Respect the theme chosen on the main site in the portal, sign-in pages and rules.
  const modeButton = document.querySelector('[data-mode]');
  if (modeButton) {
    let light = false;
    try { light = localStorage.getItem('fo-theme') === 'light'; } catch {}
    function sync() {
      root.classList.toggle('day', light);
      modeButton.textContent = light ? '☾' : '☼';
      modeButton.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    }
    modeButton.onclick = () => {
      light = !light;
      sync();
      try { localStorage.setItem('fo-theme', light ? 'light' : 'dark'); } catch {}
    };
    sync();
  }
})();
