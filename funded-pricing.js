'use strict';

const FundedOffer = (() => {
  const end = Date.parse('2027-01-02T00:00:00+05:30');
  const active = () => Date.now() < end;
  const prefix = 'F3NY_';
  const promotional = id => /^(NY27_|F2NY_|F3NY_)/.test(id);
  const legacy = order => order && !/^(F2_|F2NY_|F3_|F3NY_)/.test(order.id);
  const percent = amount => ({5000:5,10000:3.75,25000:3,40000:2})[amount];

  // Keep the existing Firestore schema. A request's server timestamp determines
  // its eligibility, independent of when an administrator reviews the request.
  function forOrder(order) {
    if (!promotional(order.id)) return false;
    const time = order.createdAt?.toMillis?.() ?? order.createdAt?.seconds * 1000;
    return Number.isFinite(time) && time < end;
  }

  function price(amount, applied = active(), order) {
    const oldFees = {5000:175,10000:300,25000:500,40000:400};
    let deposit = amount * percent(amount) / 100;
    if (legacy(order)) deposit = amount / 10;
    else if (order?.id.startsWith('F2')) deposit = oldFees[amount];
    const discount = applied ? deposit * 30 / 100 : 0;
    return {deposit, discount, total:deposit - discount};
  }

  function linkFor(plan) {
    return 'funded-payment.html?plan=' + plan;
  }

  function openRequest(orders, amount) {
    return orders.find(row => row.amount === amount && (row.id.startsWith(prefix) ? forOrder(row) : row.id.startsWith("F3_")) &&
      row.depositStatus !== 'received' && row.accepted === true &&
      (row.status === 'approved' || row.status === 'pending'));
  }

  function bindExpiry(render) {
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      render(active());
      const remaining = end - Date.now();
      if (remaining > 0) timer = setTimeout(refresh, Math.min(remaining, 2147483647));
    };
    addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    refresh();
  }

  return {percent, legacy, promotional, end, active, prefix, price, forOrder, openRequest, linkFor, bindExpiry};
})();
