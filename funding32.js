(() => {
  const calculator = document.getElementById('fundCalc')
  const lossInput = document.getElementById('loss28')
  const output = document.getElementById('status28')
  const money = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2})
  const size = document.getElementById('size29')
  const summary = document.getElementById('summary29')
  const tiers = calculator.querySelectorAll('input[name=tier]')
  function refresh() {
    const value = size.value.trim().replace(/^₹\s*/, '')
    const parsed = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/.test(value)
    const account = parsed ? Number(value.replaceAll(',', '')) : NaN
    const limitPaise = account * 20
    const validSize = Number.isSafeInteger(limitPaise) && account >= 50000
    for (const tier of tiers) tier.checked = validSize && Number(tier.dataset.size) === account
    const tier = Array.from(tiers).find(item => item.checked)
    document.getElementById('planName').textContent = validSize ? (tier?.value || 'Custom estimate') : 'Choose an account size'
    const amount = validSize ? '₹' + money.format(account) : '—'
    const limit = validSize ? '₹' + money.format(limitPaise / 100) : '—'
    document.getElementById('capital30').textContent = amount
    document.getElementById('deposit30').textContent = limit
    document.getElementById('limit30').textContent = limit
    const contact = document.getElementById('requestSlot')
    contact.hidden = !validSize
    contact.href = 'https://wa.me/919833344392?text=' + encodeURIComponent('Hello TWS, please confirm slot availability and payment details for ' + (tier?.value || 'a custom account estimate') + ' with account size ' + amount + ' and security deposit ' + limit + '.')
    size.setAttribute('aria-invalid', String(!validSize))
    summary.classList.toggle('sr30', validSize)
    if (!validSize) {
      summary.textContent = 'Enter a valid account size of ₹50,000 or more in whole rupees.'
      output.textContent = ''
      output.dataset.state = 'empty'
      return
    }
    const threshold = '₹' + money.format(limitPaise / 100)
    summary.textContent = 'Account size ₹' + money.format(account) + ' · Security deposit ' + threshold + ' · Lock-in loss ' + threshold
    const raw = lossInput.value.trim().replace(/^₹\s*/, '')
    const valid = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/.test(raw)
    const [whole, fraction = ''] = raw.replaceAll(',', '').split('.')
    const paise = valid ? Number(whole + fraction.padEnd(2, '0')) : NaN
    const usable = Number.isSafeInteger(paise)
    lossInput.setAttribute('aria-invalid', String(Boolean(raw) && !usable))
    if (!usable) {
      output.dataset.state = 'empty'
      output.textContent = 'Enter a non-negative loss amount in rupees, with up to two decimal places.'
      return
    }
    const locked = paise >= limitPaise
    output.dataset.state = locked ? 'locked' : 'below'
    output.textContent = 'Account preview' + (locked
      ? ' · Lock-in mode. Trade execution is blocked. Pay the full outstanding loss of ₹' + money.format(paise / 100) + ' before trading can resume.'
      : ' · Below the lock-in limit. A further loss of ₹' + money.format((limitPaise - paise) / 100) + ' would trigger lock-in.')
  }
  lossInput.addEventListener('input', refresh)
  size.addEventListener('input', refresh)
  for (const tier of tiers) tier.addEventListener('change', () => {
    size.value = money.format(Number(tier.dataset.size))
    refresh()
  })
  refresh()
})()

;(() => {
  const film = document.getElementById('marketFilm')
  const toggle = document.getElementById('filmToggle')
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  toggle.hidden = false
  const label = () => { toggle.textContent = film.paused ? 'Play video' : 'Pause video' }
  label()
  film.addEventListener('error', () => { toggle.hidden = true })
  film.addEventListener('play', label)
  film.addEventListener('pause', label)
  toggle.onclick = () => film.paused ? film.play().catch(label) : film.pause()
  if (!preference.matches) film.play().catch(label)
  preference.addEventListener('change', () => { if (preference.matches) film.pause() })
})()

;(() => {
  const cards = Array.from(document.querySelectorAll('.case31'))
  const controls = document.querySelector('.arrows31')
  let selected = 0
  function show(index) {
    selected = (index + cards.length) % cards.length
    cards.forEach((card, i) => { card.hidden = i !== selected })
  }
  show(0)
  controls.hidden = false
  controls.parentElement.setAttribute('aria-live','polite')
  controls.children[0].onclick = () => show(selected - 1)
  controls.children[1].onclick = () => show(selected + 1)
})()
