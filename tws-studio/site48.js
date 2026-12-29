(() => {
  const dialog = document.getElementById('notice48');
  if (!dialog) return;

  const check = document.getElementById('twsDiscCheck');
  const accept = document.getElementById('twsDiscAccept');
  const decline = document.getElementById('twsDiscDecline');
  const text = document.getElementById('twsDiscBody');
  const entry = document.getElementById('page42');
  const key = 'tws_disclaimer_accepted';
  const version = '2026-12';
  const validFor = 30 * 24 * 60 * 60 * 1000;
  let acceptedHere = false;
  let trigger;

  function remember() {
    acceptedHere = true;
    try {
      localStorage.setItem(key, JSON.stringify({ v: version, t: Date.now() }));
    } catch {
      try { sessionStorage.setItem(key, JSON.stringify({ v: version, t: Date.now() })); } catch {}
    }
  }

  function accepted() {
    if (acceptedHere) return true;
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        const saved = JSON.parse(window[name].getItem(key));
        const age = Date.now() - saved?.t;
        if (saved?.v === version && typeof saved.t === 'number' && age >= 0 && age < validFor) return true;
      } catch {}
    }
    return false;
  }

  function hide(restoreFocus = false) {
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    if (restoreFocus) {
      const destination = trigger?.isConnected ? trigger : entry;
      if (destination === entry && !entry.hasAttribute('tabindex')) entry.tabIndex = -1;
      destination?.focus({ preventScroll: true });
    }
  }

  function open(control) {
    trigger = control;
    check.checked = false;
    accept.disabled = true;
    if (typeof dialog.showModal === 'function') {
      if (dialog.open && !dialog.matches(':modal')) dialog.close();
      if (!dialog.open) dialog.showModal();
      document.documentElement.classList.add('tws-disc-ready');
    } else {
      dialog.setAttribute('open', '');
    }
    text.scrollTop = 0;
    text.focus({ preventScroll: true });
  }

  dialog.addEventListener('cancel', event => event.preventDefault());
  check.addEventListener('change', () => { accept.disabled = !check.checked; });
  accept.addEventListener('click', () => {
    if (!check.checked) return;
    remember();
    hide(true);
  });
  decline.addEventListener('click', () => { location.assign('https://www.google.com'); });

  document.querySelectorAll('[data-notice48], a[href="#notice48"]').forEach(control => {
    control.addEventListener('click', event => {
      event.preventDefault();
      open(control);
    });
  });

  // The two links in the disclosure open read-only information, with no site navigation or forms.
  const reference = new URLSearchParams(location.search).get('notice-reference') === '1';
  const disclaimer = entry?.classList.contains('page-disclaimer');
  const contact = entry?.classList.contains('page-contact');
  if (reference && (disclaimer || contact)) {
    document.documentElement.classList.add('tws-notice-reference');
    hide();
  } else if (accepted()) {
    hide();
  } else {
    open();
  }

  // Recheck on back/forward restores, since the browser can restore an older copy of the page.
  addEventListener('pageshow', event => {
    if (!event.persisted || document.documentElement.classList.contains('tws-notice-reference')) return;
    if (accepted()) hide();
    else open();
  });
})();
