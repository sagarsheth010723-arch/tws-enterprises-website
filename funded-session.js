const visitor = (() => {
  const firebaseConfig = {};
  const amounts = [5000, 10000, 25000, 40000];
  const requested = Number(new URLSearchParams(location.search).get('plan'));
  const money = amount => '$' + amount.toLocaleString('en-US');
  const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
  async function connect() {
    const base = 'https://www.gstatic.com/firebasejs/13.5.1/';
    const [app, sdk] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')]);
    const auth = sdk.getAuth(app.initializeApp(firebaseConfig, 'funded-visitors'));
    return {auth, sdk};
  }
  return {amounts, money, plan: amounts.includes(requested) ? requested : null, configured, connect};
})();
