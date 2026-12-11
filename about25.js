if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('seen25')
      observer.unobserve(entry.target)
    }
  }, { threshold: 0.1 })
  document.querySelectorAll('.journal25 .reveal25').forEach(node => observer.observe(node))
}
