'use strict';

// Both payment views use the same quote validation, verification and retry state.
function createFundedGateway({session, currentOrder, testing=false}) {
  const mode=testing?'test':'live';
  const keyPattern=testing?/^rzp_test_[a-zA-Z0-9]+$/:/^rzp_live_[a-zA-Z0-9]+$/;
  const byId = id => document.getElementById(id);
  let razorpayLoader;
  async function paymentAPI(path, orderId, extra = {}) {
    const user = session()?.auth.currentUser;
    if (!user || !user.emailVerified) throw new Error('Sign-in required');
    const {response, data:result} = await FundedConnection.request(path, {
      method:'POST', headers:{Authorization:'Bearer '+await user.getIdToken(), 'Content-Type':'application/json'},
      body:JSON.stringify({...extra,orderId})
    });
    if (session()?.auth.currentUser?.uid !== user.uid) throw Error("Sign in again to check payment.");
    if (!response.ok || result.mode !== mode) throw new Error(result.error || 'Payment service unavailable');
    return result;
  }
  function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    if (!razorpayLoader) razorpayLoader = new Promise((resolve,reject)=>{
      const script=document.createElement('script'); script.src='https://checkout.razorpay.com/v1/checkout.js';
      const timeout = setTimeout(() => {
        script.remove();
        reject(new Error('Razorpay took too long to load. Try again.'));
      }, 20000);
      script.onload = () => {
        clearTimeout(timeout);
        if (window.Razorpay) resolve();
        else reject(new Error('Checkout unavailable'));
      };
      script.onerror = () => {
        clearTimeout(timeout);
        script.remove();
        reject(new Error('Could not load Razorpay'));
      };
      document.head.append(script);
    }).catch(error=>{razorpayLoader=null;throw error;});
    return razorpayLoader;
  }
  const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR'});
  const testState = new Map();
  let gatewayOpen = false;

  function eligible(order) {
    const user = session()?.auth.currentUser;
    return user?.emailVerified && !!order?.testMode===testing && FundedOffer.valid(order) && order?.uid === user.uid &&
      ['pending','approved'].includes(order.status) && order.accepted === true && order.depositStatus !== 'received' &&
      visitor.amounts.includes(order.amount) &&
      (!FundedOffer.promotional(order.id) || FundedOffer.forOrder(order));
  }

  function drawTest(order) {
    if (testState.has(order.id) && testState.get(order.id).plan !== order.amount) testState.delete(order.id);
    const state = testState.get(order.id) || {};
    const quote = state.quote;
    const captured = state.captured === true;
    const busy = !!state.busy || gatewayOpen;
    byId('quote').hidden = !quote;
    byId('inr').textContent = quote ? inr.format(quote.amount / 100) : '';
    byId('rate').textContent = quote ? 'Account ' + inr.format(order.amount * (order.quantity || 1) * quote.usdInr) +
      ' · $1 = ' + inr.format(quote.usdInr) + ' · Frankfurter ' + quote.rateDate : '';
    if (quote) window.dispatchEvent(new CustomEvent('locked-rate',{detail:quote}));
    else window.dispatchEvent(new Event('clear-quote'));
    const message = byId('testMessage');
    message.textContent = state.message || '';
    message.dataset.status = state.phase || 'idle';
    const pay = byId('payTest');
    pay.hidden = captured || !!state.pendingResponse;
    pay.disabled = busy;
    pay.textContent = state.busy || (testing ? 'Test payment · ₹0 debit' : quote ? 'Pay ' + inr.format(quote.amount / 100) : 'Make Payment');
    pay.setAttribute('aria-busy', String(busy));
    byId('checkTest').disabled = busy;
  }


  async function requestTest(path, order, response) {
    const state = testState.get(order.id);
    if (!state || !eligible(order) || state.busy) return;
    state.busy = {checkout: 'Preparing checkout…', verify: 'Verifying payment…', status: 'Checking status…'}[path];
    state.phase = 'loading';
    state.message = path === 'verify' ? 'Waiting for server confirmation.' : 'Connecting to the payment service…';
    if (eligible(currentOrder()) && currentOrder().id === order.id) drawTest(order);
    try {
      let result;
      try {
        result = await paymentAPI(path, order.id, response);
      } catch (error) {
        if (path !== 'verify' || error.code !== 'connection-unavailable') throw error;
        if (!eligible(currentOrder()) || currentOrder().id !== order.id) return;
        state.message = 'Checking payment status. Please do not pay again.';
        drawTest(order);
        result = await paymentAPI('status', order.id);
      }
      // A lost verification response can be retried without opening a second checkout.
      if (path === 'status' && result.status === 'created' && state.pendingResponse &&
          state.quote?.order_id === result.order_id && eligible(currentOrder()) && currentOrder().id === order.id) {
        result = await paymentAPI('verify', order.id, state.pendingResponse);
      }
      const applied = FundedOffer.forOrder(order);
      const expected = FundedOffer.price(order.amount, applied, order).total;
      const expectedPaise = order.privateId && order.feePaise != null
        ? order.feePaise
        : Math.round(Math.round(expected * 100) * Math.round(result.usdInr * 100) / 100);
      if (!keyPattern.test(result.key) ||
          !/^order_[a-zA-Z0-9]+$/.test(result.order_id) ||
          !Number.isSafeInteger(result.amount) || result.amount <= 0 ||
          result.currency !== 'INR' || !Number.isFinite(result.usdInr) ||
          (result.quantity ?? 1) !== (order.quantity ?? 1) ||
          (result.resets ?? 0) !== (order.resets ?? 0) ||
          result.feeUsd !== expected || result.founding !== applied ||
          result.amount !== expectedPaise ||
          (state.quote && (state.quote.order_id !== result.order_id || state.quote.amount !== result.amount))) {
        throw new Error('Unable to confirm the INR amount.');
      }
      if (result.status === 'captured') {
        delete state.pendingResponse;
        state.quote = result;
        state.captured = true;
        if (!result.requiresReview) window.dispatchEvent(new Event('funded-receipt'));
        state.phase = 'success';
        state.message = testing
          ? (result.requiresReview ? 'Test capture flagged for review.' : 'Test payment verified. No money debited.')
          : result.requiresReview ? 'Payment under review. Contact support before retrying.' : 'Payment verified.';
      } else if (result.status === 'created' && path !== 'verify' && !state.pendingResponse && !state.captured) {
        await loadRazorpay();
        state.quote = result;
        state.phase = 'ready';
        state.message = 'Review the INR amount before opening Razorpay.';
      } else {
        state.phase = 'waiting';
        state.message = 'Capture pending. Check the payment again shortly.';
      }
    } catch (error) {
      if (!state.pendingResponse && !state.captured) delete state.quote;
      state.phase = 'error';
      state.message = error.message + (path === 'verify' ? ' Check the payment again.' : '');
    } finally {
      state.busy = '';
      if (currentOrder()?.id === order.id && eligible(currentOrder())) {
        drawTest(currentOrder());
        const panel = byId('gateway');
        const bounds = panel.getBoundingClientRect();
        if (bounds.top > 0 && bounds.top < innerHeight && bounds.bottom > innerHeight) {
          panel.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
        }
      }
    }
  }

  async function testAction(checkStatus) {
    const order = currentOrder();
    if (!eligible(order) || gatewayOpen) return;
    if (!testState.has(order.id)) testState.set(order.id, {plan: order.amount});
    const state = testState.get(order.id);
    if (state.busy || state.plan !== order.amount) return;
    if (checkStatus || state.pendingResponse || state.captured) return requestTest('status', order);
    if (!state.quote || state.quote.status==='created') {
      await requestTest('checkout', order);
      if (!state.quote || state.captured || state.pendingResponse || gatewayOpen ||
          currentOrder()?.id !== order.id || !eligible(currentOrder())) return;
    }

    // Open directly on the click, with the SDK loaded during the quote step.
    const quote = state.quote;
    if (quote.expiresAt && quote.expiresAt<=FundedOffer.now()) {
      state.message='Reservation expired. Reload to review the latest fee.';
      drawTest(order);
      return;
    }
    let settled = false;
    function closeGateway(message) {
      if (settled) return;
      settled = true;
      gatewayOpen = false;
      state.phase = 'waiting';
      state.message = message;
      if (eligible(currentOrder())) drawTest(currentOrder());
    }
    try {
      const gateway = new window.Razorpay({
        key: quote.key, order_id: quote.order_id, amount: quote.amount, currency: 'INR',
        name: testing ? 'FundedOne TEST' : 'FundedOne',
        description: (quote.founding ? 'Founding 100 · ' : '') + (order.quantity || 1)+' × '+FundedOffer.plans.get(order.amount).name +
          (order.resets ? ' · '+order.resets+' resets each' : ''),
        ...(quote.expiresAt ? {timeout:Math.ceil((quote.expiresAt-FundedOffer.now())/1000)} : {}),
        theme: {color: '#066643'},
        handler(response) {
          if (settled) return;
          closeGateway('Checking payment…');
          state.pendingResponse = response;
          requestTest('verify', order, response);
        },
        modal: {ondismiss: () => closeGateway('Checkout closed. Check the payment before retrying.')}
      });
      gateway.on('payment.failed', () => {
        if (settled) return;
        state.phase = 'error';
        state.message = 'Payment failed. Retry in Razorpay or close checkout.';
        if (eligible(currentOrder()) && currentOrder().id === order.id) drawTest(order);
      });
      gatewayOpen = true;
      state.message = 'Razorpay checkout is open.';
      state.phase = 'loading';
      drawTest(order);
      gateway.open();
    } catch {
      closeGateway('Unable to open Razorpay. Check the payment and try again.');
    }
  }

  byId('payTest').onclick = () => testAction(false);
  byId('checkTest').onclick = () => testAction(true);

  return {eligible, draw:drawTest, pay:() => testAction(false)};
}
