(async () => {
  const key = 'fo:partner';
  const requested = new URLSearchParams(location.search).get('ref')?.toUpperCase();
  const valid = code => /^FO[A-F0-9]{12}$/.test(code);
  const box = document.getElementById('invitation');
  const status = document.getElementById('inviteStatus');
  function warning(message) {
    box.hidden = false;
    box.querySelector('span').hidden = true;
    document.getElementById('partnerCode').textContent = '';
    status.textContent = message;
  }
  let record;
  try {
    const raw = localStorage.getItem(key);
    try { record = JSON.parse(raw); } catch { localStorage.removeItem(key); }
    if (!(record?.expires > Date.now() && valid(record.code))) {
      localStorage.removeItem(key);
      if (!valid(requested)) {
        if (requested) warning('Invalid referral link. Ask the partner for a new link.');
        return;
      }
      record = {code:requested, device:crypto.randomUUID(), expires:Date.now()+30*86400000};
      localStorage.setItem(key, JSON.stringify(record));
    }
  } catch {
    if (requested) warning('Enable browser storage and reopen the link to save your referral.');
    return;
  }
  box.hidden = false;
  document.getElementById('partnerCode').textContent = record.code;
  const prior = requested && requested !== record.code;
  status.textContent = (prior ? 'Your first referral still applies. ' : '') +
    'Saved for 30 days. Your partner can see masked signup details, city, state and eligible purchases.';
  try {
    const response = await fetch('https://fundedone-payment-backend.onrender.com/partner-visit', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(record), keepalive:true
    });
    if (!response.ok) throw Error('Visit unavailable');
    if ((await response.json()).valid === false) {
      if (JSON.parse(localStorage.getItem(key))?.device === record.device) localStorage.removeItem(key);
      warning(prior ? 'Previous referral expired. Reload to check this link.' : 'Referral unavailable. Ask your partner for a valid link.');
    }
  } catch {
    status.textContent += ' Verification pending. Reload to retry.';
  }
})();
