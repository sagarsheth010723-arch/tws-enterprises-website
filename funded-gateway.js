'use strict';

// Both payment views use the same quote validation, verification and retry state.
function createFundedGateway({session, currentOrder}) {
  const byId = id => document.getElementById(id);
  // Test checkout only. Backend independently enforces TEST_UID and payment verification.
  const paymentTester = 'DUR1rIrNP1aOk40CKWxpABst22g2';
  let razorpayLoader;
  async function paymentAPI(path, orderId, extra = {}) {
    const user = session()?.auth.currentUser;
    if (!user || user.uid !== paymentTester || !user.emailVerified) throw new Error('Test access required');
    const response = await fetch('https://fundedone-payment-backend.onrender.com/'+path, {
      method:'POST', headers:{Authorization:'Bearer '+await user.getIdToken(), 'Content-Type':'application/json'},
      body:JSON.stringify({...extra,orderId}), signal:AbortSignal.timeout(90000)
    });
    const result = await response.json();
    if (!response.ok || result.mode !== 'test') throw new Error(result.error || 'Test service unavailable');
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
    return user?.uid === paymentTester && user.emailVerified && order?.uid === user.uid &&
      order.status === 'approved' && order.accepted === true && order.depositStatus !== 'received' &&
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
    byId('rate').textContent = quote ? '1 USD = ' + inr.format(quote.usdInr) : '';
    const message = byId('testMessage');
    message.textContent = state.message || '';
    message.dataset.status = state.phase || 'idle';
    const pay = byId('payTest');
    pay.hidden = captured || !!state.pendingResponse;
    pay.disabled = busy;
    pay.textContent = state.busy || (quote ? 'Pay ' + inr.format(quote.amount / 100) + ' · Test' : 'Prepare test checkout');
    pay.setAttribute('aria-busy', String(busy));
    byId('checkTest').disabled = busy;
  }

  // Test captures are separate from the actual Firestore deposit confirmation.
  async function requestTest(path, order, response) {
    const state = testState.get(order.id);
    if (!state || !eligible(order) || state.busy) return;
    state.busy = {checkout: 'Preparing checkout…', verify: 'Verifying payment…', status: 'Checking status…'}[path];
    state.phase = 'loading';
    state.message = path === 'verify' ? 'Waiting for server confirmation.' : 'Connecting to the test payment service…';
    if (eligible(currentOrder()) && currentOrder().id === order.id) drawTest(order);
    try {
      let result = await paymentAPI(path, order.id, response);
      // A lost verification response can be retried without opening a second checkout.
      if (path === 'status' && result.status === 'created' && state.pendingResponse &&
          state.quote?.order_id === result.order_id && eligible(currentOrder()) && currentOrder().id === order.id) {
        result = await paymentAPI('verify', order.id, state.pendingResponse);
      }
      const applied = FundedOffer.forOrder(order);
      const expected = FundedOffer.price(order.amount, applied, order).total;
      if (!/^rzp_test_[a-zA-Z0-9]+$/.test(result.key) ||
          !/^order_[a-zA-Z0-9]+$/.test(result.order_id) ||
          !Number.isSafeInteger(result.amount) || result.amount <= 0 ||
          result.currency !== 'INR' || !Number.isFinite(result.usdInr) ||
          (result.discountPercent ?? 0) !== (applied ? 30 : 0) ||
          result.amount !== Math.round(Math.round(expected * 100) * Math.round(result.usdInr * 100) / 100) ||
          (state.quote && (state.quote.order_id !== result.order_id || state.quote.amount !== result.amount))) {
        throw new Error('Unable to confirm the test amount.');
      }
      if (result.status === 'captured') {
        delete state.pendingResponse;
        state.quote = result;
        state.captured = true;
        state.phase = 'success';
        state.message = 'Test payment verified. Your actual payment still needs confirmation.';
      } else if (result.status === 'created' && path !== 'verify' && !state.pendingResponse && !state.captured) {
        await loadRazorpay();
        state.quote = result;
        state.phase = 'ready';
        state.message = 'Review the test amount before opening Razorpay.';
      } else {
        state.phase = 'waiting';
        state.message = 'Capture pending. Check the test payment again shortly.';
      }
    } catch (error) {
      if (!state.pendingResponse && !state.captured) delete state.quote;
      state.phase = 'error';
      state.message = error.message + (path === 'verify' ? ' Check the test payment again.' : '');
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

  function testAction(checkStatus) {
    const order = currentOrder();
    if (!eligible(order) || gatewayOpen) return;
    if (!testState.has(order.id)) testState.set(order.id, {plan: order.amount});
    const state = testState.get(order.id);
    if (state.busy || state.plan !== order.amount) return;
    if (checkStatus || state.pendingResponse || state.captured) return requestTest('status', order);
    if (!state.quote) return requestTest('checkout', order);

    // Open directly on the click, with the SDK loaded during the quote step.
    const quote = state.quote;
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
        name: 'FundedOne TEST',
        description: quote.discountPercent === 30 ? 'Test payment · 30% off applied' : 'Simulated payment only',
        theme: {color: '#066643'},
        handler(response) {
          if (settled) return;
          closeGateway('Checking test payment…');
          state.pendingResponse = response;
          requestTest('verify', order, response);
        },
        modal: {ondismiss: () => closeGateway('Checkout closed. Check the test payment before retrying.')}
      });
      gateway.on('payment.failed', () => {
        if (settled) return;
        state.phase = 'error';
        state.message = 'Test payment failed. Retry in Razorpay or close checkout.';
        if (eligible(currentOrder()) && currentOrder().id === order.id) drawTest(order);
      });
      gatewayOpen = true;
      state.message = 'Razorpay test checkout is open.';
      state.phase = 'loading';
      drawTest(order);
      gateway.open();
    } catch {
      closeGateway('Unable to open Razorpay. Check the test payment and try again.');
    }
  }

  byId('payTest').onclick = () => testAction(false);
  byId('checkTest').onclick = () => testAction(true);

  return {eligible, draw:drawTest};
}
