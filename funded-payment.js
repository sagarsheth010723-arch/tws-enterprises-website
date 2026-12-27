'use strict';

(() => {
  const el = id => document.getElementById(id);
  const {amounts, money} = visitor;
  const params = new URLSearchParams(location.search);
  let resume = params.get('resume') === '1' && !!visitor.plan;
  let selected = visitor.plan || amounts[0];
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
    button.append(FundedPlans.front(amount), label, tick);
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
    if (received) paid = received;
    if (paid && !orders.some(row => row.id === paid.id)) paid = null;
    const complete = paid?.amount === selected;
    current = complete ? paid : FundedOffer.openRequest(orders, selected);
    if (!current) window.dispatchEvent(new Event('clear-quote'));
    const applied = current ? FundedOffer.forOrder(current) : active;
    const price = FundedOffer.price(selected, applied);
    const previous = el('allocation').textContent;
    for (const {button, label, amount} of options) {
      const discounted = amount === selected ? applied : active || !!FundedOffer.openRequest(orders, amount);
      const due = money(FundedOffer.price(amount, discounted).total);
      button.setAttribute('aria-pressed', String(amount === selected));
      button.setAttribute('aria-label', money(amount) + ' account, ' + due + ' fee');
      label.textContent = due + ' fee';
    }
    // Keep the current selection on reload and when switching between auth pages.
    if (location.protocol !== 'file:') history.replaceState(null,'',FundedOffer.linkFor(selected));
    el('back').href = 'funded.html?plan=' + selected + '#accounts';
    el('ticket').hidden = el('savingLine').hidden = !applied;
    el('deadline').textContent = current ? 'Applied at submission' : 'Through 1 Jan 2027 · IST';
    el('allocation').textContent = money(selected);
    el('feeLabel').textContent = 'One-time fee (' + FundedOffer.percent(selected) + '%)';
    el('deposit').textContent = money(price.deposit);
    el('discount').textContent = '−' + money(price.discount);
    el('total').textContent = money(price.total);
    if (previous !== money(selected) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el('total').animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
        {duration:300,easing:'ease-out'});
    }

    const note = el('paymentNote');
    const link = el('continue');
    const payable = gateway.eligible(current);
    const direct = !loading && signedIn && profileReady && !current;
    form.hidden = !direct;
    el('continue').hidden = loading;
    el('makePayment').disabled = placing;
    el('gateway').hidden = !payable;
    el('requestLink').hidden = !current;
    el('next').hidden = !!current || direct || loading;
    el('newTrader').hidden = signedIn || loading;
    if (current) {
      resume = false;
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

    const query = '?plan=' + selected;
    const checkout = 'funded-dashboard.html' + query + '#checkout';
    link.href = signedIn ? checkout : 'funded-login.html' + query + '&from=offer';
    el('signup').href = 'funded-signup.html' + query + '&from=offer';
    link.textContent = signedIn ? 'Complete your details →' : 'Log in to continue →';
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
    const promo = FundedOffer.active();
    const collection = fs.collection(db,'orders');
    const id = (promo ? FundedOffer.prefix : 'F3_') + fs.doc(collection).id;
    const ref = fs.doc(db,'orders',id);
    placing = true;
    for (const {button} of options) button.disabled = true;
    el('makePayment').disabled = true;
    el('makePayment').textContent = 'Preparing checkout…';
    try {
      await fs.setDoc(ref,{uid:user.uid,amount,status:'pending',accepted:true,createdAt:fs.serverTimestamp()});
      const snapshot = await fs.getDoc(ref);
      if (auth.currentUser?.uid !== user.uid || selected !== amount) return;
      const order = {...snapshot.data(),id};
      if (!gateway.eligible(order)) throw Error();
      orders = [order,...orders.filter(row => row.id !== id)];
      render();
      if (current?.id === id) await gateway.pay();
    } catch {
      el('paymentNote').textContent = 'Unable to prepare checkout. Check your orders before trying again.';
    } finally {
      placing = false;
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
        if (!user?.emailVerified) return guest();
        try {
          if (!await visitor.ready(user, selected) || auth.currentUser?.uid !== user.uid) return;
        } catch {
          guest();
          el('paymentNote').textContent = 'Could not check your profile. Reload to retry.';
          return;
        }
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
          guest();
          el('paymentNote').textContent = 'Could not load purchase requests. Sign in again to retry.';
        });
      });
    } catch {
      guest();
    }
  }

  FundedOffer.bindExpiry(render);
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  connect();
})();
