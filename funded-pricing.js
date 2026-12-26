'use strict';

const FundedOffer = (() => {
  const end = Date.parse('2027-01-02T00:00:00+05:30');
  const active = () => Date.now() < end;
  const prefix = 'NY27_';

  // Keep the existing Firestore schema. A request's server timestamp determines
  // its eligibility, independent of when an administrator reviews the request.
  function forOrder(order) {
    if (!order.id.startsWith(prefix)) return false;
    const time = order.createdAt?.toMillis?.() ?? order.createdAt?.seconds * 1000;
    return Number.isFinite(time) && time < end;
  }

  function price(amount, applied = active()) {
    const deposit = amount / 10;
    const discount = applied ? deposit * 30 / 100 : 0;
    return {deposit, discount, total:deposit - discount};
  }

  function linkFor(plan) {
    return 'funded-payment.html?plan=' + plan;
  }

  function openRequest(orders, amount) {
    return orders.find(row => row.amount === amount && forOrder(row) &&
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

  return {end, active, prefix, price, forOrder, openRequest, linkFor, bindExpiry};
})();
