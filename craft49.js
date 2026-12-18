(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.featureGrid49 > article, .serviceLinks49, .identity47, .contact49, .workHero43, .serviceHero43');
  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('visible49');
      reveal.unobserve(target);
    }
  }, {threshold: 0.08});
  targets.forEach(target => reveal.observe(target));
})();

(() => {
  const hero = document.querySelector('.hero49');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!hero || motion.matches) return;
  let pending = false;
  function paint() {
    pending = false;
    const bounds = hero.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, -bounds.top / bounds.height));
    hero.style.setProperty('--depth49', motion.matches ? '0px' : Math.round(50 * fraction) + 'px');
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(paint);
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
  schedule();
})();
