(() => {
  const dialog = document.getElementById('notice48');
  if (typeof dialog?.showModal !== 'function') return;
  const open = () => { if (!dialog.open) dialog.showModal(); };
  document.querySelectorAll('[data-notice48]').forEach(control => {
    control.addEventListener('click', event => { event.preventDefault(); open(); });
  });
  if (!document.querySelector('.page-index')) return;
  dialog.addEventListener('close', () => {
    try { sessionStorage.setItem('twsInvestorNotice48', 'seen'); } catch {}
  });
  let seen = false;
  try { seen = sessionStorage.getItem('twsInvestorNotice48') === 'seen'; } catch {}
  if (!seen) open();
})();
