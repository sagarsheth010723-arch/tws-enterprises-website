const services = {
  portfolio: {
    name: 'Portfolio Management',
    copy: 'Explore equity, futures and mutual funds, including SIPs, for your short, medium and long-term investment goals.',
    label: 'Minimum investment',
    value: '₹50 lakh',
    fields: {
      'Investment horizon': ['Short term', 'Medium term', 'Long term', 'A mix of horizons'],
      'Investment focus': ['Equity', 'Futures', 'Mutual funds / SIPs', 'Diversified portfolio', 'Still exploring']
    }
  },
  demat: {
    name: 'Demat Handling',
    copy: 'Explore managed futures and options trades with defined setups, position sizes and risk limits.',
    label: 'Minimum capital',
    value: '₹2 lakh',
    fields: {
      'F&O experience': ['New to F&O', 'Under 1 year', '1–3 years', 'More than 3 years'],
      'Area of interest': ['Risk management', 'Position sizing', 'Trade execution', 'Service process']
    }
  },
  advisory: {
    name: 'Trading Advisory',
    copy: 'Get futures and options trade setups. You decide which trades to take and place the orders yourself.',
    label: 'Scope',
    value: 'F&O setups only',
    fields: {
      'Setup type': ['Futures', 'Options', 'Both futures and options'],
      'Preferred market': ['Index derivatives', 'Stock derivatives', 'Both', 'Still exploring']
    }
  }
};

const icons = {
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  play: '<path d="M6 4v16l13-8Z" fill="currentColor"/>',
  phone: '<path d="M8 3H5q-2 0-2 2c0 8 8 16 16 16q2 0 2-2v-3l-5-2-2 2q-4-2-6-6l2-2z"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  compare: '<path d="M3 8h18l-5-5m5 13H3l5 5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  portfolio: '<path d="M10 3a9 9 0 1 0 11 11H10Z"/><path d="M13 2v9h9a10 10 0 0 0-9-9Z"/>',
  demat: '<path d="M5 7V3m0 13v4m7-10V6m0 11v5m7-17V1m0 12v4"/><rect x="3" y="7" width="4" height="9" rx="1"/><rect x="10" y="10" width="4" height="7" rx="1"/><rect x="17" y="5" width="4" height="8" rx="1"/>',
  advisory: '<circle cx="11" cy="11" r="8"/><path d="m17 17 5 5M6 13l4-4 3 3 3-4"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon">${icons[name]}</svg>`;
}
const get = selector => document.querySelector(selector);
document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
const call = 'tel:+' + tws.phone.replace(/\D/g, '');
const second = tws.whatsapp.replace(/\D/g, '');
const chat = 'https://wa.me/' + second;
get('[data-call]').href = call;
get('[data-call]').setAttribute('aria-label', 'Call ' + tws.phone);
get('#year').textContent = new Date().getFullYear();
get('#career').href = 'mailto:' + tws.email.Careers;
get('.phones').innerHTML = `
  <a href="tel:+${second}">${tws.whatsapp}</a>
  <a href="${call}">${tws.phone}</a>
  <a class="green" href="${chat}" target="_blank" rel="noopener">WhatsApp ${icon('external')}</a>`;
get('.quick').innerHTML = `
  <a href="tel:+${second}">${tws.whatsapp}</a>
  <a href="${call}">${tws.phone}</a>
  <a href="mailto:${tws.email.Enquiries}">${tws.email.Enquiries}</a>`;
for (const [team, address] of Object.entries(tws.email)) {
  get('.emails').insertAdjacentHTML('beforeend', `<a href="mailto:${address}"><span>${team}</span>${address}${icon('external')}</a>`);
}
for (const link of document.querySelectorAll('[data-social]')) {
  const network = link.dataset.social;
  const url = tws.social[network];
  link.href = url || 'https://twitter.com/intent/tweet?url=https%3A%2F%2Ftwsenterprises.in%2F';
  link.title = url ? 'TWS on ' + network : 'Share TWS on Twitter';
  link.setAttribute('aria-label', link.title);
}
for (const office of tws.offices) {
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(office.address);
  get('#offices').insertAdjacentHTML('beforeend', `
    <article>
      <div class="office-type">${icon('pin')} ${office.type}</div>
      <h3>${office.name}</h3><address>${office.address}</address>
      <a class="green" href="${maps}" target="_blank" rel="noopener">View on map ${icon('external')}</a>
    </article>`);
}
for (const [key, service] of Object.entries(services)) {
  get('#links').insertAdjacentHTML('beforeend', `<a href="#${key}">${service.name}</a>`);
  get('#cards').insertAdjacentHTML('beforeend', `
    <button class="service" type="button" data-service="${key}" aria-pressed="${key === 'portfolio'}">
      <span class="mark">${icon(key)}</span>
      <span class="service-info"><strong>${service.name}</strong>
        <span>${service.label === 'Scope' ? service.value : 'From ' + service.value}</span>
      </span>
      <span class="service-arrow">${icon('external')}</span>
    </button>`);
}
function select(label, choices) {
  return `<label>${label}<select name="${label}" required>
    <option value="">Select an option</option>
    ${choices.map(option => `<option>${option}</option>`).join('')}
  </select></label>`;
}

function buildForm(form, service) {
  const fields = service
    ? Object.entries(service.fields).map(([label, choices]) => select(label, choices)).join('')
    : select('Department', Object.keys(tws.email));
  form.innerHTML = `
    <label>Full name<input name="Name" required autocomplete="name" maxlength="80" pattern=".*\\S.*" placeholder="Your name"></label>
    <label>Phone number<input name="Phone" required type="tel" autocomplete="tel" maxlength="22" placeholder="+91 00000 00000"></label>
    <label class="${service ? 'wide' : ''}">Email address<input type="email" name="Email" required maxlength="120" autocomplete="email" placeholder="you@example.com"></label>
    ${fields}
    <label class="wide">Your question<textarea required name="Question" maxlength="450" rows="3" placeholder="What would you like to know?"></textarea></label>
    <label class="consent wide"><input type="checkbox" required><span>I agree to be contacted about this enquiry. I’ll keep passwords, OTPs and account details private.</span></label>
    <div class="actions wide">
      ${service ? '<button type="submit" class="button" value="chat">Draft WhatsApp message ' + icon('external') + '</button>' : ''}
      <button type="submit" class="button ${service ? 'secondary' : ''}" value="email">Draft email ${icon('external')}</button>
    </div>
    <small class="wide" role="status">Review and send the draft in your app. This form does not send automatically.</small>`;
  const phone = form.elements.Phone;
  const message = form.elements.Question;
  const status = form.querySelector('small');
  const initial = status.textContent;
  form.addEventListener('input', () => {
    status.textContent = initial;
    phone.setCustomValidity('');
    message.setCustomValidity('');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const digits = phone.value.trim().replace(/[\s()-]/g, '');
    if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(digits) && !/^\+(?!91)[1-9]\d{7,14}$/.test(digits)) {
      phone.setCustomValidity('Enter a valid Indian mobile number or include an international country code.');
    }
    if (!message.value.trim()) message.setCustomValidity('Please enter your question.');
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const team = data.get('Department') || 'Enquiries';
    const subject = 'TWS Enterprises | ' + (service ? service.name : team);
    const body = [...data].map(([key, value]) => key + ': ' + value.trim()).join('\n');
    const address = tws.email[team];
    status.textContent = 'Send the draft in your app. If it doesn’t open, email ' + address + '.';
    if (event.submitter?.value === 'chat') {
      window.open(chat + '?text=' + encodeURIComponent(subject + '\n\n' + body), '_blank', 'noopener,noreferrer');
    } else {
      location.href = 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
  });
}
buildForm(get('#general'));

const dialog = get('#sheet');
const menu = get('.burger');
let page = 'services';
let trigger;
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  get('#menu').classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
  const link = event.target.closest('a[href^="#"]');
  if (link && !dialog.open) trigger = link;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') toggleMenu(false);
});
function closeSheet() {
  location.replace('#' + page);
}
get('.close').onclick = closeSheet;
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeSheet();
});
function route() {
  const key = location.hash.slice(1);
  const service = Object.hasOwn(services, key) ? services[key] : null;
  const policy = ['terms', 'privacy', 'disclaimer'].includes(key);
  if (service || policy) {
    const content = get('#content');
    if (service) {
      content.innerHTML = `<div class="eyebrow">Service enquiry</div>
        <h2 id="sheet-title">${service.name}</h2>
        <p>${service.label} · ${service.value}. Request information only.</p><form id="${key}-form"></form>`;
      buildForm(content.querySelector('form'), service);
    } else {
      content.replaceChildren(get('#' + key).content.cloneNode(true));
      const support = content.querySelector('[data-support]');
      if (support) {
        support.textContent = tws.email.Support;
        support.href = 'mailto:' + tws.email.Support;
      }
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return;
  }
  const closing = dialog.open;
  const press = key === 'press';
  if (closing) {
    dialog.close();
    get('#content').replaceChildren();
    trigger?.focus({preventScroll: true});
  }
  const nextPage = key === 'contact' ? 'contact' : 'services';
  const changed = nextPage !== page;
  page = nextPage;
  for (const name of ['services', 'contact']) {
    get('#' + name + '-page').hidden = page !== name;
    const link = get('nav a[href="#' + name + '"]');
    if (!press && name === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = (page === 'contact' ? 'Contact Us' : 'Services') + ' | TWS Enterprises';
  const pressLink = get('nav a[href="#press"]');
  if (press) {
    pressLink.setAttribute('aria-current','page');
    get('#press').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  } else {
    pressLink.removeAttribute('aria-current');
    if (!closing || changed) window.scrollTo(0, 0);
  }
}
window.addEventListener('hashchange', route);
route();
