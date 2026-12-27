'use strict';

const FundedOffer = (() => {
  const end = Date.parse('2027-01-02T00:00:00+05:30');
  const active = () => Date.now() < end;
  const prefix = 'F2NY_';
  const promotional = id => /^(NY27_|F2NY_)/.test(id);
  const legacy = order => order && !/^(F2_|F2NY_)/.test(order.id);
  const percent = amount => ({5000:3.5,10000:3,25000:2,40000:1})[amount];

  // Keep the existing Firestore schema. A request's server timestamp determines
  // its eligibility, independent of when an administrator reviews the request.
  function forOrder(order) {
    if (!promotional(order.id)) return false;
    const time = order.createdAt?.toMillis?.() ?? order.createdAt?.seconds * 1000;
    return Number.isFinite(time) && time < end;
  }

  function price(amount, applied = active(), order) {
    const deposit = legacy(order) ? amount / 10 : amount * percent(amount) / 100;
    const discount = applied ? deposit * 30 / 100 : 0;
    return {deposit, discount, total:deposit - discount};
  }

  function linkFor(plan) {
    return 'funded-payment.html?plan=' + plan;
  }

  function openRequest(orders, amount) {
    return orders.find(row => row.amount === amount && !legacy(row) && forOrder(row) &&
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
