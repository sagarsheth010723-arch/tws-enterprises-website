'use strict';

// Public plans and the signed-in checkout use the same cards and USD limits.
const FundedPlans = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0
  });
  const money = amount => dollars.format(amount);
  const motionOff = () => reduced.matches || document.documentElement.hasAttribute('data-paused');

  function terms(amount, order) {
    const plan = FundedOffer.plans.get(amount);
    const pro = amount >= 250000;
    const fee = order?.feeUsd ?? (FundedOffer.enabled() ? FundedOffer.price(amount).total : null);
    const drawdown = pro ? 7.5 : 4;
    const loss = amount * drawdown / 100;
    const daily = pro ? null : amount / 100;
    return {
      name:plan.name, series:pro ? 'Professional' : 'Starter', pro, fee, loss, drawdown, daily,
      floor:loss===null ? null : amount-loss, reset:plan.regular,
      hold:pro ? '5 minutes' : '15 minutes', cooldown:pro ? '60 minutes' : '120 minutes'
    };
  }

  function figures(amount, order) {
    if (order?.privateId) return [
      ['Private fee','',order.feeUsd],['Max loss','',order.riskTerms.maxLossUsd],
      ['Lock equity','',order.riskTerms.lockEquityUsd]
    ];
    if (order && !/^F4F?_/.test(order.id)) {
      const old=FundedOffer.price(amount,FundedOffer.forOrder(order),order);
      return [[FundedOffer.legacy(order)?'Original deposit':'Original fee','',old.total],
        ['Original daily limit','5%',amount/20],['Original overall limit','20%',amount/5]];
    }
    const t=terms(amount,order);
    return [
      [!order && FundedOffer.active() ? 'Founding fee' : 'One-time fee','',t.fee],
      ['Max loss',t.drawdown+'%',t.loss],
      ['Lock equity','',t.floor]
    ];
  }

  function rules(host, amount, order) {
    if (!host) return;
    const t=terms(amount,order);
    const signature=String(amount);
    if (host.dataset.signature===signature) return;
    host.dataset.signature=signature;
    const top=element('div','rule-top');
    const title=element('strong','rule-name',t.name+' · '+money(amount));
    title.setAttribute('aria-live','polite');
    top.append(title,element('span','rule-series',t.series+' Series'));
    const risk=element('div','risk-pair');
    const daily=element('div','risk-day');
    daily.append(
      element('span','','Daily loss limit'),
      element('strong','',t.pro?'No daily cap':'1% · '+money(t.daily)),
      element('p','',t.pro?'The total limit applies at all times, including overnight.':'Day one example. At 1% of the day’s opening balance, positions close and trading pauses until the next trading day. No reset fee.')
    );
    const overall=element('div','risk-all');
    overall.append(
      element('span','','Static drawdown'),
      element('strong','',t.drawdown+'% · '+money(t.loss)),
      element('p','','At '+money(t.floor)+' equity or below, positions close and the account locks. The floor stays fixed as profits grow.')
    );
    risk.append(daily,overall);
    const stats=element('dl','rule-stats');
    const items=[
      ['session','Trading style',t.pro?'Intraday + swing':'Intraday only'],
      ['time','Minimum hold',t.hold.replace(' minutes',' min')],
      ['stack','Open positions',t.pro?'Up to 10':'1 at a time'],
      ['bars','Daily trades',t.pro?'Unlimited':'Up to 10']
    ];
    for (const [icon,label,value] of items) {
      const card=element('div','rule-stat');
      const term=element('dt','',label);
      const mark=element('i','rule-symbol rs-'+icon);
      mark.setAttribute('aria-hidden','true');
      term.append(mark);
      card.append(term,element('dd','',value));
      stats.append(card);
    }
    const pause=element('div','rule-pause');
    pause.append(element('span','','After 3 consecutive losses'),element('strong','',t.cooldown+' cooldown'));
    const extra=element('details','rule-more');
    extra.append(element('summary','','Re-entry, news & account rules'));
    const rows=[
      ['NSE options','Wait 15 minutes after a full exit before trading the same contract in either direction.'],
      ['COMEX','No re-entry delay. The loss cooldown still applies.'],
      ['High-impact news',t.pro?'Trading allowed within risk limits.':'No fresh entries from 15 minutes before to 15 minutes after a scheduled release.'],
      ['Holding period',t.pro?'Overnight and weekend holds allowed until the monthly contract cutoff.':'Close at least 15 minutes before the market closes.'],
      ['Early exits','The hold applies to winning and losing trades. Protective stop-loss and forced risk exits can close a position sooner.'],
      ['Order types','Market entries only. Stop-loss and take-profit orders are allowed on open trades.'],
      ['Trading conduct','No scalping, automated trading, copying, account sharing or hedging the same instrument.'],
      ['Loss cooldown','Manage or close existing positions during the pause. New entries resume once all restrictions clear.'],
      ['Reactivation','After an overall lock, use a prepaid reset or contact support to reactivate for '+money(t.reset)+'.'],
      ['Profit share','100% of eligible net profits. Settlement every Saturday.'],
      ['Bank transfer','Within 24–48 hours of Saturday settlement for verified withdrawals.'],
      ['Loss liability','FundedOne does not collect additional trading losses from you.']
    ];
    const table=element('table','');
    const body=element('tbody','');
    for (const [label,value] of rows) {
      const row=element('tr','');
      const heading=element('th','',label);
      heading.scope='row';
      row.append(heading,element('td','',value));
      body.append(row);
    }
    table.append(body);
    extra.append(table);
    const link=element('a','','Full rules ↗');
    link.href='funded-policies.html#rules';
    link.target='_blank';
    link.rel='noopener';
    const footer=element('div','rule-bottom');
    footer.append(extra,link);
    const note=element('p','rule-disclosure','Account equity includes open and closed P&L and charges. An overall lock overrides a daily pause. Without a prepaid reset, reactivation costs '+money(t.reset)+' after an overall lock.');
    host.replaceChildren(top,risk,stats,pause,footer,note);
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
      row.append(caption, element('b', 'fo-value', value===null ? '—' : money(value)));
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
    const panel=element('div','plan-terms');
    host.after(panel);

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
          ? money(amount) + '. ' + figures(amount).map(([label, , v]) => label + ' ' + (v===null?'pending':money(v))).join('. ') + '. Show front'
          : money(amount) + ' account. Show limits');
      };
      const tab = button('fo-tab', 'Select ' + money(amount), '$'+amount/1000+'K');
      tab.append(element('span','tier-name',FundedOffer.plans.get(amount).name));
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
      rules(panel,amount);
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
      rules(panel,amounts[active]);
      prices.replaceChildren(metrics(amounts[active]));
      cards.forEach(({pass},i)=>pass.querySelector('.fo-metrics').replaceWith(metrics(amounts[i])));
    });
    return amount => {
      if (amounts.includes(amount)) select(amounts.indexOf(amount));
    };
  }

  return {create, front, metrics, figures, rules, terms};
})();
