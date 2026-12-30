const visitor = (() => {
  const firebaseConfig = {apiKey: "AIzaSyAUNY96TyRgnscsQx8c5LCctewubUE9A3o", authDomain: "fundedone-5f605.firebaseapp.com", projectId: "fundedone-5f605", appId: "1:338175767732:web:0c5ebef4db99b4768fd3e1"};
  const amounts = [10000, 25000, 50000, 100000, 250000, 500000];
  const requested = Number(new URLSearchParams(location.search).get('plan'));
  const money = amount => '$' + amount.toLocaleString('en-US', {minimumFractionDigits:Number.isInteger(amount) ? 0 : 2, maximumFractionDigits:2});
  const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
  async function connect({authOnly = false, appName = 'funded-visitors'} = {}) {
    const base = 'https://www.gstatic.com/firebasejs/11.10.0/';
    const identity = Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')])
      .then(([app, sdk]) => ({
        auth: sdk.getAuth(app.initializeApp(firebaseConfig, appName)),
        sdk
      }));
    if (authOnly) return identity;
    const [session, fs] = await Promise.all([identity, import(base + 'firebase-firestore.js')]);
    return {...session, fs, db:fs.getFirestore(session.auth.app)};
  }
  async function onboarding(user, answers) {
    let affiliateCode;
    try {
      const saved=JSON.parse(localStorage.getItem('fo:partner'));
      if(saved?.expires>Date.now()) affiliateCode=saved.code;
      else localStorage.removeItem('fo:partner');
    } catch {}
    const path = answers ? 'onboarding' : 'onboarding/status';
    const {response, data:result} = await FundedConnection.request(path, {
      method:'POST',
      headers:{Authorization:'Bearer ' + await user.getIdToken(), 'Content-Type':'application/json'},
      body:JSON.stringify({...answers,affiliateCode})
    }, answers ? undefined : () => {
      const status = document.querySelector('#loading, #paymentNote, #status');
      if (status && !status.hidden) status.textContent = 'Connecting to FundedOne… Startup may take about a minute.';
    });
    if (!response.ok) throw new Error(result.error || 'Unable to load profile');
    return result;
  }
  async function ready(user, plan) {
    const result = await onboarding(user);
    if (result.complete) return true;
    const fromPayment=location.pathname.endsWith('funded-payment.html');
    const query=plan ? '?plan='+plan : '';
    const params=new URLSearchParams(location.search);
    const pack=fromPayment?'&from=offer&qty='+(Number(params.get('qty')) || 1)+'&resets='+(Number(params.get('resets')) || 0):'';
    location.replace('funded-onboarding.html'+query+pack);
    return false;
  }
  return {onboarding, ready, amounts, money, plan: amounts.includes(requested) ? requested : null, configured, connect};
})();
