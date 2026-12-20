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

;(() => {
  const about = document.querySelector('.homeAbout')
  if (!about || !('IntersectionObserver' in window)) return
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches) return
  const counts = Array.from(about.querySelectorAll('[data-count]'))
    .map(node => ({node, value: Number(node.dataset.count)}))
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    const start = performance.now()
    function tick(now) {
      const time = motion.matches ? 1 : Math.min(1, (now - start) / 1050)
      const progress = 1 - Math.pow(1 - time, 3)
      for (const {node, value} of counts) {
        const base = value > 1000 ? 2000 : 0
        node.textContent = String(Math.round(base + (value - base) * progress))
      }
      if (time < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, {threshold: .23})
  observer.observe(about)
})();

;(() => {
  const rail = document.querySelector('.homePressRail')
  if (!rail) return

  const list = rail.querySelector('.homePressList')
  const original = Array.from(list.children)
  const controls = rail.querySelector('.homePressControls')
  const previous = controls.querySelector('[data-press-direction="-1"]')
  const next = controls.querySelector('[data-press-direction="1"]')
  const toggle = controls.querySelector('[data-press-toggle]')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width: 600px)')
  let duplicates = []
  let cards = []
  let halfWidth = 0
  let cycle = 0
  let position = 0
  let lastFrame = 0
  let frame = null
  let resumeTimer
  let paused = false
  let hovering = false
  let focused = false
  let interacting = false
  let visible = !('IntersectionObserver' in window)

  function updateArrows() {
    previous.disabled = list.scrollLeft < 2
    next.disabled = list.scrollLeft >= list.scrollWidth - list.clientWidth - 2
  }

  function drawPerspective() {
    if (reducedMotion.matches || !halfWidth) return
    const center = list.scrollLeft + halfWidth
    for (const { face, midpoint } of cards) {
      const offset = (midpoint - center) / halfWidth
      if (Math.abs(offset) > 1.5) continue
      const side = Math.max(-1, Math.min(1, offset))
      const depth = Math.pow(Math.abs(side), 1.55)
      const tilt = narrow.matches ? 16 : 27
      const lift = narrow.matches ? 15 : 25
      face.style.setProperty('--press-tilt', (-side * tilt).toFixed(2) + 'deg')
      face.style.setProperty('--press-depth', (0.91 + depth * 0.25).toFixed(3))
      face.style.setProperty('--press-lift', ((1 - depth) * lift - 6).toFixed(2) + 'px')
    }
  }

  function tick(now) {
    frame = null
    const speed = narrow.matches ? 26 : 32
    if (lastFrame) position += speed * Math.min(40, now - lastFrame) / 1000
    lastFrame = now
    // The second set starts at the same visual position as the first.
    if (position >= cycle) position %= cycle
    list.scrollLeft = position
    frame = requestAnimationFrame(tick)
  }

  function sync() {
    const playing = cycle > 0 && visible && !document.hidden && !paused &&
      !reducedMotion.matches && !hovering && !focused && !interacting
    if (!playing && frame !== null) {
      cancelAnimationFrame(frame)
      frame = null
    }
    if (playing && frame === null) {
      position = list.scrollLeft
      lastFrame = 0
      frame = requestAnimationFrame(tick)
    }
  }

  function measure() {
    cycle = duplicates.length ? duplicates[0].offsetLeft - original[0].offsetLeft : 0
    halfWidth = list.clientWidth / 2
    cards = [...original, ...duplicates].map(card => ({
      face: card.firstElementChild,
      midpoint: card.offsetLeft + card.offsetWidth / 2
    }))
    drawPerspective()
    updateArrows()
    sync()
  }

  function setMotion() {
    if (reducedMotion.matches) {
      const offset = cycle ? list.scrollLeft % cycle : list.scrollLeft
      duplicates.forEach(card => card.remove())
      duplicates = []
      list.classList.remove('homePressLoop')
      list.scrollLeft = offset
    } else if (!duplicates.length) {
      duplicates = original.map(card => {
        const duplicate = card.cloneNode(true)
        duplicate.setAttribute('aria-hidden', 'true')
        duplicate.querySelector('a').tabIndex = -1
        return duplicate
      })
      list.append(...duplicates)
      list.classList.add('homePressLoop')
    }
    toggle.hidden = reducedMotion.matches
    measure()
  }

  function hold() {
    clearTimeout(resumeTimer)
    interacting = true
    sync()
  }

  function release() {
    clearTimeout(resumeTimer)
    resumeTimer = setTimeout(() => {
      interacting = false
      sync()
    }, 1900)
  }

  for (const button of [previous, next]) {
    button.addEventListener('click', () => {
      hold()
      const cardWidth = original[0].getBoundingClientRect().width
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0
      const step = Math.max(1, Math.floor(list.clientWidth / (cardWidth + gap)))
      list.scrollBy({
        left: Number(button.dataset.pressDirection) * step * (cardWidth + gap),
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      })
      release()
    })
  }
  toggle.addEventListener('click', () => {
    paused = !paused
    toggle.setAttribute('aria-label', paused ? 'Play press release scrolling' : 'Pause press release scrolling')
    toggle.firstElementChild.textContent = paused ? '▶' : 'Ⅱ'
    sync()
  })

  list.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') { hovering = true; sync() }
  })
  list.addEventListener('pointerleave', () => { hovering = false; sync() })
  list.addEventListener('focusin', () => { focused = true; sync() })
  list.addEventListener('focusout', event => { focused = list.contains(event.relatedTarget); sync() })
  list.addEventListener('touchstart', hold, { passive: true })
  list.addEventListener('touchend', release, { passive: true })
  list.addEventListener('touchcancel', release, { passive: true })
  list.addEventListener('wheel', event => {
    if (event.deltaX || event.shiftKey) { hold(); release() }
  }, { passive: true })
  list.addEventListener('scroll', () => { drawPerspective(); updateArrows() }, { passive: true })
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('resize', measure)
  reducedMotion.addEventListener('change', setMotion)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    }).observe(list)
  }
  controls.hidden = false
  setMotion()
})()
