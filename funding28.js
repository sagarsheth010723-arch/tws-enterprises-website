(() => {
  const calculator = document.getElementById('fundCalc')
  const lossInput = document.getElementById('loss28')
  const output = document.getElementById('status28')
  const money = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2})
  function refresh() {
    const tier = calculator.querySelector('input[name=tier]:checked')
    const limitPaise = Number(tier.dataset.size) * 20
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
    output.textContent = tier.value + (locked
      ? ' · Lock-in mode. Trade execution is blocked. Pay the full outstanding loss of ₹' + money.format(paise / 100) + ' before trading can resume.'
      : ' · Below the lock-in limit. A further loss of ₹' + money.format((limitPaise - paise) / 100) + ' would trigger lock-in.')
  }
  lossInput.addEventListener('input', refresh)
  calculator.addEventListener('change', refresh)
  refresh()
})()
