/* Homepage interaction layer. Original feeds, calendar, theme and PWA scripts stay intact. */
(() => {
  if (!document.body.classList.contains('home33')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = document.getElementById('nav');
  const menuButton = document.getElementById('menu');
  const syncMenu = () => {
    const open = nav.classList.contains('show');
    nav.inert = !open;
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  syncMenu();
  new MutationObserver(syncMenu).observe(nav, {attributes:true, attributeFilter:['class']});
  nav.addEventListener('focusout', e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== menuButton) menu(false);
  });
  const cards = [...document.querySelectorAll('.reveal33')];
  if ('IntersectionObserver' in window) {
    const hero = document.querySelector('.hero33');
    const heroObserver = new IntersectionObserver(([entry]) => hero.classList.toggle('offscreen33', !entry.isIntersecting));
    heroObserver.observe(hero);
  }
  if ('IntersectionObserver' in window && !reduce.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.remove('pending33'); observer.unobserve(entry.target);
      }
    }, {threshold:0,rootMargin:'0px 0px 35px 0px'});
    for (const card of cards) {
      if (card.getBoundingClientRect().top > innerHeight) { card.classList.add('pending33'); observer.observe(card); }
    }
    reduce.addEventListener?.('change', e => {
      if (e.matches) { observer.disconnect(); cards.forEach(c=>c.classList.remove('pending33')); }
    });
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce.matches) {
    for (const card of document.querySelectorAll('.service33')) {
      let frame = 0, x = 0, y = 0;
      card.addEventListener('pointermove', e => {
        if (reduce.matches) return;
        x=e.clientX; y=e.clientY;
        if (!frame) frame=requestAnimationFrame(()=>{
          const r=card.getBoundingClientRect();
          card.style.setProperty('--mx',`${(x-r.left)/r.width*100}%`);
          card.style.setProperty('--my',`${(y-r.top)/r.height*100}%`);
          frame=0;
        });
      }, {passive:true});
    }
  }
})();
