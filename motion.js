const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const cards = [...document.querySelectorAll('.service')];
const models = [...document.querySelectorAll('.float img')];
const comparison = get('.comparison');
const intro = get('.headline');
const showcase = get('.showcase');

function selectService(card) {
  const key = card.dataset.service;
  const service = services[key];
  const active = cards.indexOf(card);
  cards.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === active));
    models[index].hidden = index !== active;
  });
  const words = service.name.split(' ');
  const emphasis = document.createElement('em');
  emphasis.textContent = words[1];
  intro.querySelector('h1').replaceChildren(words[0] + ' ', emphasis);
  intro.querySelector('p').textContent = service.copy;
  get('#enquire').href = '#' + key;
  if (!reduceMotion.matches) {
    intro.animate([{opacity:.1,transform:'translateY(17px)'},{opacity:1,transform:'none'}],
      {duration:470, easing:'ease-out'});
  }
  if (location.hash === '#press') {
    history.replaceState(null, '', '#services');
    route();
  }
  if (get('.intro').getBoundingClientRect().top < get('header').offsetHeight) {
    window.scrollTo({top:0, behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  }
}
for (const card of cards) {
  card.onclick = () => selectService(card);
}
for (const link of document.querySelectorAll('a[href="#services"],a[href="#contact"]')) {
  link.addEventListener('click', () => {
    if (location.hash === link.hash) window.scrollTo({top:0, behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  });
}
intro.setAttribute('aria-live', 'polite');
get('#compare').onclick = () => {
  comparison.open = true;
  comparison.scrollIntoView({behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  comparison.querySelector('summary').focus({preventScroll:true});
};
comparison.addEventListener('toggle', () => {
  if (!comparison.open) get('#compare').focus();
});
showcase.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
  const rect = showcase.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - .5;
  const y = (event.clientY - rect.top) / rect.height - .5;
  showcase.style.setProperty('--yaw', x * 21 + 'deg');
  showcase.style.setProperty('--tilt', y * -18 + 'deg');
});
showcase.addEventListener('pointerleave', () => {
  showcase.style.removeProperty('--yaw');
  showcase.style.removeProperty('--tilt');
});

const ticker = get('.ticker');
const secondTrack = get('.track').cloneNode(true);
secondTrack.setAttribute('aria-hidden','true');
secondTrack.querySelectorAll('a').forEach(a => a.tabIndex = -1);
ticker.append(secondTrack);
get('#pause').onclick = event => {
  const paused = ticker.classList.toggle('paused');
  const button = event.currentTarget;
  button.setAttribute('aria-label', paused ? 'Play publisher logos' : 'Pause publisher logos');
  button.innerHTML = icon(paused ? 'play' : 'pause');
};
get('#publisher').onchange = event => get('#story-link').href = event.target.value;

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    if (!reduceMotion.matches) {
      entry.target.animate([{opacity:.4,transform:'translateY(30px)'},{opacity:1,transform:'none'}],
        {duration:720, easing:'ease-out'});
    }
    reveal.unobserve(entry.target);
  }
}, {threshold:.05});
for (const block of document.querySelectorAll('.reveal')) {
  reveal.observe(block);
}

// Draw a flowing contour pattern only while the service section is on screen.
const wave = get('.waves canvas');
const ctx = wave.getContext('2d');
let waveFrame;
let lastUpdate = 0;
let onScreen = false;
function drawWaves(now) {
  if (now - lastUpdate > 45 || lastUpdate === 0) {
    lastUpdate = now;
    const w = wave.width, h = wave.height;
    const time = reduceMotion.matches ? 0 : now / 3200;
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle = 'rgba(30,137,85,.14)';
    ctx.lineWidth = .85;
    for (let row=0; row<38; row++) {
      const u = row/37;
      const start = h * (.68 + .33*u);
      const end = h * (.21 + .46*u + .074*Math.cos(time+u));
      ctx.beginPath();
      ctx.moveTo(0,start);
      ctx.bezierCurveTo(w*.29,h*(.23+.73*u),w*.38,h*(1.21-.38*u),w*.58,h*(.62+.12*u+.12*Math.sin(time+u*2)));
      ctx.bezierCurveTo(w*.72,h*(.17+.56*u+.14*Math.sin(time)),w*.81,h*(.13+.16*u+.28*Math.cos(time+u)),w,end);
      ctx.stroke();
    }
  }
  if (onScreen && !reduceMotion.matches && !document.hidden) waveFrame = requestAnimationFrame(drawWaves);
}
function restartWaves() {
  cancelAnimationFrame(waveFrame);
  lastUpdate = 0;
  if (onScreen && !document.hidden && !get('dialog[open]')) drawWaves(performance.now());
}
new ResizeObserver(() => {
  wave.width = Math.min(wave.offsetWidth * 1.2, 1900);
  wave.height = wave.offsetHeight * 1.2;
  restartWaves();
}).observe(wave);
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  restartWaves();
}).observe(wave);
document.addEventListener('visibilitychange', restartWaves);
reduceMotion.addEventListener('change', restartWaves);
const modalObserver = new MutationObserver(restartWaves);
document.querySelectorAll('dialog').forEach(element => modalObserver.observe(element,{attributeFilter:['open']}));
