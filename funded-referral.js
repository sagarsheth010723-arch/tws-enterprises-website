(() => {
  const code = new URLSearchParams(location.search).get('ref')?.toUpperCase();
  if (!/^FO[A-F0-9]{12}$/.test(code)) return;
  try {
    const key = 'fo:partner';
    const existing = JSON.parse(localStorage.getItem(key) || 'null');
    if (existing?.expires > Date.now() && existing.code !== code) return;
    const record = existing?.expires > Date.now() ? existing : {
      code,device:crypto.randomUUID(),expires:Date.now()+30*86400000
    };
    localStorage.setItem(key,JSON.stringify(record));
    const notice=document.createElement('div');
    notice.style.cssText='font-size:13px;margin-top:14px;line-height:1.5;max-width:480px';
    notice.textContent='Partner referral · This browser remembers your referral for 30 days. Your partner can see masked signup details, city, state and eligible purchases. ';
    const clear=document.createElement('button');
    clear.style.cssText='color:inherit;text-decoration:underline;background:none;border:0;cursor:pointer';
    clear.textContent='Remove before signup';
    clear.onclick=()=>{localStorage.removeItem(key);notice.remove();history.replaceState(null,"",location.pathname+location.hash)};
    notice.append(clear);
    document.querySelector('.hero .actions')?.after(notice);
    fetch('https://fundedone-payment-backend.onrender.com/partner-visit',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record),keepalive:true
    }).then(async response=>{
      if(response.ok && !(await response.json()).valid){
        if(JSON.parse(localStorage.getItem(key))?.device===record.device)localStorage.removeItem(key);
        notice.remove();
      }
    }).catch(()=>{}); // The server validates again when onboarding starts.
  } catch { /* Storage may be unavailable in private browsing. */ }
})();
