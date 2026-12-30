const el = id => document.getElementById(id);
const signup = document.body.classList.contains('signup');
const email = el('email');
const password = el('password');
const statusText = el('status');
const confirmPassword = el('confirm');
const form = el('auth');
const submitButton = el('submit');
let auth, sdk;
el('google').onclick=async()=>{if(!auth)return;try{const result=await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider());await checkVerified(result.user);}catch(e){displayError(e);}};
const plan = visitor.plan;
const offerQuery = plan && new URLSearchParams(location.search).get('from') === 'offer' ? '&from=offer' : '';
if (plan) {
  el('selection').hidden = false;
  FundedOffer.bindExpiry(active => {
    const {total} = FundedOffer.price(plan, active);
    el('selection').textContent = visitor.money(plan) + ' account · ' + (FundedOffer.enabled() ? visitor.money(total) : 'Checking') +
      ' one-time fee' + (active ? ' · Founding 100' : '');
  });
  document.querySelector('#access .switch a').search = '?plan=' + plan + offerQuery;
}
async function checkVerified(user) {
  if(!user)return;
  if(!user.emailVerified)await sdk.reload(user);
  if(user.emailVerified){await sdk.getIdToken(user,true);enterDashboard();return;}
  statusText.textContent='Verify your email using the link in your inbox, then sign in again.';
}
function enterDashboard() {
  if (offerQuery) {
    location.replace(FundedOffer.linkFor(plan) + '&resume=1');
    return;
  }
  location.replace(plan ? FundedOffer.linkFor(plan) : 'funded-dashboard.html');
}
el('preview').onclick = () => {
  sessionStorage.setItem('fundedDemo', 'preview');
  enterDashboard();
};
if(signup){
  password.minLength=8;
  password.placeholder='At least 8 characters';
  confirmPassword.oninput=password.oninput=()=>confirmPassword.setCustomValidity('');
}
el('toggle').onclick=()=>{
  const reveal=password.type==='password';
  password.type=reveal?'text':'password';
  if(signup)confirmPassword.type=password.type;
  el('toggle').textContent=reveal?'Hide':'Show';
};
function pending(state){
  submitButton.disabled=state;
  if(!signup)el('forgot').disabled=state;
}
function displayError(error){
  const messages={
    'auth/too-many-requests':'Too many attempts. Please try again later.',
    'auth/weak-password':'Choose a stronger password.',
    'auth/network-request-failed':'Check your connection and try again.',
    'auth/operation-not-allowed':'Email authentication is unavailable. Contact TWS.'
  };
  statusText.textContent=messages[error.code]||(signup?'Unable to create this account. Check your details or try Login.':'Check your email and password, or reset your password.');
}
form.onsubmit=async event=>{
  event.preventDefault();
  if(!auth)return;
  if(signup&&password.value!==confirmPassword.value){
    confirmPassword.setCustomValidity('Passwords must match.');
    confirmPassword.reportValidity();
    return;
  }
  pending(true);
  statusText.textContent=signup?'Creating profile…':'Signing in…';
  try{
    const action=signup?sdk.createUserWithEmailAndPassword:sdk.signInWithEmailAndPassword;
    const result = await action(auth,email.value.trim(),password.value);
    if(signup) await sdk.sendEmailVerification(result.user);
    await checkVerified(result.user);
    form.reset();
  }catch(error){displayError(error)}
  finally{pending(false)}
};
if(!signup)el('forgot').onclick=async()=>{
  if(!auth||!email.reportValidity())return;
  pending(true);
  try{
    await sdk.sendPasswordResetEmail(auth,email.value.trim());
    statusText.textContent='If your address is registered, check your inbox for a reset link.';
  }catch(error){displayError(error)}
  finally{pending(false)}
};
el('logout').onclick=async()=>{
  try{await sdk.signOut(auth)}
  catch{statusText.textContent='Logout failed. Try again.'}
};
// Start the public API while the trader is signing in. The authenticated
// status check on the destination page is still the source of truth.
function prepareProfileService() {
  const key = 'fo-profile-warmup';
  try {
    const last = Number(sessionStorage.getItem(key));
    if (Date.now() - last < 600000) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {}
  fetch('https://fundedone-payment-backend.onrender.com/health', {
    credentials:'omit', cache:'no-store', priority:'low', keepalive:true
  }).catch(() => {});
}

async function init(){
  pending(true);
  if(!visitor.configured){
    el('preview').hidden = false;
    statusText.textContent='Preview only. Visitor login and signup will open after Firebase setup.';
    for(const input of form.querySelectorAll('input,button'))input.disabled=true;
    return;
  }
  prepareProfileService();
  try{
    const session = await visitor.connect({authOnly:true});
    auth = session.auth;
    sdk = session.sdk;
    sdk.onAuthStateChanged(auth,async user=>{
      try{if(user)await checkVerified(user);else statusText.textContent='';}
      catch(error){displayError(error);}
      finally{pending(false);}
    });
  }catch{
    statusText.textContent='Unable to load authentication. Check the connection or contact TWS.';
  }
}
init();

for (const tab of document.querySelectorAll('.auth-tabs a')) {
  if (tab.pathname === location.pathname) {
    tab.setAttribute('aria-current','page');
    tab.removeAttribute('href');
  } else if (visitor.plan) {
    tab.search = '?plan=' + visitor.plan + offerQuery;
  }
}
if (visitor.plan && typeof FundedPlans !== 'undefined') {
  const visual = document.querySelector('.visual');
  visual.classList.add('fo-preview');
  visual.replaceChildren(FundedPlans.front(visitor.plan));
  document.querySelector('header a:last-child').href = offerQuery ? FundedOffer.linkFor(visitor.plan) : 'funded.html?plan=' + visitor.plan + '#accounts';
}
const brandImage = document.querySelector('.foBrand img');
function usePngLogo(){
  brandImage.parentElement.querySelector('source')?.remove();
}
brandImage.addEventListener('error',usePngLogo,{once:true});
if(brandImage.complete && !brandImage.naturalWidth) usePngLogo();
