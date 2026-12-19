(() => {
  const carousel = document.querySelector('.wideHero')
  if (!carousel) return
  const slides = Array.from(carousel.querySelectorAll('.heroSlide'))
  const controls = carousel.querySelector('.heroControls')
  const rotate = carousel.querySelector('[data-rotate]')
  const dots = Array.from(carousel.querySelectorAll('[data-position]'))
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let index = 0
  let timer
  let rotating = !motion.matches
  let zoomPaused = false
  let hovering = false
  let focused = false
  function show(next) {
    index = (next + slides.length) % slides.length
    slides.forEach((slide, i) => { slide.hidden = i !== index })
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
  }
  function sync() {
    clearTimeout(timer)
    const moving = rotating && !hovering && !focused && !document.hidden
    carousel.dataset.paused = String(zoomPaused)
    rotate.setAttribute('aria-label', rotating ? 'Pause slideshow' : 'Play slideshow')
    rotate.firstElementChild.textContent = rotating ? 'Ⅱ' : '▶'
    if (moving) timer = setTimeout(() => { show(index + 1); sync() }, 8000)
  }
  function select(next) {
    rotating = false
    show(next)
    sync()
  }
  for (const button of carousel.querySelectorAll('[data-direction]')) {
    button.addEventListener('click', () => select(index + Number(button.dataset.direction)))
  }
  dots.forEach((dot, i) => dot.addEventListener('click', () => select(i)))
  rotate.addEventListener('click', () => { rotating = !rotating; zoomPaused = !rotating; sync() })
  carousel.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') { hovering = true; sync() } })
  carousel.addEventListener('pointerleave', () => { hovering = false; sync() })
  carousel.addEventListener('focusin', () => { focused = true; sync() })
  carousel.addEventListener('focusout', event => { focused = carousel.contains(event.relatedTarget); sync() })
  carousel.addEventListener('keydown', event => {
    if (!controls.contains(event.target) || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    select(index + (event.key === 'ArrowLeft' ? -1 : 1))
  })
  document.addEventListener('visibilitychange', sync)
  motion.addEventListener('change', () => { if (motion.matches) { rotating = false; sync() } })
  controls.hidden = false
  show(0)
  sync()
})()
