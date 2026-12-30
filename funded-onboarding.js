'use strict';
const $ = selector => document.querySelector(selector);
const form = $('form');
const fields = form.elements;
const panels = [...document.querySelectorAll('section')];
const steps = [...document.querySelectorAll('li')];
let index = 0;
let user, session;
form.noValidate = true;

function show(step) {
  index = step;
  panels.forEach((panel,i) => {
    panel.hidden = i !== step;
    steps[i].className = i === step ? 'current' : i < step ? 'done' : '';
  });
  $('#step').textContent = 'STEP ' + (step+1) + ' OF 4';
  $('progress').value = step+1;
  $('form h2').textContent = steps[step].textContent;
  $('#back').hidden = false;
  $('#next').textContent = step === 3 ? 'Submit →' : 'Continue →';
  $('#error').textContent = '';
  if (step === 3) {
    const summary = $('#summary');
    summary.replaceChildren();
    const plan = Number(fields.plan.value);
    const items = [
      ['Full name', fields.fullName.value],
      ['Email', fields.email.value],
      ['WhatsApp', fields.phone.value],
      ['Residence', [fields.city.value,fields.state.value,fields.country.value].join(', ')],
      ['Preferred plan', FundedOffer.plans.get(plan).name + ' · ' + visitor.money(plan)],
      ['Marketing updates', $('#marketingOptIn').checked ? 'Opted in' : 'Off']
    ];
    for (const [label,value] of items) {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      summary.append(term,description);
    }
  }
  $('form h2').focus({preventScroll:true});
  window.scrollTo(0,0);
}
function question(step,key,title,choices) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = title;
  group.append(legend);
  const multiple = ['markets','goals','consent'].includes(key);
  for (const value of choices) {
    const label = document.createElement('label');
    label.className = key === 'consent' ? 'choice wide' : 'choice';
    const input = document.createElement('input');
    input.type = multiple ? 'checkbox' : 'radio';
    input.name = key;
    input.value = value;
    input.required = !multiple || key === 'consent';
    label.append(input,value);
    group.append(label);
    if (value === 'Other') {
      const extra = document.createElement('input');
      extra.className = 'wide';
      extra.name = key+'Other';
      extra.placeholder = 'Please specify';
      extra.setAttribute('aria-label',title+' · Other');
      extra.maxLength = 120;
      extra.disabled = extra.hidden = extra.required = true;
      input.onchange = () => { extra.disabled = extra.hidden = !input.checked; };
      group.append(extra);
    }
  }
  panels[step].append(group);
}
// Keep the native ISO field as the single value submitted to the server.
function setupBirthPicker(input) {
  const dialog = $('#birthPicker');
  if (!dialog.showModal) return;
  const trigger = $('#birthTrigger');
  const month = $('#birthMonth');
  const year = $('#birthYear');
  const grid = $('#birthDays');
  const apply = $('#birthApply');
  const min = new Date(input.min);
  const max = new Date(input.max);
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'
  });
  const iso = date => date.toISOString().slice(0,10);
  const dateAt = (y, m, d) => new Date(Date.UTC(y, m, d));
  const clamp = date => new Date(Math.max(+min, Math.min(+max, +date)));

  for (let y = max.getUTCFullYear(); y >= min.getUTCFullYear(); y--) {
    year.add(new Option(y, y));
  }
  for (let m = 0; m < 12; m++) {
    const title = dateAt(2000, m, 1).toLocaleString('en-GB', {month:'long', timeZone:'UTC'});
    month.add(new Option(title, m));
  }
  $('#birthLimit').textContent = 'You must be 18 or older. Latest date is ' + format.format(max) + '.';
  input.hidden = true;
  trigger.hidden = false;
  $('#birthLabel').htmlFor = trigger.id;
  let cursor;
  let choice;

  function syncField() {
    const valid = input.value && input.validity.valid;
    $('#birthValue').textContent = valid ? format.format(input.valueAsDate) : 'Select date';
    trigger.classList.toggle('has-date', Boolean(valid));
    if (valid) trigger.removeAttribute('aria-invalid');
  }
  syncField();
  input.addEventListener('change', syncField);
  input.addEventListener('invalid', event => {
    event.preventDefault();
    trigger.setAttribute('aria-invalid','true');
    $('#error').textContent = 'Select your date of birth to continue.';
    trigger.focus();
  });

  function select(date) {
    choice = date;
    const cells = grid.querySelectorAll('button');
    for (const cell of cells) {
      cell.setAttribute('aria-pressed', String(Boolean(choice) && cell.value === iso(choice)));
    }
    $('#birthChoice').textContent = choice ? format.format(choice) : 'Choose a day';
    apply.disabled = !choice;
  }
  function render(date) {
    cursor = clamp(date);
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth();
    year.value = y;
    month.value = m;
    for (const option of month.options) option.disabled = dateAt(y, +option.value, 1) > max;
    const first = dateAt(y, m, 1);
    $('#birthPrev').disabled = first <= min;
    $('#birthNext').disabled = dateAt(y, m+1, 1) > max;
    grid.replaceChildren();
    const last = dateAt(y, m+1, 0).getUTCDate();
    for (let d = 1; d <= last; d++) {
      const date = dateAt(y, m, d);
      const day = document.createElement('button');
      day.type = 'button';
      day.textContent = d;
      day.value = iso(date);
      day.setAttribute('aria-label', format.format(date));
      day.tabIndex = +cursor === +date ? 0 : -1;
      day.disabled = date > max;
      if (d === 1) day.style.gridColumnStart = (first.getUTCDay() + 6) % 7 + 1;
      grid.append(day);
    }
    // Never confirm a day from a month that is no longer displayed.
    const previous = input.valueAsDate;
    select(previous && previous.getUTCFullYear() === y && previous.getUTCMonth() === m ? previous : null);
  }
  trigger.onclick = () => {
    render(input.valueAsDate || max);
    dialog.showModal();
    year.focus();
  };
  month.onchange = year.onchange = () => render(dateAt(+year.value, +month.value, 1));
  $('#birthPrev').onclick = () => render(dateAt(+year.value, +month.value - 1, 1));
  $('#birthNext').onclick = () => render(dateAt(+year.value, +month.value + 1, 1));
  grid.onclick = event => {
    const day = event.target.closest('button');
    if (!day || day.disabled) return;
    grid.querySelector('[tabindex="0"]').tabIndex = -1;
    day.tabIndex = 0;
    cursor = new Date(day.value);
    select(cursor);
  };
  grid.onkeydown = event => {
    const offsets = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7};
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const next = clamp(new Date(+cursor + offsets[event.key] * 86400000));
    if (next.getUTCMonth() !== cursor.getUTCMonth()) {
      render(next);
    } else {
      grid.querySelector('[tabindex="0"]').tabIndex = -1;
      grid.children[next.getUTCDate()-1].tabIndex = 0;
      cursor = next;
    }
    grid.querySelector('[tabindex="0"]').focus();
  };
  apply.onclick = () => {
    if (!choice) return;
    input.value = iso(choice);
    input.dispatchEvent(new Event('change', {bubbles:true}));
    $('#error').textContent = '';
    dialog.close();
  };
  dialog.querySelector('.birth-close').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
}


function populate(q) {
  fields.email.value = user.email;
  fields.fullName.value = user.displayName || '';
  const cutoff = new Date(Date.now() + 19800000); // India calendar day, as on the server
  const month = cutoff.getUTCMonth();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18);
  if (cutoff.getUTCMonth() !== month) cutoff.setUTCDate(0);
  fields.dob.max = cutoff.toISOString().slice(0,10);
  setupBirthPicker(fields.dob);
  for (const plan of visitor.amounts) fields.plan.add(new Option(FundedOffer.plans.get(plan).name+' · '+visitor.money(plan),plan));
  fields.plan.value = visitor.plan || '';
  for (const state of 'Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal|Delhi|Chandigarh|Jammu and Kashmir|Ladakh|Puducherry|Andaman and Nicobar Islands|Lakshadweep|Dadra and Nagar Haveli and Daman and Diu'.split('|')) {
    $('#states').append(new Option(state));
  }
  question(1,'age','Confirm your age',q.age);
  question(1,'profession','Professional status',q.profession);
  question(1,'experience','Trading experience',q.experience);
  question(1,'markets','What do you trade? Select all that apply.',q.markets);
  question(1,'nism','NISM certification',q.nism);
  question(2,'goals','Why are you joining? Select all that apply.',q.goals);
  question(2,'risk','How do you respond to a losing trade?',q.risk);
  const tip = document.createElement('p');
  tip.textContent = 'Take a moment to review losses before placing another trade.';
  panels[2].append(tip);
  question(3,'consent','Confirm each statement to continue',q.consent);
}
function dashboard(plan) {
  const params=new URLSearchParams(location.search);
  if (/^[a-f0-9]{20}$/.test(params.get('invite'))) return location.replace('funded-offer.html?id='+params.get('invite'));
  if (plan && plan===visitor.plan && params.get('from')==='offer') {
    const pack='&qty='+(Number(params.get('qty')) || 1)+'&resets='+(Number(params.get('resets')) || 0);
    return location.replace(FundedOffer.linkFor(plan)+pack);
  }
  location.replace('funded-dashboard.html' + (plan ? '?plan='+plan : '') + '#overview');
}
const country = $('#residence');
const terms = $('#serviceTerms');
function syncPermissions() {
  $('#permissions').hidden = !country.value;
  $('#begin').disabled = !country.value || !terms.checked;
}
function welcome() {
  form.hidden = true;
  $('ol').hidden = true;
  $('#welcome').hidden = false;
  $('#residenceTitle').focus();
  syncPermissions();
}
country.onchange = syncPermissions;
terms.onchange = syncPermissions;
$('#begin').onclick = () => {
  if (!country.reportValidity() || !terms.reportValidity()) return;
  fields.country.value = country.value;
  if (['+91',''].includes(fields.phone.value.trim())) fields.phone.value = country.value === 'India' ? '+91 ' : '';
  if (country.value === 'India') fields.state.setAttribute('list','states');
  else fields.state.removeAttribute('list');
  $('#welcome').hidden = true;
  $('ol').hidden = false;
  form.hidden = false;
  show(0);
};
$('#back').onclick = () => index ? show(index-1) : welcome();
let saving = false;
form.onsubmit = async event => {
  event.preventDefault();
  if (saving || form.hidden) return;
  if (!terms.checked || !country.value || fields.country.value !== country.value) return welcome();
  const data = new FormData(form);
  const answers = Object.fromEntries(data);
  for (const key of ['markets','goals','consent']) answers[key] = data.getAll(key);
  answers.serviceTerms = terms.checked;
  answers.marketingOptIn = $('#marketingOptIn').checked;
  answers.plan = Number(answers.plan);
  answers.phone = answers.phone.replace(/[ ()-]/g,'');
  fields.phone.setCustomValidity(/^\+[1-9]\d{6,14}$/.test(answers.phone) ? '' : 'Enter your number including + and country code.');
  fields.zip.setCustomValidity(/^[a-zA-Z0-9][a-zA-Z0-9 -]{1,11}$/.test(answers.zip.trim()) ? '' : 'Enter your postal code.');
  for (const input of panels[index].querySelectorAll('input,select')) {
    if (input.disabled) continue;
    if (input.type === 'text' && input.name !== 'zip' && input.required) input.setCustomValidity(input.value.trim() ? '' : 'Please complete this field.');
    if (!input.reportValidity()) return;
  }
  if (index === 1 && answers.age !== 'I am 18 or older') {
    $('#error').textContent = 'You must be 18 or older to join.';
    return;
  }
  const multi = index === 1 ? 'markets' : index === 2 ? 'goals' : null;
  if (multi && !answers[multi].length) {
    $('#error').textContent = 'Select at least one option for '+multi+'.';
    fields[multi][0].focus();
    return;
  }
  if (index < 3) return show(index+1);
  saving = true;
  $('#error').textContent = '';
  form.inert = true;
  $('#logout').disabled = true;
  $('#next').textContent = 'Saving…';
  try {
    if (session.auth.currentUser?.uid !== user.uid) throw new Error('Sign in again.');
    const result = await visitor.onboarding(user,answers);
    if (!result.complete) throw new Error('Please retry.');
    $('main').hidden = $('header').hidden = true;
    if (new URLSearchParams(location.search).get('from')==='offer' && result.plan===visitor.plan) {
      $('#success').childNodes.forEach(node=>{
        if (node.nodeType===3 && node.textContent.includes('Redirecting')) node.textContent='Returning to checkout…';
      });
    }
    $('#success').hidden = false;
    setTimeout(()=>dashboard(result.plan),matchMedia('(prefers-reduced-motion: reduce)').matches ? 550 : 1550);
  } catch (error) {
    saving = form.inert = $('#logout').disabled = false;
    $('#next').textContent = 'Submit →';
    $('#error').textContent = 'Could not save your profile. '+error.message;
  }
};
async function start() {
  session = await visitor.connect({authOnly:true});
  await session.auth.authStateReady();
  user = session.auth.currentUser;
  const login = () => location.replace('funded-login.html'+location.search);
  if (!user?.emailVerified) return login();
  session.sdk.onAuthStateChanged(session.auth,current => {
    if (current?.uid !== user.uid) login();
  });
  $('#logout').disabled = false;
  $('#logout').onclick = () => session.sdk.signOut(session.auth);
  const result = await visitor.onboarding(user);
  if (result.complete) return dashboard(visitor.plan || result.plan);
  if (!result.countries?.length) {
    $('#loading').textContent = 'Registration update in progress. Please reload shortly.';
    return;
  }
  for (const name of result.countries) country.add(new Option(name,name));
  $('#signedAs').textContent = 'Signed in as ' + user.email;
  populate(result.questions);
  $('#loading').hidden = true;
  welcome();
}
start().catch(()=>{ $('#loading').textContent = 'Unable to load your profile. Reload to try again.'; });
