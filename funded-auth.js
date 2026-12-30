'use strict';
const el = id => document.getElementById(id);
const statusText = el('status');
const plan = visitor.plan;
let auth, sdk;
if (plan) {
  el('selection').hidden = false;
  FundedOffer.bindExpiry(() => {
    const fee = FundedOffer.enabled() ? visitor.money(FundedOffer.price(plan).total) : 'Checking price…';
    el('selection').textContent = visitor.money(plan) + ' practice account · ' + fee;
  });
}

function pending(busy) {
  for (const id of ['google','submit','forgot']) el(id).disabled = busy;
}

async function route(user) {
  if (!user.emailVerified) await sdk.reload(user);
  if (!user.emailVerified) {
    await sdk.signOut(auth);
    statusText.textContent = 'Verify your email using the link in your inbox, then try again.';
    return;
  }
  const invite=new URLSearchParams(location.search).get('invite');
  if (/^[a-f0-9]{20}$/.test(invite)) return location.replace('funded-offer.html?id='+invite);
  statusText.textContent = 'Opening your profile…';
  const profile = await visitor.onboarding(user);
  if (auth.currentUser?.uid !== user.uid) return;
  const params = new URLSearchParams(location.search);
  const checkout = plan && params.get('from')==='offer';
  const pack = '&qty='+(Number(params.get('qty')) || 1)+'&resets='+(Number(params.get('resets')) || 0);
  const query = plan ? '?plan='+plan+(checkout?'&from=offer'+pack:'') : '';
  if (!profile.complete) {
    location.replace('funded-onboarding.html' + query);
  } else if (checkout) {
    location.replace(FundedOffer.linkFor(plan) + pack + '&resume=1');
  } else {
    location.replace('funded-dashboard.html' + query);
  }
}

async function run(action) {
  pending(true);
  statusText.textContent = '';
  try {
    await action();
  } catch (error) {
    const errors = {
      'auth/popup-blocked':'Allow pop-ups for FundedOne and try again.',
      'auth/popup-closed-by-user':'Google sign-in closed. Try again when ready.',
      'auth/invalid-credential':'Check your email and password or reset your password.',
      'auth/too-many-requests':'Too many attempts. Please try later.'
    };
    statusText.textContent = errors[error.code] || (auth ? 'Could not connect. Check your connection and try again.' : 'Sign-in unavailable. Reload the page to reconnect.');
  } finally {
    pending(!auth);
  }
}

el('google').onclick = () => run(async () => {
  const result = await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider());
  await route(result.user);
});
el('auth').onsubmit = event => {
  event.preventDefault();
  run(async () => {
    const result = await sdk.signInWithEmailAndPassword(auth,el('email').value.trim(),el('password').value);
    await route(result.user);
  });
};
el('forgot').onclick = () => run(async () => {
  if (!el('email').reportValidity()) return;
  await sdk.sendPasswordResetEmail(auth,el('email').value.trim());
  statusText.textContent = 'If registered, check your inbox for a reset link.';
});

run(async () => {
  fetch('https://fundedone-payment-backend.onrender.com/health',{credentials:'omit',cache:'no-store'}).catch(()=>{});
  ({auth,sdk} = await visitor.connect({authOnly:true}));
  await auth.authStateReady();
  if (auth.currentUser) await route(auth.currentUser);
});
