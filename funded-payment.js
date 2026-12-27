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
    el('gateway').hidden = !payable;
    el('requestLink').hidden = !current;
    el('next').hidden = !!current;
    el('newTrader').hidden = signedIn || loading;
    if (current) {
      resume = false;
      el('requestLink').href = 'funded-dashboard.html#payment/' + encodeURIComponent(current.id);
      if (complete) {
        note.textContent = 'Payment received. View your purchase request for details.';
        if (paid.usdInr) window.dispatchEvent(new CustomEvent('locked-rate',{detail:paid}));
      } else if (payable) {
        note.textContent = 'Approved request · Review the INR amount before paying.';
        gateway.draw(current);
      } else {
        note.textContent = current.status === 'pending'
          ? 'Your request is under review. This page updates automatically after approval.'
          : 'Request approved. Open your request for payment details.';
      }
      return;
    }

    const query = '?plan=' + selected;
    const checkout = 'funded-dashboard.html' + query + '#checkout';
    link.href = signedIn ? checkout : 'funded-login.html' + query + '&from=offer';
    el('signup').href = 'funded-signup.html' + query + '&from=offer';
    link.textContent = signedIn || loading ? 'Continue to checkout →' : 'Log in to continue →';
    note.textContent = 'Submit your details for approval. Razorpay payments are in INR.';
    if (resume && signedIn && !loading && active) {
      resume = false;
      location.replace(checkout);
    }
  }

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
      sdk.onAuthStateChanged(auth, user => {
        stop?.();
        if (!user?.emailVerified) return guest();
        const uid = user.uid;
        orders = [];
        signedIn = true;
        loading = true;
        render();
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
