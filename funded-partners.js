'use strict';
const el=id=>document.getElementById(id);
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:2}).format(value/100);
const date=ms=>new Date(ms).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
const recent=(a,b)=>b.at-a.at;
const formData=form=>Object.fromEntries(new FormData(form));
const rate=bps=>bps/100+'%';
const symbols = {
  Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Referrals:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M3 21a8 7 0 0 1 16 0 M20 6v6 M17 9h6',
  Commissions:'M3 3v18h18 M7 16l5-6 4 2 5-7 M16 5h5v5',
  Wallet:'M21 9H4V6l13-3v6 M4 8v12h17V9 M21 13h-6v4h6',
  'Share kit':'M4 12h6L20 5v14l-10-4H4z M7 15l2 6h3l-2-6',
  'Unique visits':'M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
function symbol(title){
  const alias={Signups:'Referrals','Paying traders':'Wallet','Net earnings':'Commissions',Partners:'Referrals',Withdrawals:'Wallet'};
  const path=symbols[alias[title]||title];
  return path ? '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>' : '';
}
const stat=(title,value)=>'<article>'+symbol(title)+'<small>'+title+'</small><strong>'+escapeText(value)+'</strong></article>';
const action=(name,label,id='')=>'<button data-action="'+name+'" data-id="'+escapeText(id)+'">'+label+'</button>';
let session,user,model,link,tab='Overview',revision=0,loading=false;
let exportRows=[],noticeTimer;
function notify(text,error=false){
  const box=el('flash');
  box.hidden=false;
  box.textContent=text;
  box.classList.toggle('error',error);
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>box.hidden=true,8000);
}
function dialog(html){
  el('detail').innerHTML=html;
  if(!el('modal').open)el('modal').showModal();
}
el('close').onclick=()=>el('modal').close();
el('modal').onclose=()=>{if(!el('modal').open)el('detail').replaceChildren()};
const backendURL='https://fundedone-payment-backend.onrender.com';
async function health(){
  const response=await fetch(backendURL+'/health',{cache:'no-store',signal:AbortSignal.timeout(70000)});
  if(!response.ok)throw Error('Backend health HTTP '+response.status);
  const state=await response.json();
  if(!state.ok)throw Error('Backend unavailable');
  return state;
}
const warmup=health().catch(()=>null);
async function api(action,payload={}){
  const signed=user;
  const canRetry=action==='dashboard'||action==='admin';
  const generation=revision;
  let response;
  for(let attempt=0;attempt<2;attempt++){
    if(signed!==user||generation!==revision)throw Error('Session changed. Refresh the page.');
    const token=await signed.getIdToken();
    try{
      response=await fetch(backendURL+'/partners',{
        method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({...payload,action}),signal:AbortSignal.timeout(90000)
      });
      if(!canRetry||attempt||![502,503,504].includes(response.status))break;
    }catch(error){
      if(!canRetry)throw Error('Connection lost. Refresh and check the latest status before submitting again.');
      if(attempt)throw Error('Health check passed, but the browser could not reach /partners. Check the network or CORS error.');
    }
    if(generation!==revision||signed!==user)throw Error('Session changed.');
    el('workspace').textContent='Reconnecting to FundedOne. Server startup can take about a minute…';
    const state=await warmup || await health().catch(()=>null);
    if(!state)throw Error('Unable to reach /health. Check the Render service and retry.');
    if(state.mode!=='live')throw Error('The partner service requires live mode. Contact support.');
    await new Promise(resolve=>setTimeout(resolve,1500));
  }
  if(signed!==user)throw Error('Account changed. Refresh the page.');
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result)throw Error('Partner API HTTP '+response.status+' · '+(result?.error||'Unexpected server response'));
  return result;
}
async function run(fn){
  if(loading)return;
  loading=true;
  const buttons=[...document.querySelectorAll('button:enabled')];
  buttons.forEach(b=>b.disabled=true);
  try{await fn()}catch(e){
    const message=e.code?.startsWith('auth/')?'Sign-in failed. Check your account or retry Google sign-in.':e.message;
    if(el('modal').open){
      const warn=document.createElement('p');
      warn.textContent=message;
      warn.setAttribute('role','alert');
      el('detail').querySelector('[role=alert]')?.remove();
      el('detail').append(warn);
    }else notify(message,true);
  }finally{buttons.forEach(b=>b.disabled=false);loading=false}
}
function table(headers,rows,empty,controls){
  exportRows=[headers,...rows];
  if(!rows.length)return '<p>'+empty+'</p>';
  return '<div class="row"><label>Filter records<input id="filter" type="search" placeholder="Search this list"></label>'+action('export','Download CSV')+'</div>'+
    '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+(controls?'<th>Actions</th>':'')+
    '</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+r.map(v=>'<td>'+escapeText(v)+'</td>').join('')+
    (controls?'<td>'+controls(i)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>';
}
function report(){
  const quote=value=>{
    const text=String(value??'');
    return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
  };
  const csv=exportRows.filter((r,i)=>!i||!document.querySelectorAll('#workspace tbody tr')[i-1]?.hidden)
    .map(r=>r.map(quote).join(',')).join('\r\n');
  const download=document.createElement('a');
  download.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  download.download='FundedOne-'+tab+'.csv';
  download.click();
  setTimeout(()=>URL.revokeObjectURL(download.href),5000);
}
function graph(sales){
  const fmt = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'});
  const days = Array.from({length:7},(_,i)=>fmt.format(Date.now()-(6-i)*86400000));
  const totals = days.map(day=>sales.reduce((sum,s)=>sum+(fmt.format(s.at)===day?s.reward:0),0));
  const high = Math.max(1,...totals);
  const bars = days.map((day,i)=>{
    const amount = totals[i];
    const label = day+' · '+money(amount);
    return '<div class="day" tabindex="0" aria-label="'+label+'"><span>'+money(amount)+'</span>'+
      '<div class="column"><i style="height:'+100*amount/high+'%"></i></div>'+day.slice(0,6)+'</div>';
  });
  return '<article class="rewards-chart"><div class="row"><h3>Net commission</h3><small>Last 7 days</small></div>'+
    '<strong>'+money(totals.reduce((a,b)=>a+b,0))+'</strong><div class="bars">'+bars.join('')+'</div></article>';
}
function partnerOverview(p,paid,share,sales){
  const ratio = p.signups ? Math.round(1000*paid/p.signups)/10 : null;
  const ratioLabel = ratio===null ? '—' : ratio+'%';
  return '<div class="duo"><article class="earning-card"><span>Available balance</span>'+
    '<strong>'+money(p.balance)+'</strong><p>'+rate(p.bps)+' commission rate</p>'+
    '<button data-tab="Wallet">Open wallet ↗</button></article>'+share+'</div>'+
    '<div class="stats">'+stat('Unique visits',p.clicks)+stat('Signups',p.signups)+
    stat('Paying traders',paid)+stat('Net earnings',money(p.earned))+'</div>'+
    '<div class="duo insights">'+graph(sales)+'<article class="conversion"><h3>Signup to purchase</h3>'+
    '<div class="row"><div class="donut" style="--percent:'+Math.min(100,ratio||0)+'%"><b>'+ratioLabel+'</b></div>'+
    '<div><strong>'+paid+' / '+p.signups+'</strong><p>Paying traders / signups</p>'+
    '<button data-tab="Referrals">View referrals →</button></div></div></article></div>';
}
function ledger(sales,admin){
  return table([...(admin?['Partner']:[]),'Client','Purchase · IST','Account size','Fee paid','Refund','Rate','Commission'],
    sales.map(s=>s.privateSale && !admin ? ['Private',date(s.at),'—','—','—','—',money(s.reward)] : [...(admin?[partnerName(s.owner)]:[]),s.client,date(s.at),(s.quantity || 1)+' × $'+s.plan.toLocaleString('en-US')+' · '+money(s.size),s.feeUsd?'$'+s.feeUsd+' · '+money(s.fee):money(s.fee),money(s.refunded),rate(s.bps),money(s.reward)]),
    'Verified purchases will appear here.');
}
function partnerName(id){
  const p=model.accounts.find(p=>p.id===id);
  return p?p.name+' · '+p.code:id;
}
function payouts(rows,admin){
  return table([...(admin?['Partner']:[]),'Requested · IST','Amount','Bank','Status','UTR / reason','Request ID'],
    rows.map(r=>[...(admin?[partnerName(r.owner)]:[]),date(r.at),money(r.amount),'•••• '+r.last,r.state,r.note||'—',r.id]),
    'No withdrawals requested.',admin?i=>['Processing','Requested'].includes(rows[i].state)?action('payout','Review',rows[i].id):'Closed':null);
}
function partnerPage(){
  const {partner:p,clients,sales,payouts:requests}=model;
  const paid=new Set(sales.map(s=>s.client)).size;
  const pending=requests.find(r=>r.id===p.pending);
  const status=p.bank?(p.verified?'Verified':'Awaiting verification'):'Bank details needed';
  const share='<div class="panel shine"><small>Your referral link</small><h3>'+p.code+'</h3><code>'+link+'</code><br><div class="row">'+action('copy','Copy link')+
    '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('Explore FundedOne. I may earn a commission if you purchase through my link. '+link)+'">WhatsApp ↗</a></div></div>';
  if(tab==='Overview')return partnerOverview(p,paid,share,sales)+
    '<div class="panel timeline"><h3>Latest activity</h3>'+
    [...requests.map(r=>({at:r.updated||r.at,text:'Withdrawal · '+r.state+' · '+money(r.amount)})),
      ...sales.map(s=>({at:s.at,text:'Purchase · '+s.client+' · '+money(s.reward)+' net commission'})),
      ...clients.map(c=>({at:c.joined,text:'Signup · '+c.name}))].sort(recent).slice(0,6)
      .map(a=>'<p>'+date(a.at)+' · '+escapeText(a.text)+'</p>').join('')+
    (!clients.length?'<p>Share your link to track your first referred signup.</p>':'')+'</div>';
  if(tab==='Referrals')return '<article><h3>Your referred traders</h3><p>Contact details are masked. Account fees are separate from refundable security deposits.</p>'+
    table(['Client','Joined · IST','Name','Mobile','Email','City / state','Purchases','Latest size','Fees paid','Deposit','Net commission'],
      clients.map(c=>{
        const orders=sales.filter(s=>s.client===c.client);
        return [c.client,date(c.joined),c.name,c.phone||'—',c.email,c.address||'—',orders.length,orders.length?money(orders[0].size):'—',
          money(orders.reduce((a,s)=>a+s.fee,0)),'N/A · fee plans',money(orders.reduce((a,s)=>a+s.reward,0))];
      }),'No referred traders yet.')+'</article>';
  if(tab==='Commissions')return '<article><h3>Commission history</h3>'+ledger(sales,false)+'</article>';
  if(tab==='Share kit')return share+'<div class="panel"><h3>Community caption</h3><p id="caption">Explore FundedOne account sizes, rules and weekly settlement terms before joining. Trading involves risk. I may earn a commission if you purchase through this link. '+link+'</p>'+action('caption','Copy caption')+' <a class="btn" href="fo-brand-720.webp" download>Download logo</a></div>';
  return '<div class="stats">'+stat('Available',money(p.balance))+stat('Reserved',money(pending?.amount||0))+stat('Paid out',money(p.paid))+stat('Bank',status)+'</div>'+
    '<div class="split"><article><h3>Bank account</h3><p>'+(p.bank?escapeText(p.bank.bank)+' · •••• '+p.bank.last+' · '+escapeText(p.bank.ifsc):'Add an Indian account in your own name.')+'</p>'+
    (pending?'Bank details locked during withdrawal.':action('bank',p.bank?'Update details':'Add bank'))+
    '<p>Contact support for identity and bank verification. A change requires fresh verification.</p></article>'+
    '<article><h3>Withdraw earnings</h3><p>₹500 minimum · One open request at a time.</p>'+
    (pending?'Request '+pending.state:p.verified&&p.enabled&&p.balance>=50000?
    '<form id="withdraw"><label>Amount in INR<input name="amount" type="number" min="500" max="'+p.balance/100+'" step=".01" required></label><button class="accent">Send email OTP</button></form>':
    'Requires active membership, a verified bank and sufficient balance.')+'</article></div><div class="panel"><h3>Withdrawal history</h3>'+payouts(requests,false)+'</div>';
}
function adminPage(){
  const {accounts,sales,payouts:requests}=model;
  const queue=requests.filter(r=>['Processing','Requested'].includes(r.state));
  const summary='<div class="stats">'+stat('Partners',accounts.length)+stat('Bank reviews',accounts.filter(p=>p.bank&&!p.verified).length)+stat('Open withdrawals',queue.length)+stat('Reserved',money(queue.reduce((sum,r)=>sum+r.amount,0)))+'</div>';
  let content;
  if(tab==='Partners')content=table(['Name','Code','Email','Phone','Channel','Status','KYC & bank','Rate','Signups','Balance','Paid'],
    accounts.map(p=>[p.name,p.code,p.email,p.phone,p.channel,p.enabled?'Active':'Paused',p.verified?'Verified':p.bank?'Review':'Missing',rate(p.bps),p.signups,money(p.balance),money(p.paid)]),
    'No partner accounts yet.',i=>action('edit','Manage',accounts[i].id));
  else content=tab==='Withdrawals'?payouts(requests,true):ledger(sales,true);
  return summary+'<article>'+content+'</article>';
}
function render(){
  const admin=!!model.accounts;
  const tabs=admin?['Partners','Withdrawals','Commissions']:['Overview','Referrals','Commissions','Wallet','Share kit'];
  if(!tabs.includes(tab))tab=tabs[0];
  const p=model.partner;
  el('workspace').innerHTML='<div class="row"><div><small>'+ (admin?'Administration':'Partner · '+rate(p.bps)+' commission')+'</small><h2>'+
    (admin?'Partner operations':escapeText(p.name))+'</h2></div>'+action('refresh','Refresh ↻')+'</div>'+
    (!admin&&!p.enabled?'<p>Account paused. Contact support before referring new traders.</p>':'')+
    '<div id="partnerNav" class="tabs" role="navigation" aria-label="Workspace">'+tabs.map(t=>'<button aria-pressed="'+(t===tab)+'" data-tab="'+t+'">'+symbol(t)+t+'</button>').join('')+'</div>'+
    (admin?adminPage():partnerPage());
  for(const button of el('partnerNav').querySelectorAll('button')){
    button.title=button.dataset.tab;
    const labels={Commissions:'Earnings',Referrals:'Traders',Overview:'Home',Withdrawals:'Payouts'};
    button.dataset.short=labels[button.title]||button.title;
    button.setAttribute('aria-label',button.dataset.tab);
  }
  document.querySelector('.studio-label').textContent=admin?'Administration':'Partner / '+tab;
  if(el('filter'))el('filter').oninput=e=>{
    for(const row of el('workspace').querySelectorAll('tbody tr'))row.hidden=!row.innerText.toLowerCase().includes(e.target.value.toLowerCase())&&!row.textContent.toLowerCase().includes(e.target.value.toLowerCase());
  };
}
async function load(){
  el('flash').hidden=true;
  const current=++revision;
  el('modal').close();
  el('workspace').hidden=true;
  el('workspace').replaceChildren();
  model=null;
  el('auth').hidden=!!user;
  el('join').hidden=true;
  el('logout').hidden=!user;
  el('admin').hidden=el('partner').hidden=true;
  el('intro').hidden=!!user;
  el('terms').hidden=false;
  if(!user){
    el('join').reset();
    return;
  }
  if(!user.emailVerified){notify('Verify your email, then sign in again.',true);return}
  el('workspace').hidden=false;
  el('workspace').textContent='Loading partner account…';
  try{
    const dashboard=await api('dashboard');
    if(current!==revision)return;
    el('admin').hidden=!dashboard.isAdmin;
    const admin=location.hash==='#admin'&&dashboard.isAdmin;
    el('partner').hidden=!admin;
    const data=admin?await api('admin'):dashboard;
    if(current!==revision)return;
    if(!admin&&!dashboard.partner){
      if(!document.body.hasAttribute('data-enroll')){
        location.replace('funded-affiliate-signup.html');
        return;
      }
      el('partnerEmail').textContent='Signed in as ' + user.email;
      el('intro').hidden=el('join').hidden=false;
      el('join').elements.name.value=user.displayName||'';
      el('workspace').hidden=true;
      return;
    }
    if(document.body.hasAttribute('data-enroll')){
      location.replace('funded-affiliate.html'+(admin?'#admin':''));
      return;
    }
    model=data;
    if(!admin){
      link='https://twsenterprises.in/funded-signup.html?ref='+model.partner.code;
      model.clients.sort((a,b)=>b.joined-a.joined);
    }
    model.sales.sort(recent);
    model.payouts.sort(recent);
    el('terms').hidden=admin;
    render();
  }catch(error){
    if(current===revision)el('workspace').innerHTML='<p>Could not load the partner account.</p>'+action('refresh','Retry');
    throw error;
  }
}
function bankForm(){
  dialog('<h2>Bank details</h2><p>Use your own account. Sign in again if your session is older than ten minutes.</p><form id="bank">'+
    [['holder','Account holder'],['bank','Bank name'],['number','Account number'],['confirm','Repeat account number'],['ifsc','IFSC']].map(([key,title])=>'<label>'+title+'<input name="'+key+'" autocomplete="off" required></label>').join('')+
    '<button class="wide accent">Submit for verification</button></form>');
}
async function manage(uid,id){
  const p=model.accounts.find(a=>a.id===uid);
  const {bank,version}=await api('adminBank',{uid});
  if(version!==p.version)throw Error('Partner updated. Refresh to continue.');
  const info='<h3>'+escapeText(p.name)+'</h3><p>'+escapeText(p.email)+' · '+p.code+'</p><p>'+
    (bank?[bank.holder,bank.bank,bank.number,bank.ifsc].map(escapeText).join(' · '):'Bank details not submitted')+'</p>';
  if(!id){
    dialog(info+'<form id="edit" data-uid="'+escapeText(uid)+'"><label>Commission %<input type="number" name="percent" value="'+p.bps/100+'" min="0" max="100" step=".01" required></label>'+
      '<label class="consent"><input type="checkbox" name="enabled" '+(p.enabled?'checked':'')+'>Active partner</label>'+
      '<label class="wide consent"><input type="checkbox" name="verified" '+(p.verified?'checked':'')+' '+(!bank?'disabled':'')+'>I verified identity and ownership of this bank account</label>'+
      '<button class="accent wide">Save partner settings</button></form>');
    return;
  }
  const r=model.payouts.find(row=>row.id===id);
  const processing=r.state==='Processing';
  dialog(info+'<strong>'+money(r.amount)+'</strong><p>'+id+' · '+r.state+'</p><p>'+
    (processing?'Check the bank ledger before transferring. Enter the UTR only after transfer. Reject only if unpaid.':'Claim the request before making a manual bank transfer. Reopen it to record the UTR.')+
    '</p><form id="payout" data-id="'+id+'"><label class="wide">UTR if paid or rejection reason<input name="note" maxlength="120"></label>'+
    '<button class="accent" value="'+(processing?'Paid':'Processing')+'">'+(processing?'Record paid':'Start processing')+'</button><button value="Rejected">Reject and release</button></form>');
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  const {action,id,tab:next}=button.dataset;
  if(next){
    tab=next;
    render();
    window.scrollTo(0,0);
    return;
  }
  if(!action)return;
  run(async()=>{
    if(action==='refresh')return load();
    if(action==='export')return report();
    if(action==='bank')return bankForm();
    if(action==='edit')return manage(id);
    if(action==='payout')return manage(model.payouts.find(r=>r.id===id).owner,id);
    if(['copy','caption'].includes(action)){
      await navigator.clipboard.writeText(action==='copy'?link:el('caption').textContent);
      notify('Copied to clipboard.');
    }
  });
});
document.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target;
  const data=formData(form);
  const state=event.submitter?.value;
  run(async()=>{
    if(form.id==='emailLogin'){
      await session.sdk.signInWithEmailAndPassword(session.auth,data.email,data.password);
      form.reset();
      return;
    }
    if(form.id==='join')await api('join',{...data,accept:data.accept==='on'});
    if(form.id==='bank')await api('bank',data);
    if(form.id==='withdraw'){
      const amount=Math.round(Number(data.amount)*100);
      await api('otp',{amount});
      dialog('<h2>Confirm withdrawal</h2><p>Enter the code sent to your email for '+money(amount)+'. Expires in five minutes.</p><form id="otp" data-amount="'+amount+'"><input aria-label="OTP" name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required><button class="accent">Confirm request</button></form>');
      return;
    }
    if(form.id==='otp'){
      const amount=Number(form.dataset.amount);
      const receipt=await api('withdraw',{amount,otp:data.otp});
      await load().catch(()=>notify('Request received. Refresh to update your wallet.'));
      dialog('<small>Withdrawal requested</small><h2>'+money(amount)+'</h2><p>We aim to credit your verified bank account within 24 hours of approval. Bank or review delays are possible.</p><code>'+receipt.id+'</code>');
      return;
    }
    if(form.id==='edit'||form.id==='payout'){
      const id=form.dataset.id;
      const uid=form.dataset.uid||model.payouts.find(r=>r.id===id).owner;
      const version=model.accounts.find(a=>a.id===uid).version;
      if(form.id==='edit')await api('adminEdit',{uid,version,bps:Math.round(Number(data.percent)*100),verified:data.verified==='on',enabled:data.enabled==='on'});
      else await api('adminPayout',{uid,id,version,state,note:data.note});
    }
    await load();
    notify('Changes saved.');
  });
});
window.onhashchange=()=>load().catch(e=>notify(e.message,true));
el('logout').onclick=()=>run(()=>session.sdk.signOut(session.auth));
el('google').onclick=()=>run(()=>session.sdk.signInWithPopup(session.auth,new session.sdk.GoogleAuthProvider()));
visitor.connect({authOnly:true, appName:'funded-partners'}).then(connection=>{
  session=connection;
  el('google').disabled=false;
  session.sdk.onAuthStateChanged(session.auth,signed=>{
    user=signed;
    tab='Overview';
    load().catch(e=>notify(e.message,true));
  });
}).catch(()=>notify('Sign-in unavailable. Check your connection and reload.',true));
