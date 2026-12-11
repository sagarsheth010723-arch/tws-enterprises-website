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
    size.setAttribute('aria-invalid', String(!validSize))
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
