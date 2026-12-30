'use strict';

(() => {
  const sections = document.querySelectorAll('[data-campaign]');
  if (!sections.length) return;
  const ribbon = document.getElementById('ribbonTime');
  let timer;

  function countdown() {
    const seconds = Math.ceil((FundedOffer.end - FundedOffer.now()) / 1000);
    if (seconds <= 0 || document.hidden) return;
    const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60, seconds % 60];
    const [d,h,m,s] = units.map(n => String(n).padStart(2,'0'));
    ribbon.textContent = d + 'd  ' + h + 'h  ' + m + 'm  ' + s + 's';
    timer = setTimeout(countdown, 1000);
  }

  FundedOffer.bindExpiry(active => {
    document.documentElement.toggleAttribute('data-new-year', active);
    for (const section of sections) section.hidden = !active;
    clearTimeout(timer);
    if (active && ribbon) countdown();
  });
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
