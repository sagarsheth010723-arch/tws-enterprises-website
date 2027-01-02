'use strict';
const $ = id => document.getElementById(id);
const {money} = visitor;
const titles = {private:'Private offers',overview:'Overview',orders:'Purchase requests',accounts:'Trading accounts',clients:'Traders',withdrawal:'Withdrawals',refund:'Refunds',settlements:'Weekly settlements',support:'Support tickets'};
const sources = ['users','orders','tradingAccounts','portalRequests','settlements'];
const records = Object.fromEntries(sources.map(name => [name, []]));
const loaded = new Set();
let session, adminUser, roleUnsubscribe, generation = 0, subscriptions = [];
let page = 'overview', search = '', editorAction, editorBusy = false;
const inFlight = new Set();
const doc = (name,id) => session.fs.doc(session.db,name,id);
const stamp = () => ({updatedAt: session.fs.serverTimestamp(), updatedBy: adminUser.uid});
const date = value => value?.toDate ? value.toDate().toLocaleString('en-IN') : '—';
const currency = value => Number.isFinite(value) ? money(value) : '—';
const sortDate = rows => [...rows].sort((a,b) => (b.createdAt?.seconds || b.updatedAt?.seconds || 0) - (a.createdAt?.seconds || a.updatedAt?.seconds || 0));
function node(parent,tag,text='',cls='') {
  const el = document.createElement(tag); el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el); return el;
}
function button(parent,label,action,cls='',tip='') {
  const el = node(parent,'button',label,cls); el.type = 'button';
  if(tip){el.title=tip;el.setAttribute('aria-label',tip);}
  el.onclick = async () => { try { await action(el); } catch(error) { announce(error.message || 'Action failed.',true); } };
  return el;
}
function badge(parent,status) {
  const known = ['pending','approved','rejected','active','suspended','received','completed','resolved'];
  node(parent,'span',status || 'unknown','badge '+(known.includes(status)?status:''));
}
function announce(message,error=false) {
  $('message').textContent=message; $('message').classList.toggle('error',error); $('message').hidden=false;
}
function trader(uid) { return records.users.find(row=>row.id===uid); }
function traderLabel(uid) { const person=trader(uid); return person?.fullName || person?.email || uid; }
function traderCell(cell,uid) {
  node(cell,'div',traderLabel(uid)); node(cell,'small',trader(uid)?.email || uid,'muted');
}
function matches(row) {
  if(!search) return true;
  return [row.id,row.uid,row.status,row.amount,row.login,row.server,row.message,row.period,traderLabel(row.uid || row.id),trader(row.uid || row.id)?.email].some(v=>String(v??'').toLowerCase().includes(search.toLowerCase()));
}
function count(type) { return records.portalRequests.filter(row=>row.type===type && row.status==='pending').length; }
function go(next) {
  page=next; search=''; location.hash=next; $('sidebar').classList.remove('open'); $('menu').setAttribute('aria-expanded','false'); render();
}
function panel(title,description) {
  const root=node($('view'),'section','','panel');
  const heading=node(root,'div','','panel-heading'); node(heading,'h2',title);
  if(description) node(root,'p',description,'note');
  return {root,heading};
}
function grid(parent,headers,rows,draw,source) {
  const wrap=node(parent,'div','','table-wrap');
  if(source && !loaded.has(source)){node(wrap,'p','Loading records…','empty');return;}
  if(!rows.length){node(wrap,'p','No matching records.','empty');return;}
  const table=node(wrap,'table'); const head=node(node(table,'thead'),'tr');
  headers.forEach(title=>node(head,'th',title)); const body=node(table,'tbody');
  for(const row of rows){const tr=node(body,'tr'); draw(row,()=>node(tr,'td'));}
}
function listPanel(title,description,draw) {
  const {root,heading}=panel(title,description);
  const input=node(heading,'input'); input.type='search'; input.placeholder='Search records'; input.setAttribute('aria-label','Search records'); input.value=search;
  const table=node(root,'div');
  function refresh(){table.replaceChildren();draw(table);}
  input.oninput=()=>{search=input.value;refresh();}; refresh();
  return root;
}
async function update(name,row,changes,guard,el) {
  const key=name+'/'+row.id;
  if(inFlight.has(key)) return;
  inFlight.add(key); if(el)el.disabled=true;
  try {
    await session.fs.runTransaction(session.db,async tx=>{
      const ref=doc(name,row.id); const current=await tx.get(ref);
      if(!current.exists() || !guard(current.data())) throw new Error('This record has changed. Refresh and review its current status.');
      tx.update(ref,{...changes,...stamp()});
    });
    announce('Saved successfully. The trader portal will receive the update.');
  } finally { inFlight.delete(key); if(el)el.disabled=false; }
}
function actionTick(parent,tip,action) { return button(parent,'✓',action,'tick',tip); }
function orderActions(parent,row) {
  const action=node(parent,'div','','actions');
  if (/^(?:F3(?:NY)?|F4F?|FP)_/.test(row.id) && row.depositStatus !== 'received') {
    node(action,'span',row.paymentReview ? 'Review payment '+row.reviewPaymentId : row.status === 'rejected' ? 'Declined' : 'Awaiting Razorpay payment','muted');
    return;
  }
  if(row.status==='pending') {
    actionTick(action,'Approve purchase request',el=>update('orders',row,{status:'approved'},d=>d.status==='pending',el));
    button(action,'Reject',el=>update('orders',row,{status:'rejected'},d=>d.status==='pending',el),'reject');
  }
  if(['pending','approved'].includes(row.status) && row.depositStatus!=='received') {
    button(action,'Confirm payment received',el=>{
      if(!confirm('Confirm that the payment has actually been received and verified for this order?')) return;
      return update('orders',row,{depositStatus:'received'},d=>['pending','approved'].includes(d.status)&&d.depositStatus!=='received',el);
    });
  }
  if(row.status==='approved' && row.depositStatus==='received') {
    if (!loaded.has('tradingAccounts')) return;
    const accounts = records.tradingAccounts.filter(account=>account.orderId===row.id);
    for (let slot=1; slot<=(row.quantity || 1); slot++) {
      if(/^(?:F4F?|FP)_/.test(row.id)){
        button(action,'Activate OneTrade '+slot,el=>manageTrade(row.id,slot,true,el),'primary')
        button(action,'Suspend OneTrade '+slot,el=>manageTrade(row.id,slot,false,el),'reject')
      }
      const linked = accounts.find(account=>(account.slot || 1)===slot);
      if (linked) node(action,'span','MT5 '+slot+' assigned','muted');
      else button(action,'Assign MT5 '+slot,()=>assign(row,slot),'primary');
    }
  }
}
function drawOrders(parent,limit) {
  const rows=sortDate(records.orders).filter(matches).slice(0,limit || records.orders.length);
  grid(parent,['Trader / order','Allocation','Fee','Status','Submitted','Actions'],rows,(row,cell)=>{
    const t=cell(); traderCell(t,row.uid); node(t,'small',row.id,'muted');
    node(cell(),'div',(row.quantity || 1)+' × '+currency(row.amount));
    const dep = cell();
    if(row.riskTerms) node(dep,'small',(row.privateId?'Private · ':'')+describeRisk(row.riskTerms),'muted');
    const applied = FundedOffer.forOrder(row);
    const invalid = FundedOffer.promotional(row.id) && !applied;
    node(dep,'div',invalid ? 'Offer expired' : row.feePaise ? privateINR(row.feePaise) : currency(FundedOffer.price(row.amount, applied, row).total));
    if (applied) node(dep,'small',row.founding ? 'Founding 100' : '30% off applied','muted');
    if (row.paidPaise) node(dep,'small','₹'+(row.paidPaise/100).toLocaleString('en-IN'),'muted');
    if (row.pack && !row.feePaise) {
      node(dep,'small','Accounts: '+row.pack.accountFees.map(money).join(' + '),'muted');
      if (row.resets) node(dep,'small','Protection: '+currency(row.pack.protection)+' · '+row.resets+' per account','muted');
    }
    badge(dep,row.depositStatus||'unconfirmed');
    badge(cell(),/^(?:F3(?:NY)?|F4F?|FP)_/.test(row.id) && row.status !== 'rejected' ?
      (row.depositStatus === 'received' ? 'paid' : 'unpaid') : row.status);
    node(cell(),'div',date(row.createdAt));
    const actions = cell();
    if (!invalid) orderActions(actions,row);
    else if (row.status === 'pending') {
      button(actions,'Reject expired request',el=>update('orders',row,{status:'rejected'},d=>d.status==='pending',el),'reject');
    }
  },'orders');
}
function openEditor(title,fields,action,submit='Save') {
  $('editor-title').textContent=title; $('editor-body').replaceChildren(); $('editor-status').textContent='';
  editorAction=action; $('save-editor').textContent=submit; $('save-editor').hidden=!action;
  fields($('editor-body')); $('editor').showModal();
}
function field(parent,label,name,value='',options={}) {
  const wrapper=node(parent,'label',label); const input=node(wrapper,options.multiline?'textarea':'input');
  input.name=name; input.value=value??''; input.required=options.required!==false;
  if(!options.multiline)input.type=options.type||'text';
  if(options.max)input.maxLength=options.max;
  if(options.step)input.step=options.step;
  if(options.min!==undefined)input.min=options.min;
  if(options.maximum!==undefined)input.max=options.maximum;
  if(options.type==='password')input.autocomplete='new-password'; return input;
}
function mtFields(parent,account={}) {
  field(parent,'MT5 login ID','login',account.login,{max:80});
  field(parent,'MT5 server','server',account.server,{max:150});
  field(parent,'MT5 password','password','',{type:'password',max:200,required:!account.id});
  node(parent,'p',account.id?'Leave password blank to keep the existing password.':'The assigned trader can view these credentials in their portal. Enter actual broker credentials.','note');
}
function assign(order,slot) {
  openEditor('Assign MT5 '+slot+' · '+traderLabel(order.uid),parent=>{
    if(order.riskTerms) {
      node(parent,'p',describeRisk(order.riskTerms),'note');
      node(parent,'p','Verify the limits in your broker setup. Assigning a login only shares credentials.','note');
    }
    mtFields(parent);
  },async values=>{
    if(!values.login || !values.server || !values.password) throw new Error('Complete all three MT5 fields.');
    if (records.tradingAccounts.some(a=>a.login===values.login && a.server===values.server)) {
      throw new Error('Use separate MT5 credentials for each account.');
    }
    await session.fs.runTransaction(session.db,async tx=>{
      const orderRef=doc('orders',order.id);
      const accountRef=doc('tradingAccounts',order.id+'_'+slot);
      const [purchase,account,legacy,...others]=await Promise.all([
        tx.get(orderRef),tx.get(accountRef),tx.get(doc('tradingAccounts',order.uid)),
        ...[1,2,3].filter(i=>i!==slot && i<=order.quantity).map(i=>tx.get(doc('tradingAccounts',order.id+'_'+i)))
      ]);
      if (others.some(s=>s.data()?.login===values.login && s.data()?.server===values.server)) {
        throw new Error('This login is assigned to a different slot.');
      }
      const paid=purchase.data();
      if (!paid || paid.uid!==order.uid || paid.status!=='approved' || paid.depositStatus!=='received' ||
          paid.paymentReview || slot>(paid.quantity || 1)) throw new Error('Check this paid order and account number.');
      if (account.exists() || (slot===1 && legacy.data()?.orderId===order.id)) throw new Error('Account already assigned.');
      tx.set(accountRef,{uid:order.uid,orderId:order.id,slot,status:'active',...values,...stamp()});
    });
    announce('MT5 credentials assigned to the trader.');
  },'Assign account');
}
function editAccount(row) {
  openEditor('Update MT5 · '+traderLabel(row.uid),parent=>mtFields(parent,row),async values=>{
    if(!values.login || !values.server) throw new Error('Enter login ID and server.');
    if(!values.password)delete values.password;
    await update('tradingAccounts',row,values,d=>d.uid===row.uid);
  });
}
async function recordReset(account) {
  const used = account.resetsUsed || 0;
  if (!confirm('Confirm MT5 reset completed for '+account.login+' after an overall lock. This uses one prepaid reset.')) return;
  await session.fs.runTransaction(session.db, async tx=>{
    const ref = doc('tradingAccounts',account.id);
    const current = (await tx.get(ref)).data();
    const order = (await tx.get(doc('orders',account.orderId))).data();
    if (!current || current.orderId!==account.orderId || order?.uid!==current.uid ||
        order.status!=='approved' || order.depositStatus!=='received' || order.paymentReview ||
        current.status!=='suspended' || (current.resetsUsed || 0)!==used || used>=(order.resets || 0) ||
        current.login!==account.login || current.slot>order.quantity) {
      throw new Error('Check account status and remaining resets before recording a reset.');
    }
    tx.update(ref,{status:'active',resetsUsed:used+1,['resetLog.'+used]:stamp(),...stamp()});
  });
  announce('Reset recorded. Portal access restored.');
}
function drawAccounts(parent) {
  grid(parent,['Trader','MT5 login','Server','Status','Actions'],records.tradingAccounts.filter(matches),(row,cell)=>{
    traderCell(cell(),row.uid); node(cell(),'div',String(row.login||'—')); node(cell(),'div',row.server||'—'); badge(cell(),row.status);
    const a=node(cell(),'div','','actions');button(a,'Edit MT5',()=>editAccount(row));
    const order=records.orders.find(o=>o.id===row.orderId);
    if (order?.resets) {
      const left=order.resets-(row.resetsUsed || 0);
      node(a,'small',left+' of '+order.resets+' resets left','muted');
      if (left>0 && row.status==='suspended') button(a,'Record completed reset',()=>recordReset(row));
    }
    if(row.status==='active') button(a,'Suspend',el=>update('tradingAccounts',row,{status:'suspended'},d=>d.status==='active',el),'reject');
    else actionTick(a,'Restore portal access',el=>update('tradingAccounts',row,{status:'active'},d=>d.status===row.status,el));
  },'tradingAccounts');
}
function details(parent,values) {
  const grid=node(parent,'div','','detail-grid'); for(const [key,value] of Object.entries(values)){const item=node(grid,'div');node(item,'span',key);node(item,'div',String(value||'—'));}
}
async function clientDetails(uid) {
  const person=await session.fs.getDoc(doc('users',uid));
  const values=person.data()||{};
  openEditor('Trader details',parent=>{details(parent,{UID:uid,Name:values.fullName,Email:values.email,Phone:values.phone,'Date of birth':values.dob,Address:values.address,City:values.city,State:values.state,ZIP:values.zip,Country:values.country,Experience:values.experience,Profession:values.profession});},null);
}
async function bankDetails(uid) {
  const bank=await session.fs.getDoc(doc('bankDetails',uid));
  openEditor('Payout details · '+traderLabel(uid),parent=>{
    const b=bank.data()||{}; details(parent,{'Account holder':b.holder,'Bank':b.bankName,'Account number':b.number,IFSC:b.ifsc,UPI:b.upi});
    if(!bank.exists())node(parent,'p','No payout details saved.','note');
  },null);
}
function drawClients(parent) {
  const ids=new Set([...records.users.map(r=>r.id),...records.orders.map(r=>r.uid),...records.tradingAccounts.map(r=>r.uid),...records.portalRequests.map(r=>r.uid)]);
  const rows=[...ids].map(id=>({...trader(id),id,uid:id})).filter(matches);
  grid(parent,['Trader','Contact','Country','Orders','Actions'],rows,(row,cell)=>{
    traderCell(cell(),row.uid);node(cell(),'div',row.phone||'—');node(cell(),'div',row.country||'—');node(cell(),'div',String(records.orders.filter(o=>o.uid===row.uid).length));
    const actions=node(cell(),'div','','actions');button(actions,'Profile',()=>clientDetails(row.uid));button(actions,'Bank & UPI',()=>bankDetails(row.uid));
  },'users');
}
function drawRequests(parent,type) {
  const rows=sortDate(records.portalRequests.filter(r=>r.type===type)).filter(matches);
  grid(parent,['Trader','Request','Status','Submitted','Actions'],rows,(row,cell)=>{
    traderCell(cell(),row.uid); const info=cell();
    if (type === 'withdrawal') node(info,'code','FO-W-' + row.id);
    node(info,'div',type==='withdrawal'?currency(row.amount):row.message||'—');
    if(row.accountId||row.orderId)node(info,'small','Ref: '+(row.accountId||row.orderId),'muted');
    if(row.reply)node(info,'p','Reply: '+row.reply,'muted');
    badge(cell(),row.status); node(cell(),'div',date(row.createdAt)); const a=node(cell(),'div','','actions');
    if(type!=='support')button(a,'Bank & UPI',()=>bankDetails(row.uid));
    if(row.status==='pending' && type==='support') button(a,'Reply & resolve',()=>openEditor('Resolve ticket',parent=>field(parent,'Reply','reply','',{multiline:true,max:2000}),async values=>{
      if(!values.reply)throw new Error('Enter a reply.'); await update('portalRequests',row,{status:'resolved',reply:values.reply},d=>d.status==='pending');
    },'Resolve'));
    if(row.status==='pending' && type!=='support') {
      actionTick(a,'Approve '+type,el=>update('portalRequests',row,{status:'approved'},d=>d.status==='pending',el));
      button(a,'Reject',el=>update('portalRequests',row,{status:'rejected'},d=>d.status==='pending',el),'reject');
    }
    if(row.status==='approved' && type!=='support')button(a,'Mark paid',el=>{
      if(!confirm('Confirm that the funds were actually transferred. This will record payment completion in the trader portal.'))return;
      return update('portalRequests',row,{status:'completed'},d=>d.status==='approved',el);
    });
  },'portalRequests');
}
function settlementEditor() {
  openEditor('Publish weekly settlement',parent=>{
    const label=node(parent,'label','Trading account'); const select=node(label,'select');select.name='accountId';select.required=true;
    const blank=node(select,'option','Select an account');blank.value='';
    records.tradingAccounts.forEach(a=>{const option=node(select,'option',traderLabel(a.uid)+' · '+(a.login||a.id));option.value=a.id;});
    field(parent,'Week ending date','period','',{type:'date'});
    field(parent,'Verified net P&L (USD)','net','',{type:'number',step:'0.01',min:-1000000000,maximum:1000000000});
    field(parent,'Settlement note','note','',{multiline:true,max:2000,required:false});
    node(parent,'p','Publish only figures reconciled against broker records.','note');
  },async values=>{
    const account=records.tradingAccounts.find(a=>a.id===values.accountId); if(!account)throw new Error('Choose an account.');
    const net=Number(values.net);if(!values.net||!Number.isFinite(net))throw new Error('Enter verified P&L.');
    const settlementId=account.id+'_'+values.period;
    await session.fs.runTransaction(session.db,async tx=>{
      const ref=doc('settlements',settlementId); if((await tx.get(ref)).exists())throw new Error('A settlement for this account and week already exists.');
      tx.set(ref,{uid:account.uid,accountId:account.id,period:values.period,net,note:values.note,...stamp()});
    });
    announce('Weekly settlement published to trader portal.');
  },'Publish settlement');
}
function render() {
  if(!adminUser)return;
  $('title').textContent=titles[page];
  document.querySelectorAll('nav [data-page]').forEach(b=>{if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  const pending=records.orders.filter(r=>r.status==='pending').length;
  $('order-badge').textContent=loaded.has('orders')?pending||'':'';
  ['withdrawal','refund','support'].forEach(type=>{$(type+'-badge').textContent=loaded.has('portalRequests')?count(type)||'':'';});
  if (page==='private' && $('privateForm')) return;
  $('view').replaceChildren();
  if (page==='private') return privatePanel(adminUser);
  if(page==='overview'){
    const hero=node($('view'),'div','','hero');node(hero,'h2','Manage FundedOne');node(hero,'p','Track payments, assign MT5 accounts and manage trader finance from one workspace.');
    const metrics=node($('view'),'div','','metric-grid');
    for(const [label,value,target,source] of [['Pending purchases',pending,'orders','orders'],['Active MT5 accounts',records.tradingAccounts.filter(a=>a.status==='active').length,'accounts','tradingAccounts'],['Pending withdrawals',count('withdrawal'),'withdrawal','portalRequests'],['Open support tickets',count('support'),'support','portalRequests']]){
      const card=button(metrics,'',()=>go(target),'metric');node(card,'span',label,'muted');node(card,'strong',loaded.has(source)?String(value):'…');
    }
    const p=panel('Recent purchase requests','New orders update automatically after payment.');button(p.heading,'View all',()=>go('orders'));drawOrders(p.root,6);
    const shortcuts=node(panel('Quick actions').root,'div','','shortcuts');button(shortcuts,'Review traders →',()=>go('clients'));button(shortcuts,'Review refunds →',()=>go('refund'));button(shortcuts,'Weekly settlements →',()=>go('settlements'));return;
  }
  if(page==='orders')listPanel(titles[page],'Assign MT5 credentials after Razorpay confirms payment.',parent=>drawOrders(parent));
  else if(page==='accounts')listPanel(titles[page],'Suspending portal access hides credentials in the trader screen. Broker-side trading permissions require manual action in MT5.',drawAccounts);
  else if(page==='clients')listPanel(titles[page],'Open an individual trader’s profile or payout details.',drawClients);
  else if(page==='settlements'){
    const p=panel('Weekly settlement records','Publish reconciled results to the account owner.');button(p.heading,'+ Publish settlement',settlementEditor,'primary');
    grid(p.root,['Trader','Week ending','Net P&L','Note','Published'],sortDate(records.settlements),(row,cell)=>{traderCell(cell(),row.uid);node(cell(),'div',row.period);node(cell(),'div',currency(row.net));node(cell(),'div',row.note||'—');node(cell(),'div',date(row.updatedAt));},'settlements');
  }else listPanel(titles[page],page==='support'?'Reply to a trader and resolve their ticket.':'Approve after reviewing eligibility. Mark paid after actual transfer.',parent=>drawRequests(parent,page));
}
function resetWorkspace() {
  subscriptions.forEach(stop=>stop()); subscriptions=[]; loaded.clear(); sources.forEach(name=>records[name]=[]);
  $('workspace').hidden=true; $('gate').hidden=false; $('view').replaceChildren(); $('message').hidden=true; $('message').textContent='';
  if($('editor').open)$('editor').close(); $('editor-body').replaceChildren(); adminUser=null;
}
function openWorkspace(user) {
  resetWorkspace(); adminUser=user; $('gate').hidden=true; $('workspace').hidden=false; $('identity').textContent=user.email||user.uid;
  for(const name of sources) {
    const unsubscribe=session.fs.onSnapshot(session.fs.collection(session.db,name),snapshot=>{
      if(adminUser?.uid!==user.uid)return;
      records[name]=snapshot.docs.map(d=>({id:d.id,...d.data()}));loaded.add(name);render();
    },error=>{if(adminUser?.uid===user.uid)announce('Unable to load '+name+': '+error.code,true);});subscriptions.push(unsubscribe);
  }
  page=Object.hasOwn(titles,location.hash.slice(1))?location.hash.slice(1):'overview';render();
}
function gateStatus(message){$('gate-status').textContent=message;}
function loginEnabled(enabled){$('login-form').querySelectorAll('button').forEach(b=>b.disabled=!enabled);}
async function loginAction(action){loginEnabled(false);gateStatus('Signing in…');try{await action();}catch(error){gateStatus('Sign-in failed: '+(error.code||error.message));}finally{loginEnabled(true);}}
$('login-form').onsubmit=event=>{event.preventDefault();if(!session)return;const form=event.currentTarget;loginAction(()=>session.sdk.signInWithEmailAndPassword(session.auth,form.elements.email.value.trim(),form.elements.password.value));};
$('google').onclick=()=>{if(session)loginAction(()=>session.sdk.signInWithPopup(session.auth,new session.sdk.GoogleAuthProvider()));};
async function logout(){try{await session.sdk.signOut(session.auth);}catch(error){gateStatus('Sign-out failed. Try again.');announce('Sign-out failed. Try again.',true);}}
$('logout').onclick=$('gate-logout').onclick=logout;
$('menu').onclick=()=>{$('sidebar').classList.toggle('open');$('menu').setAttribute('aria-expanded',String($('sidebar').classList.contains('open')));};
document.querySelectorAll('nav [data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));
window.addEventListener('hashchange',()=>{const next=location.hash.slice(1);if(Object.hasOwn(titles,next)&&page!==next){page=next;search='';render();}});
function closeEditor(){if(!editorBusy)$('editor').close();}
$('close-editor').onclick=$('cancel-editor').onclick=closeEditor;
$('editor').addEventListener('cancel',event=>{if(editorBusy)event.preventDefault();});
$('editor').addEventListener('close',()=>{$('editor-body').replaceChildren();editorAction=null;});
$('editor-form').onsubmit=async event=>{
  event.preventDefault();if(editorBusy||!editorAction)return;
  const values=Object.fromEntries([...new FormData(event.currentTarget)].map(([key,value])=>[key,key==='password'?value:value.trim()]));
  editorBusy=true;$('save-editor').disabled=true;$('editor-status').textContent='Saving…';
  try{await editorAction(values);$('editor').close();}catch(error){$('editor-status').textContent='Unable to save: '+(error.message||error.code);}finally{editorBusy=false;$('save-editor').disabled=false;}
};
async function checkAdminAccess(user){
  const version=++generation;
  if(roleUnsubscribe){roleUnsubscribe();roleUnsubscribe=undefined;}
  resetWorkspace();
  $('gate-logout').hidden=!user;
  $('login-form').hidden=Boolean(user);
  $('verification-actions').hidden=!user||user.emailVerified;
  loginEnabled(true);
  if(!user){gateStatus('Sign in with your administrator credentials.');return;}
  if(!user.emailVerified){gateStatus('Verify your email to continue.');return;}
  gateStatus('Checking administrator access…');
  try{
    await session.sdk.getIdToken(user,true);
    if(version!==generation)return;
    roleUnsubscribe=session.fs.onSnapshot(doc('admins',user.uid),{includeMetadataChanges:true},snap=>{
      if(version!==generation)return;
      if(snap.metadata.fromCache){if(adminUser)resetWorkspace();gateStatus('Waiting for Firebase to verify administrator access…');return;}
      if(snap.exists()&&snap.data().enabled===true){if(adminUser?.uid!==user.uid)openWorkspace(user);}
      else{resetWorkspace();gateStatus('This account does not have administrator access.');}
    },error=>{if(version===generation){resetWorkspace();gateStatus('Unable to verify administrator access: '+error.code);}});
  }catch(error){if(version===generation)gateStatus('Unable to verify administrator access: '+(error.code||error.message));}
}
function verificationBusy(busy){
  $('send-verification').disabled=busy;
  $('check-verification').disabled=busy;
}
$('send-verification').onclick=async()=>{
  const user=session?.auth.currentUser;
  if(!user||user.emailVerified)return;
  verificationBusy(true);
  gateStatus('Sending verification email…');
  try{
    await session.sdk.sendEmailVerification(user);
    if(session.auth.currentUser?.uid===user.uid)gateStatus('Verification link sent. Check your inbox and spam folder, then click the link and return here.');
  }catch(error){if(session.auth.currentUser?.uid===user.uid)gateStatus('Unable to send verification email: '+(error.code||error.message));}
  finally{verificationBusy(false);}
};
$('check-verification').onclick=async()=>{
  const user=session?.auth.currentUser;
  if(!user)return;
  verificationBusy(true);
  gateStatus('Checking email verification…');
  try{
    await session.sdk.reload(user);
    if(session.auth.currentUser?.uid!==user.uid)return;
    if(user.emailVerified)await checkAdminAccess(user);
    else gateStatus('Email is still unverified. Open the verification link in your inbox, then try again.');
  }catch(error){if(session.auth.currentUser?.uid===user.uid)gateStatus('Unable to check email verification: '+(error.code||error.message));}
  finally{verificationBusy(false);}
};
async function init(){
  try{
    session=await visitor.connect();
    session.sdk.onAuthStateChanged(session.auth,checkAdminAccess);
  }catch(error){gateStatus('Unable to connect to Firebase. Reload and try again.');}
}
init();

async function manageTrade(order,slot,enable,el){
 if(!adminUser||!confirm((enable?'Activate':'Suspend')+' OneTrade for '+order+' / slot '+slot+'?'))return
 el.disabled=true
 try{
  const r=await fetch('https://fundedone-payment-backend.onrender.com/onetrade',{
   method:'POST',headers:{Authorization:'Bearer '+await adminUser.getIdToken(),'Content-Type':'application/json'},
   body:JSON.stringify({action:'manage',order,slot,enable}),signal:AbortSignal.timeout(15000)})
  const result=await r.json()
  if(!r.ok||result.active!==enable)throw Error(result.error||'Check order status')
  announce('OneTrade '+order+' / '+slot+(enable?' activated. Reload the trader dashboard.':' suspended. Check any open positions.'))
 }catch(e){announce(e.message||'Check OneTrade access',true)}finally{el.disabled=false}
}
for(const id of ['otEnable','otDisable']){
 const el=$(id)
 if(el)el.onclick=()=>{
  const order=$('otTestId').value.trim()
  if(!/^FT_[a-f0-9]{20}$/.test(order))return announce('Enter a test order starting with FT_',true)
  manageTrade(order,Number($('otSlot').value),id==='otEnable',el)
 }
}
