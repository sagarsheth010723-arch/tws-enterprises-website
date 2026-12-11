const servicePage = document.querySelector('.service26')
if (servicePage && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('arrive26')
        observer.unobserve(entry.target)
      }
    }
  }, {threshold: 0.12})
  servicePage.querySelectorAll('.topics li, .item23').forEach(card => observer.observe(card))
}
