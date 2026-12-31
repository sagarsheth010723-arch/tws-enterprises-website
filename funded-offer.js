'use strict';
(async function(){
  const el=id=>document.getElementById(id);
  const id=new URLSearchParams(location.search).get('id');
  const money=visitor.money;
  const login='funded-login.html?invite='+id;
  if(!/^[a-f0-9]{20}$/.test(id)){
    el('loading').textContent='Open the complete invitation link.';
    return;
  }
  const session=await visitor.connect({authOnly:true});
  await session.auth.authStateReady();
  const user=session.auth.currentUser;
  if(!user){
    // The fragment controls the greeting only. Access and terms come from the verified offer.
    if (location.hash === '#vip') {
      el('edition').textContent='By invitation only';
      el('salutation').textContent='VIP member.';
      el('passTitle').textContent='VIP';
    }
    el('loading').hidden=true;
    el('arrival').hidden=false;
    el('login').href=login;

    return;
  }
  el('switch').hidden=false;
  el('switch').onclick=()=>session.sdk.signOut(session.auth);
  session.sdk.onAuthStateChanged(session.auth,current=>{
    if(current?.uid!==user.uid){
      el('terms').hidden=true;
      location.replace(login);
    }
  });
  const api=(action,extra)=>FundedOffer.call('private',user,{action,id,...extra});
  const result=await api('view');
  const {offer,status,now}=result;
  const testing=offer?.testMode===true || result.testMode===true;
  if(testing){
    el('testBanner').hidden=false;
    el('agreement').textContent=' I understand this is a test payment only.';
    el('feeDetails').textContent='This test uses your FundedOne sign-in and profile. Only the payment is in Test Mode.';
    el('claim').textContent='Open Razorpay Test Mode →';
    el('payTest').textContent='Test payment';
    el('checkTest').textContent='Check test payment';
  }
  if(!offer){
    el('loading').textContent=({'Test captured':'Test payment verified. No money was debited.',Purchased:'Your payment is confirmed.',Review:'Payment under review. Contact support before paying again.',
      Revoked:'This invitation is closed.',Expired:'This invitation has expired.'})[status] || 'Invitation unavailable.';
    el('dashboard').hidden=testing && status!=='Test captured';
    return;
  }
  const start=performance.now();
  const plan=FundedOffer.plans.get(offer.amount);
  el('kind').textContent=(testing?'TEST · ':'LIVE · ')+(offer.kind==='VIP'?'VIP':'Private')+' invitation'+(offer.code?' · '+offer.code+' applied':'');
  const guest = offer.name || (offer.kind==='VIP' ? 'VIP member' : '');
  el('welcome').textContent=guest ? 'Welcome, '+guest+'.' : 'Welcome.';
  el('plan').textContent=offer.quantity+' × '+plan.name+' · '+money(offer.amount)+' each';
  const inrFee=paise=>'₹'+(paise/100).toLocaleString('en-IN',{maximumFractionDigits:2});
  el('special').textContent=offer.feePaise?inrFee(offer.feePaise):money(offer.feeUsd);
  if(offer.feePaise) el('special').style.fontSize='clamp(26px, 6vw, 52px)';
  const regular=plan.regular*offer.quantity;
  if(offer.feePaise) {
    const regularPaise=regular*offer.feeRatePaise;
    if(regularPaise>offer.feePaise) el('regular').textContent=inrFee(regularPaise);
  } else if(regular>offer.feeUsd) el('regular').textContent=money(regular);
  el('benefits').textContent=[offer.quantity>1?(offer.quantity-1)+' extra account(s) free':'One account',
    offer.resets?offer.resets+' resets included per account':'No prepaid resets'].join(' · ');
  el('until').textContent='Expires '+new Date(offer.expiresAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST';
  const r=offer.riskTerms;
  const items=[
    ['Max drawdown',Number((r.maxLossUsd/offer.amount*100).toFixed(2))+'% · '+money(r.maxLossUsd)],
    ['Lock equity',money(r.lockEquityUsd)],['Daily loss',r.dailyOpeningPercent?r.dailyOpeningPercent+'%':'No limit'],
    ['Minimum hold',r.minimumHoldMinutes+' min'],['Open positions',r.maxPositions],
    ['Daily trades',r.maxDailyTrades||'Unlimited'],['Pause after 3 losses',r.lossPauseMinutes+' min']
  ];
  for (const [name,value] of items){
    const line=document.createElement('div');
    const strong=document.createElement('strong');
    strong.textContent=value;
    line.append(name,strong);
    el('limits').append(line);
  }
  el('notes').textContent=r.notes;
  el('loading').hidden=true;
  el('terms').hidden=false;
  window.addEventListener('funded-receipt',()=>{el('dashboard').hidden=false;});
  let order,expired=false;
  const gateway=createFundedGateway({testing,session:()=>session,currentOrder:()=>order});
  function tick(){
    const seconds=Math.ceil((offer.expiresAt-now-performance.now()+start)/1000);
    expired=seconds<=0;
    el('timer').textContent=expired?'Invitation expired':'Ends in '+[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
      .map(n=>String(n).padStart(2,'0')).join(':');
    if(expired){
      el('claim').disabled=true;
      el('payTest').disabled=true;
    }
  }
  tick();
  setInterval(tick,1000);
  el('accept').onchange=()=>{el('claim').disabled=expired || !el('accept').checked;};
  el('claim').onclick=async()=>{
    if(expired || !el('accept').checked) return;
    el('claim').disabled=el('accept').disabled=true;
    el('notice').textContent='Checking your profile…';
    try {
      const profile=await visitor.onboarding(user);
      if(!profile.complete) return location.replace('funded-onboarding.html?invite='+id+'&plan='+offer.amount);
      ({order}=await api('claim',{accepted:true}));
      if (!!order.testMode!==testing || order.id!==(testing?'FT_':'FP_')+id) throw Error('Invitation mode mismatch.');
      el('notice').textContent='';
      el('claim').hidden=true;
      el('gateway').hidden=false;
      el('dashboard').hidden=true;
      await gateway.pay();
    } catch (error) {
      el('notice').textContent=error.message;
      el('accept').disabled=false;
      el('claim').disabled=expired;
    }
  };
  window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
})().catch(error=>{
  document.getElementById('loading').textContent=error.message || 'Please reload your invitation.';
});
