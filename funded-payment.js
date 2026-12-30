'use strict';

(() => {
  const el = id => document.getElementById(id);
  const {amounts, money} = visitor;
  const params = new URLSearchParams(location.search);
  let resume = params.get('resume') === '1' && !!visitor.plan;
  let selected = visitor.plan || amounts[0];
  const quantities = [1,2,3];
  let quantity = quantities.includes(+params.get('qty')) ? +params.get('qty') : 1;
  let resets = quantities.includes(+params.get('resets')) ? +params.get('resets') : 0;
  function selectionQuery() {
    return '?plan='+selected+'&qty='+quantity+'&resets='+resets;
  }
  function choosePack(count, protection) {
    if (placing) return;
    quantity=count;
    resets=protection;
    form.reset();
    resume=false;
    render();
  }
  for (const count of quantities) el('pack'+count).onclick=()=>choosePack(count,resets);
  for (const level of [0,...quantities]) el('cover'+level).onclick=()=>choosePack(quantity,level);
  if ('ResizeObserver' in window) {
    const receipt=el('review');
    new ResizeObserver(()=>{
      receipt.style.setProperty('--receipt-height',receipt.offsetHeight+'px');
    }).observe(receipt);
  }
  if ('IntersectionObserver' in window) {
    const bar=el('reviewBar');
    const observer=new IntersectionObserver(([entry])=>{
      bar.hidden=entry.isIntersecting || entry.boundingClientRect.top<0;
    });
    observer.observe(el('review'));
  }
  let session;
  let signedIn = false;
  let loading = true;
  let orders = [];
  let current, paid;
  let profileReady = false;
  let placing = false;
  const form = el('directPay');
  const gateway = createFundedGateway({session:() => session, currentOrder:() => current});

  const options = amounts.map(amount => {
    const button = document.createElement('button');
    button.className = 'plan';
    button.type = 'button';
    button.value = amount;
    const label = document.createElement('span');
    label.className = 'plan-price';
    const tick = document.createElement('span');
    tick.className = 'tick';
    tick.setAttribute('aria-hidden','true');
    const face=FundedPlans.front(amount);
    const series=document.createElement('span');
    series.className='card-series';
    series.textContent=amount>=250000?'Professional':'Starter';
    const tier=document.createElement('span');
    tier.className='tier';
    tier.textContent=FundedOffer.plans.get(amount).name;
    face.append(tier,series);
    button.append(face,label,tick);
    button.onclick = () => {
      resume = false;
      if (selected !== amount) form.reset();
      selected = amount;
      render();
    };
    el('options').append(button);
    return {button, label, amount};
  });

  function render() {
    const active = FundedOffer.active();
    const received = orders.find(row => row.id === current?.id && row.depositStatus === 'received');
    if (received && received.id!==paid?.id) { paid=received; FundedOffer.refresh(); }
    if (paid && !orders.some(row => row.id === paid.id)) paid = null;
    const complete = paid?.amount === selected && (paid.quantity ?? 1)===quantity && (paid.resets ?? 0)===resets;
    current = complete ? paid : FundedOffer.openRequest(orders, selected, quantity, resets);
    if (!current) window.dispatchEvent(new Event('clear-quote'));
    const applied = current ? FundedOffer.forOrder(current) : active;
    const plan = FundedOffer.plans.get(selected);
    const price = current?.pack || FundedOffer.bundle(plan,applied,quantity,resets);
    const ready = FundedOffer.enabled() || !!current;
    el('packPicker').disabled=placing;
    el('packHelp').textContent='Each '+plan.name+' account has a separate login and risk limits.';
    const packName=['','Single','Duo','Trio'][quantity];
    const accountLabel=quantity+(quantity===1?' account':' accounts');
    el('receiptPlan').textContent=plan.name+' / '+packName;
    el('receiptAmount').textContent=money(selected);
    el('receiptPack').textContent=accountLabel+' · '+(resets?resets+(resets===1?' reset':' resets')+' each':'No protection');
    el('saveTotal').hidden=!ready || !price.discount;
    el('savedFee').textContent=money(price.discount);
    el('reviewChoice').textContent=plan.name+' · '+accountLabel;
    el('reviewCost').textContent=complete?'Paid':ready?money(price.total):'—';
    for (const level of [0,...quantities]) {
      const cover=level===resets ? price : FundedOffer.bundle(plan,applied,quantity,level);
      el('cover'+level).setAttribute('aria-pressed',String(resets===level));
      el('extra'+level).textContent=ready?(level?'+':'')+money(cover.protection):'—';
    }
    for (const count of quantities) {
      const base=count===quantity && current?.pack
        ? {total:current.pack.subtotal} : FundedOffer.bundle(plan,applied,count);
      el('pack'+count).setAttribute('aria-pressed',String(quantity===count));
      el('pack'+count).setAttribute('aria-label',count+(count===1?' account':' accounts')+(ready?', '+money(base.total):''));
      el('cost'+count).textContent=ready?money(base.total):'—';
    }
    el('comboLine').hidden=!ready || !price.comboSavings;
    el('comboLabel').textContent=quantity===2?'2nd account · 30% off':'2nd −30% · 3rd −50%';
    el('splitLine').hidden=!ready || quantity===1;
    el('splitFees').textContent=price.accountFees.map(value=>money(value)).join(' + ');
    el('comboDiscount').textContent='−'+money(price.comboSavings);
    el('coverLine').hidden=!ready || !resets;
    el('coverLabel').textContent='Protection · '+resets+(resets===1?' reset':' resets')+' each';
    el('coverPrice').textContent='+'+money(price.protection);
    FundedPlans.rules(el('selectedTerms'),selected,current);
    const previous = el('total').textContent;
    for (const {button, label, amount} of options) {
      const discounted = amount === selected ? applied : active;
      const due = money(amount===selected && current?.pack ? price.accountFees[0] : FundedOffer.price(amount, discounted).total);
      button.setAttribute('aria-pressed', String(amount === selected));
      button.setAttribute('aria-label', FundedOffer.plans.get(amount).name+', '+money(amount)+' account'+(ready?', '+due+' fee':''));
      label.textContent = FundedOffer.enabled() || complete ? due + ' fee' : '—';
    }
    // Keep the current selection on reload and when switching between auth pages.
    if (location.protocol !== 'file:') history.replaceState(null,'','funded-payment.html'+selectionQuery());
    el('back').href = signedIn ? 'funded-dashboard.html#overview' : 'funded.html?plan=' + selected + '#accounts';
    el('back').textContent = signedIn ? '← Dashboard' : '← Back to plans';
    el('ticket').hidden = !applied;
    el('savingLine').hidden = !applied || !price.foundingSavings;
    el('deadline').textContent = complete ? 'Paid' : current?.expiresAt ? 'Reserved until '+new Date(current.expiresAt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})+' IST' : '10 min hold · Ends 31 Dec 2026, 11:59 PM IST';

    el('feeLabel').textContent = plan.name+' · '+quantity+' × '+money(plan.regular);
    el('deposit').textContent = money(price.deposit);
    el('discount').textContent = '−' + money(price.foundingSavings);
    el('total').textContent = money(price.total);
    if (previous !== money(price.total) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el('total').animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
        {duration:300,easing:'ease-out'});
    }

    const note = el('paymentNote');
    const link = el('continue');
    const payable = gateway.eligible(current);
    const review = orders.find(row=>row.paymentReview && row.amount===selected);
    if (el('retryProfile').hidden === false) {
      form.hidden = el('gateway').hidden = el('next').hidden = el('requestLink').hidden = true;
      note.textContent = 'Unable to load your profile or orders.';
      return;
    }
    if (!current && (!FundedOffer.enabled() || review)) {
      form.hidden=el('gateway').hidden=el('next').hidden=el('requestLink').hidden=true;
      el('reviewCost').textContent=el('total').textContent=el('deposit').textContent='—';
      note.textContent=review ? 'Payment under review. Contact support before paying again.' : 'Waiting for available checkout pricing…';
      return;
    }
    const direct = !loading && signedIn && profileReady && !current;
    form.hidden = !direct;
    el('continue').hidden = loading;
    el('makePayment').disabled = placing;
    el('gateway').hidden = !payable;
    el('requestLink').hidden = !current;
    el('next').hidden = !!current || direct || loading;
    if (current) {
      resume = false;
      el('requestLink').textContent='View purchase request →';
      el('requestLink').href = 'funded-dashboard.html#payment/' + encodeURIComponent(current.id);
      if (complete) {
        note.textContent = 'Payment received. View your purchase request for details.';
        if (paid.usdInr) window.dispatchEvent(new CustomEvent('locked-rate',{detail:paid}));
      } else if (payable) {
        note.textContent = 'Your order is ready. Confirm the final INR amount in Razorpay.';
        gateway.draw(current);
      } else {
        note.textContent = 'Open your order for details.';
      }
      return;
    }

    const query = selectionQuery();
    const checkout = 'funded-dashboard.html' + query + '#checkout';
    link.href = signedIn ? checkout : 'funded-login.html' + query + '&from=offer';
    link.textContent = signedIn ? 'Complete your details →' : 'Get Started →';
    note.textContent = loading ? 'Loading checkout…' : direct ? 'Confirm the final INR amount in Razorpay.' :
      signedIn ? 'Complete your profile once to pay.' : 'Sign in to pay in INR.';
    if (resume && signedIn && !loading && !profileReady) {
      resume = false;
      location.replace(checkout);
    }
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (placing || loading || !profileReady || !signedIn || current) return;
    const {fs, db, auth} = session;
    const user = auth.currentUser;
    if (!user?.emailVerified) return guest();
    const amount = selected;
    placing = true;
    el('packPicker').disabled=true;
    for (const {button} of options) button.disabled = true;
    el('makePayment').disabled = true;
    el('makePayment').textContent = 'Preparing checkout…';
    try {
      const {id} = await FundedOffer.create(session,amount,quantity,resets);
      const ref=fs.doc(db,'orders',id);
      const snapshot = await fs.getDoc(ref);
      if (auth.currentUser?.uid !== user.uid || selected !== amount) return;
      const order = {...snapshot.data(),id};
      if ((order.quantity ?? 1)!==quantity || (order.resets ?? 0)!==resets || order.amount!==amount) {
        throw new Error('Check your order details before paying.');
      }
      if (!gateway.eligible(order)) throw Error();
      orders = [order,...orders.filter(row => row.id !== id)];
      render();
      if (current?.id === id) await gateway.pay();
      FundedOffer.refresh();
    } catch (error) {
      el('paymentNote').textContent = error.message || 'Unable to prepare checkout. Check your orders before trying again.';
      const held=orders.find(row=>row.founding && row.depositStatus!=='received' && FundedOffer.valid(row));
      if (held) {
        el('requestLink').href=FundedOffer.linkFor(held.amount)+'&qty='+(held.quantity || 1)+'&resets='+(held.resets || 0);
        el('requestLink').textContent='Resume '+FundedOffer.plans.get(held.amount).name+' checkout →';
        el('requestLink').hidden=false;
      }
    } finally {
      placing = false;
      el('packPicker').disabled=false;
      for (const {button} of options) button.disabled = false;
      el('makePayment').disabled = false;
      el('makePayment').textContent = 'Make Payment →';
    }
  };

  function guest() {
    signedIn = false;
    loading = false;
    orders = [];
    resume = false;
    render();
  }

  async function connect() {
    if (!visitor.configured) return guest();
    try {
      session = await visitor.connect();
      const {auth, sdk, fs, db} = session;
      let stop;
      sdk.onAuthStateChanged(auth, async user => {
        stop?.();
        el('retryProfile').hidden = true;
        profileReady = false;
        orders = [];
        loading = true;
        render();
        if (!user?.emailVerified) return guest();
        try {
          if (!await visitor.ready(user, selected) || auth.currentUser?.uid !== user.uid) return;
        } catch {
          if (auth.currentUser?.uid !== user.uid) return;
          el('retryProfile').hidden = false;
          el('retryProfile').onclick = () => location.reload();
          render();
          return;
        }
        await FundedOffer.refresh(user);
        if (auth.currentUser?.uid !== user.uid) return;
        const uid = user.uid;
        orders = [];
        signedIn = true;
        loading = true;
        render();
        try {
          const profile = (await fs.getDoc(fs.doc(db,'users',uid))).data() || {};
          if (auth.currentUser?.uid !== uid) return;
          form.reset();
          profileReady = ['fullName','email','phone','dob','address','city','state','zip','country','experience','profession']
            .every(field => String(profile[field] ?? '').trim());
        } catch {
          profileReady = false;
        }
        if (auth.currentUser?.uid !== uid) return;
        const requests = fs.query(fs.collection(db,'orders'), fs.where('uid','==',uid));
        stop = fs.onSnapshot(requests, snapshot => {
          if (auth.currentUser?.uid !== uid) return;
          orders = snapshot.docs.map(doc => ({...doc.data(), id:doc.id}))
            .sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
          loading = false;
          render();
        }, () => {
          if (auth.currentUser?.uid !== uid) return;
          profileReady = false;
          el('retryProfile').hidden = false;
          el('retryProfile').onclick = () => location.reload();
          render();
        });
      });
    } catch {
      guest();
    }
  }

  let previousFee;
  FundedOffer.bindExpiry(()=>{
    const fee=FundedOffer.price(selected).total;
    if (previousFee!==fee) form.reset();
    previousFee=fee;
    render();
  });
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  connect();
})();
