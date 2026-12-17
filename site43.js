(() => {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sections = document.querySelectorAll('.launch43 > a, .market43, .workHero43, .serviceRail43, .company43, .bookBoard43, .fundedBoard43 > section');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arrive43');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.12});
  sections.forEach(section => observer.observe(section));
})();
