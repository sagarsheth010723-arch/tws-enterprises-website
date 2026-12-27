const visitor = (() => {
  const firebaseConfig = {apiKey: "AIzaSyAUNY96TyRgnscsQx8c5LCctewubUE9A3o", authDomain: "fundedone-5f605.firebaseapp.com", projectId: "fundedone-5f605", appId: "1:338175767732:web:0c5ebef4db99b4768fd3e1"};
  const amounts = [5000, 10000, 25000, 40000];
  const requested = Number(new URLSearchParams(location.search).get('plan'));
  const money = amount => '$' + amount.toLocaleString('en-US', {minimumFractionDigits:Number.isInteger(amount) ? 0 : 2, maximumFractionDigits:2});
  const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
  async function connect() {
    const base = 'https://www.gstatic.com/firebasejs/11.10.0/';
    const [app, sdk] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')]);
    const auth = sdk.getAuth(app.initializeApp(firebaseConfig, 'funded-visitors'));
    const fs = await import(base + 'firebase-firestore.js');
    return {auth, sdk, fs, db:fs.getFirestore(auth.app)};
  }
  return {amounts, money, plan: amounts.includes(requested) ? requested : null, configured, connect};
})();
