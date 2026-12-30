'use strict';

// Public plans and the signed-in checkout use the same cards and USD limits.
const FundedPlans = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0
  });
  const money = amount => dollars.format(amount);
  const motionOff = () => reduced.matches || document.documentElement.hasAttribute('data-paused');

  function figures(amount, order) {
    return [
      FundedOffer.legacy(order) ? ['Original deposit', '10%', amount / 10] :
        [order ? 'One-time fee' : FundedOffer.active() ? 'Founding fee' : 'One-time fee', '',
          FundedOffer.price(amount,order ? FundedOffer.forOrder(order) : FundedOffer.active(),order).total],
      ['Daily risk limit', '5%', amount / 20],
      ['Overall loss limit', '20%', amount / 5]
    ];
  }

  function element(tag, name, text) {
    const node = document.createElement(tag);
    node.className = name;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(name, label, text) {
    const node = element('button', name, text);
    node.type = 'button';
    node.setAttribute('aria-label', label);
    return node;
  }

  function front(amount) {
    const face = element('span', 'fo-face');
    face.dataset.amount = amount;
    const logo = element('img', 'fo-mark');
    logo.src = 'fo-brand-720.webp';
    logo.alt = 'FundedOne';
    logo.draggable = false;
    face.append(
      element('span', 'fo-waves'), element('span', 'fo-crystal'), logo,
      element('span', 'fo-caption', FundedOffer.plans.get(amount)?.name || 'Account size'),
      element('b', 'fo-amount', money(amount)),
      element('span', 'fo-platform', 'MT5   /   USD')
    );
    return face;
  }

  function metrics(amount, order) {
    const list = element('span', 'fo-metrics');
    for (const [label, percent, value] of figures(amount, order)) {
      const row = element('span', 'fo-limit');
      const caption = element('span', 'fo-label', label + ' ');
      caption.append(element('span', 'fo-percent', percent));
      row.append(caption, element('b', 'fo-value', !order && !percent && !FundedOffer.enabled() ? '—' : money(value)));
      list.append(row);
    }
    return list;
  }

  function create(host, {amounts, initial, onSelect, onBuy}) {
    const root = element('div', 'fo-wallet');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Choose an account size in US dollars');
    const stage = element('div', 'fo-stage');
    const arrows = element('div', 'fo-switch');
    const tabs = element('div', 'fo-tabs');
    const previous = button('fo-nav', 'Previous plan', '←');
    const next = button('fo-nav', 'Next plan', '→');
    arrows.append(previous, tabs, next);
    const strip = element('div', 'fo-quote');
    const prices = element('div', 'fo-prices');
    prices.setAttribute('aria-live', 'polite');
    prices.setAttribute('aria-atomic', 'true');
    const buy = element(onBuy ? 'button' : 'a', 'fo-buy', 'Buy Account');
    if (onBuy) {
      buy.type = 'button';
      buy.onclick = () => onBuy(amounts[active]);
    } else {
      buy.target = '_blank';
      buy.rel = 'noopener';
    }
    const prompt = matchMedia('(pointer: coarse)').matches
      ? 'Swipe to switch plans · Tap for limits'
      : 'Click the card for limits';
    const hint = element('span', 'fo-hint', prompt);
    strip.append(prices, buy);
    root.append(stage, hint, arrows, strip);
    host.replaceChildren(root);

    let active = -1;
    const cards = amounts.map((amount, index) => {
      const pass = button('fo-pass', 'Select ' + money(amount));
      const turn = element('span', 'fo-turn');
      const back = element('span', 'fo-back');
      back.dataset.amount = amount;
      back.append(element('b', 'fo-back-title', money(amount) + ' account'), metrics(amount));
      turn.append(front(amount), back);
      pass.append(turn);
      pass.value = amount;
      pass.onclick = () => {
        if (index !== active) return select(index);
        const flipped = pass.classList.toggle('is-back');
        hint.textContent = flipped ? 'Flip back to account size' : prompt;
        pass.setAttribute('aria-label', flipped
          ? money(amount) + '. ' + figures(amount).map(([label, , v]) => label + ' ' + money(v)).join('. ') + '. Show front'
          : money(amount) + ' account. Show limits');
      };
      const tab = button('fo-tab', 'Select ' + money(amount), '$'+amount/1000+'K');
      tab.onclick = () => select(index);
      stage.append(pass);
      tabs.append(tab);
      return {pass, tab};
    });

    function select(index) {
      if (index === active) return;
      const returnFocus = stage.contains(document.activeElement);
      const previousIndex = active;
      active = (index + amounts.length) % amounts.length;
      const amount = amounts[active];
      root.dataset.amount = amount;
      tabs.style.setProperty('--selected', active);
      hint.textContent = prompt;
      cards.forEach(({pass, tab}, i) => {
        const slot = (i - active + amounts.length + 2) % amounts.length - 2;
        // Park the fourth card behind the deck instead of flying it across the front.
        const hidden = Math.abs(slot) >= 2;
        pass.dataset.slot = hidden ? -2 : slot;
        pass.inert = hidden;
        pass.tabIndex = slot === 0 ? 0 : -1;
        pass.classList.remove('is-back');
        pass.setAttribute('aria-label', slot === 0
          ? money(amount) + ' account. Show limits' : 'Select ' + money(amounts[i]));
        tab.setAttribute('aria-pressed', String(slot === 0));
      });
      if (returnFocus) cards[active].pass.focus({preventScroll: true});
      prices.replaceChildren(metrics(amount));
      buy.setAttribute('aria-label', 'Buy Account for ' + money(amount));
      if (!onBuy) buy.href = FundedOffer.linkFor(amount);
      if (previousIndex >= 0 && !motionOff()) {
        for (const [i, value] of prices.querySelectorAll('.fo-value').entries()) {
          value.animate([{opacity: 0, transform: 'translateY(7px)'}, {opacity: 1, transform: 'none'}],
            {duration: 270, delay: i * 42, fill: 'backwards', easing: 'ease-out'});
        }
      }
      onSelect?.(amount);
    }

    previous.onclick = () => select(active - 1);
    next.onclick = () => select(active + 1);
    root.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const direction = {ArrowLeft: -1, ArrowRight: 1}[event.key];
      if (!direction) return;
      event.preventDefault();
      select(active + direction);
      if (tabs.contains(event.target)) cards[active].tab.focus({preventScroll: true});
    };

    // Drag with a mouse or finger. Leave vertical gestures to page scrolling.
    let drag;
    let suppressClick = false;
    function resetTilt() {
      for (const property of ['--tilt-x','--tilt-y','--glint-x','--glint-y']) {
        stage.style.removeProperty(property);
      }
    }
    stage.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
    };
    stage.onpointermove = event => {
      if (!event.isPrimary) return;
      if (drag && event.pointerId === drag.id) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved) {
          if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 7) {
            drag = null;
            return;
          }
          if (Math.abs(dx) < 7) return;
          stage.setPointerCapture(event.pointerId);
          stage.classList.add('is-dragging');
          drag.moved = true;
          resetTilt();
        }
        if (!motionOff()) stage.style.setProperty('--drag', Math.max(-105, Math.min(105, dx * .65)) + 'px');
      } else if (event.pointerType === 'mouse' && !motionOff()) {
        const box = stage.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        stage.style.setProperty('--tilt-x', (0.5 - y) * 10 + 'deg');
        stage.style.setProperty('--tilt-y', (x - 0.5) * 15 + 'deg');
        stage.style.setProperty('--glint-x', x * 100 + '%');
        stage.style.setProperty('--glint-y', y * 100 + '%');
      }
    };
    function release(event) {
      // Touch capture moves from the pressed card to the stage during a swipe.
      if (event.type === 'lostpointercapture' && event.target !== stage) return;
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const moved = drag.moved;
      drag = null;
      stage.classList.remove('is-dragging');
      stage.style.removeProperty('--drag');
      if (moved && event.type === 'pointerup') {
        suppressClick = true;
        if (Math.abs(dx) >= 32) select(active - Math.sign(dx));
      }
    }
    stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = release;
    stage.onpointerleave = event => {
      resetTilt();
      if (event.pointerType === 'mouse' && !drag?.moved) drag = null;
    };
    stage.addEventListener('click', event => {
      if (suppressClick && event.detail) {
        event.stopPropagation();
        suppressClick = false;
      }
    }, true);
    let wheel = 0;
    let lastMove = 0;
    stage.addEventListener('wheel', event => {
      if (event.ctrlKey || drag) return;
      const horizontal = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!horizontal || (!event.shiftKey && Math.abs(horizontal) <= Math.abs(event.deltaY))) return;
      event.preventDefault();
      if (event.timeStamp - lastMove > 180) wheel = 0;
      lastMove = event.timeStamp;
      if (Math.abs(wheel) >= 28) return;
      wheel += horizontal * (event.deltaMode === 1 ? 16 : 1);
      if (Math.abs(wheel) >= 28) select(active + Math.sign(wheel));
    }, {passive: false});

    select(Math.max(0, amounts.indexOf(initial)));
    FundedOffer.bindExpiry(()=>{
      prices.replaceChildren(metrics(amounts[active]));
      cards.forEach(({pass},i)=>pass.querySelector('.fo-metrics').replaceWith(metrics(amounts[i])));
    });
    return amount => {
      if (amounts.includes(amount)) select(amounts.indexOf(amount));
    };
  }

  return {create, front, metrics, figures};
})();
