// Paste the public web configuration for the dedicated visitor project here.
// Enable Email/Password in Firebase Authentication.
const firebaseConfig = {};
const el = id => document.getElementById(id);
const signup = document.body.classList.contains('signup');
const email = el('email');
const password = el('password');
const statusText = el('status');
const confirmPassword = el('confirm');
const form = el('auth');
const submitButton = el('submit');
let auth, sdk;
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
    await action(auth,email.value.trim(),password.value);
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
async function init(){
  pending(true);
  if(!firebaseConfig.apiKey||!firebaseConfig.projectId){
    statusText.textContent='Preview only. Visitor login and signup will open after Firebase setup.';
    for(const input of form.querySelectorAll('input,button'))input.disabled=true;
    return;
  }
  try{
    const base='https://www.gstatic.com/firebasejs/13.5.1/';
    const app=await import(base+'firebase-app.js');
    sdk=await import(base+'firebase-auth.js');
    auth=sdk.getAuth(app.initializeApp(firebaseConfig,'funded-visitors'));
    sdk.onAuthStateChanged(auth,user=>{
      el('access').hidden=!!user;
      el('profile').hidden=!user;
      el('identity').textContent=user?.email||'';
      statusText.textContent='';
      pending(false);
    });
  }catch{
    statusText.textContent='Unable to load authentication. Check the connection or contact TWS.';
  }
}
init();
