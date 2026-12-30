'use strict';

// Only repeat reads. A lost response to a purchase or transfer can still mean success.
const FundedConnection = (() => {
  const origin = 'https://fundedone-payment-backend.onrender.com/';
  const transient = new Set([502, 503, 504]);
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

  function repeatable(path, body) {
    if (path === 'partners') return ['dashboard', 'admin'].includes(body?.action);
    if (path === 'private') return body?.action === 'view';
    return ['rate', 'offer', 'onboarding/status', 'status', 'health'].includes(path);
  }

  async function request(path, options = {}, onWait) {
    const safe = repeatable(path, options.body && JSON.parse(options.body));
    const deadline = Date.now() + 95000;
    const notice = onWait && setTimeout(onWait, 3500);
    try {
      for (let attempt = 0; attempt < 12; attempt++) {
        const remaining = deadline - Date.now();
        if (remaining <= 0) break;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), Math.min(remaining, safe ? 22000 : 90000));
        try {
          const response = await fetch(origin + path, {
            ...options, cache: 'no-store', signal: controller.signal
          });
          if (!transient.has(response.status)) {
            const data = await response.json().catch(() => null);
            if (data && typeof data === 'object') return {response, data};
            if (!response.ok) throw Error('Service request failed (HTTP ' + response.status + ').');
          }
        } catch (error) {
          if (!(error instanceof TypeError) && !['AbortError', 'TimeoutError'].includes(error.name)) throw error;
        } finally {
          clearTimeout(timeout);
        }
        if (!safe || attempt === 11) break;
        await pause(Math.min(1000 * 2 ** attempt, 10000, Math.max(0, deadline - Date.now())));
      }
      const message = safe ? 'Connection unavailable. Please retry.' :
        'Confirmation unavailable. Check the latest status before submitting again.';
      throw Object.assign(new Error(message), {code: 'connection-unavailable'});
    } finally {
      if (notice) clearTimeout(notice);
    }
  }
  return {request};
})();
