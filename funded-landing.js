
const byId = id => document.getElementById(id);
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const wholeUSD = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const money = n => Number.isInteger(n) ? wholeUSD.format(n) : usd.format(n);
const plans = [...FundedOffer.plans.keys()];
const requestedPlan = Number(new URLSearchParams(location.search).get('plan'));
let selected;
byId('planRange').textContent = money(plans[0]) + ' to ' + money(plans.at(-1));
for (const amount of plans) {
  const row = byId('comparison').insertRow();
  row.dataset.amount = amount;
  row.insertCell().textContent = FundedOffer.plans.get(amount).name + ' · ' + money(amount);
  for (const [, , value] of FundedPlans.figures(amount)) row.insertCell().textContent = value===null ? '—' : money(value);
  const t=FundedPlans.terms(amount);
  row.insertCell().textContent=t.pro?'No daily cap':'1% · '+money(t.daily);
  row.insertCell().textContent=t.drawdown+'% static';
  const buy = document.createElement('a');
  buy.href = FundedOffer.linkFor(amount);
  buy.textContent = 'Buy Account';
  buy.target = '_blank';
  buy.rel = 'noopener';
  buy.className = 'buyPlan';
  row.insertCell().append(buy);
}
for (const amount of plans) {
  const option = document.createElement('button');
  option.type = 'button';
  option.textContent = '$'+amount/1000+'K';
  option.value = amount;
  option.onclick = () => selectPlan(amount);
  byId('quickSizes').append(option);
}
const selectPlan = FundedPlans.create(byId('wallet'), {
  amounts: plans,
  initial: requestedPlan,
  onSelect(amount) {
    selected = amount;
    const stage = document.querySelector('.stage');
    stage.dataset.amount = amount;
    for (const option of byId('quickSizes').children) {
      option.setAttribute('aria-pressed', Number(option.value) === amount);
    }
    const [deposit] = FundedPlans.figures(amount);
    byId('quickDeposit').textContent = FundedOffer.enabled() ? money(deposit[2]) : '—';
    byId('ruleSize').textContent = money(amount);
    showLimits(amount);
    for (const link of document.querySelectorAll('[data-offer]')) link.href = FundedOffer.linkFor(amount);
    byId('planNotice').textContent = '';
    for (const row of byId('comparison').rows) {
      row.toggleAttribute('data-selected', Number(row.dataset.amount) === amount);
    }
  }
});
function showLimits(amount) {
  const t=FundedPlans.terms(amount);
  byId('maxLoss').textContent=t.drawdown+'% · '+money(t.loss);
  byId('minHold').textContent=t.hold;
  byId('lossPause').textContent=t.cooldown;
}
FundedOffer.bindExpiry(()=>{
  showLimits(selected);
  for (const row of byId('comparison').rows) {
    FundedPlans.figures(+row.dataset.amount).forEach(([, , value],index)=>{
      row.cells[index+1].textContent=value===null?'—':money(value);
    });
  }
  byId('quickDeposit').textContent = FundedOffer.enabled() ? money(FundedOffer.price(selected).total) : '—';
});
const root = document.documentElement;
const motion = byId('motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
function surface(parent,width,height){
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  parent.append(canvas);
  const scale = width >= 1000 && innerWidth < 760 ? 1 : Math.min(window.devicePixelRatio || 1,2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  return ctx;
}
function line(ctx,points,color,width=1){
  ctx.beginPath();
  for(const [x,y] of points) ctx.lineTo(x,y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
const tau = 2*Math.PI;
const hero=document.querySelector('.hero');
const water=byId('currents');
const brush=water.getContext('2d');
function sizeWater(){
  water.width=Math.min(1900,Math.round(hero.clientWidth*1.5));
  water.height=490;
}
sizeWater();
addEventListener('resize',sizeWater);
function ripple(t){
  const w=water.width;
  brush.clearRect(0,0,w,490);
  const tint=brush.createLinearGradient(0,0,w,0);
  tint.addColorStop(0,'#37e78555');
  tint.addColorStop(.36,'#20e2760b');
  tint.addColorStop(.66,'#64ffab33');
  tint.addColorStop(1,'#64ff8880');
  brush.strokeStyle=tint;
  brush.lineWidth=1;
  for(let i=0;i<26;i++){
    const p=i/26;
    const bend=35*Math.sin(t*.58+p*2);
    brush.beginPath();
    brush.moveTo(0,260+185*p+bend);
    brush.bezierCurveTo(w*.28,580-340*p,w*.38,190+bend,w*.58,315+60*p);
    brush.bezierCurveTo(w*.79,465-130*p,w*.85,380+bend,w,65+230*p-bend);
    brush.stroke();
  }
}
const scene=document.querySelector('.scene');
const sparks=surface(scene,1000,650);
const particles=Array.from({length:115},()=>[Math.random()*1000,Math.random()*650,Math.random()*1.5+.3]);
function drawDust(t){
  sparks.clearRect(0,0,1000,650);
  sparks.fillStyle='#8ff7aa';
  sparks.shadowColor='#36f067';
  sparks.shadowBlur=4;
  for(const [x,y,r] of particles){
    const h=(y+650-(t*15*r)%650)%650;
    sparks.globalAlpha=Math.sin(Math.PI*h/650)*(.52+.45*Math.sin(t+x));
    sparks.beginPath();
    sparks.arc(x+Math.sin(t*.45+y)*14,h,r,0,tau);
    sparks.fill();
  }
}
const plots=[];
document.querySelectorAll('.stats div').forEach((box,index)=>{
  const ctx=surface(box,92,64);
  plots.push({box,draw(t){
    ctx.clearRect(0,0,92,64);
    const points=[];
    for(let i=0;i<11;i++){
      const y=39+Math.sin(i*1.7+index*3)*9+Math.sin(t*1.3+i)*3-i*2.3;
      if(index%2){
        ctx.fillStyle=i%3===0?'#2c9147':'#7bf59b';
        ctx.fillRect(i*8+4,y,4,58-y);
      }else points.push([6+i*8,y]);
    }
    if(points.length){
      line(ctx,points,'#85f6a3',2);
      ctx.lineTo(86,60);
      ctx.lineTo(6,60);
      const fill=ctx.createLinearGradient(0,12,0,60);
      fill.addColorStop(0,'#4bf17666');
      fill.addColorStop(1,'#4bf17600');
      ctx.fillStyle=fill;
      ctx.fill();
    }
  }});
});
document.querySelectorAll('.steps>div').forEach((box,index)=>{
  const ctx=surface(box,320,145);
  box.prepend(ctx.canvas);
  ctx.canvas.style.objectFit='contain';
  const mint=ctx.createLinearGradient(-90,-60,90,60);
  mint.addColorStop(0,'#1f913d');
  mint.addColorStop(.45,'#99f7b1');
  mint.addColorStop(1,'#27c150');
  plots.push({box,draw(t){
    ctx.clearRect(0,0,320,145);
    ctx.save();
    ctx.translate(160,74);
    if(index===0){
      for(let i=2;i>=0;i--){
        const y=(i-1)*(24+Math.sin(t)*4);
        line(ctx,[[-89,y],[0,y-33],[89,y],[0,y+33],[-89,y]],mint,1.5);
        ctx.fillStyle=i?'#13341ced':mint;
        ctx.fill();
        if(!i) line(ctx,[[-24,y],[-6,y+9],[28,y-6]],'#154522',4);
      }
    }else if(index===1){
      for(let i=-4;i<=4;i++){
        const x=i*17;
        const y=Math.sin(t*.8+i*1.3)*12-i*5;
        line(ctx,[[x,y-27],[x,y+27]],mint);
        ctx.fillStyle=i%3?mint:'#2f8044';
        ctx.fillRect(x-5,y-16,10,32);
      }
      ctx.setLineDash([4,5]);
      line(ctx,[[-114,52],[114,52]],'#81f59f');
    }else if(index===2){
      for(let i=0;i<48;i++){
        ctx.beginPath();
        ctx.ellipse(0,0,68,29,.05*Math.sin(t)+i*.13,0,tau);
        ctx.strokeStyle=mint;
        ctx.lineWidth=.7;
        ctx.stroke();
      }
      ctx.fillStyle='#b5f9c7';
      ctx.font='600 34px Inter';
      ctx.fillText('$',-11,12);
    }else{
      for(let j=0;j<=60;j++){
        const a=Math.PI*(.81+j*1.38/60);
        const length=j%5===0?52:59;
        line(ctx,[[Math.cos(a)*length,Math.sin(a)*length+9],[Math.cos(a)*69,Math.sin(a)*69+9]],j<=(index===3?30:index===4?45:60)?mint:'#2d5337',2);
      }
      ctx.textAlign='center';
      ctx.fillStyle='#abf9c0';
      ctx.font='600 26px Inter';
      ctx.fillText(['USD','MIN','PAUSE'][index-3],0,18);
      const angle=Math.PI*(.81+(t*.2%1)*1.38);
      ctx.beginPath();
      ctx.arc(0,9,74,angle-.12,angle);
      ctx.strokeStyle='#b6f9c7';
      ctx.lineWidth=3;
      ctx.stroke();
    }
    ctx.restore();
  }});
});
let heroVisible=true;
const visible=new Set();
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.target===hero) {
      heroVisible=entry.isIntersecting;
      hero.classList.toggle('offstage',!heroVisible);
    }
    if(entry.isIntersecting){
      visible.add(entry.target);
      entry.target.classList.remove('pending');
    }else visible.delete(entry.target);
  }
  schedule();
});
observer.observe(hero);
for(const el of document.querySelectorAll('.steps>div,.stats div,section.wrap h2,#wallet,#faq details,.reward,.rulelist>div,.docs>a')){
  el.classList.add('reveal');
  if(el.getBoundingClientRect().top>innerHeight) el.classList.add('pending');
  observer.observe(el);
}
let frame,lastFrame=0;
function schedule(){
  cancelAnimationFrame(frame);
  if (document.hidden || byId('newYear')?.open) return;
  if (paused) paint(0);
  else if (heroVisible || plots.some(plot=>visible.has(plot.box))) frame=requestAnimationFrame(paint);
}
document.addEventListener('visibilitychange',schedule);
document.addEventListener('funded-offer-visibility',schedule);
function paint(now){
  if(!paused) frame=requestAnimationFrame(paint);
  if(!paused && now-lastFrame<40)return;
  lastFrame=now;
  const time=now/1000;
  if(heroVisible||paused){drawDust(time);ripple(time);}
  for(const plot of plots) if(visible.has(plot.box)||paused) plot.draw(time);
}
function scrollEffects(){
  const height=document.documentElement.scrollHeight-innerHeight;
  root.style.setProperty('--progress',height>0?scrollY/height:0);
  if(!paused&&heroVisible) scene.style.setProperty('--shift',Math.min(scrollY*.06,26)+'px');
}
addEventListener('scroll',scrollEffects,{passive:true});
scrollEffects();
function setMotion(stop){
  paused=stop;
  cancelAnimationFrame(frame);
  root.toggleAttribute('data-paused',paused);
  motion.textContent=paused?'▷':'Ⅱ';
  motion.setAttribute('aria-label',paused?'Play animations':'Pause animations');
  motion.title=motion.getAttribute('aria-label');
  scene.removeAttribute('style');
  schedule();
}
motion.onclick=()=>setMotion(!paused);
reduced.onchange=event=>setMotion(event.matches);
setMotion(paused);
for(const el of document.querySelectorAll('.steps div')){
  el.onpointermove=e=>{
    if(paused||e.pointerType!=='mouse')return;
    const bounds=el.getBoundingClientRect();
    const x=(e.clientX-bounds.left)/bounds.width;
    const y=(e.clientY-bounds.top)/bounds.height;
    el.style.setProperty('--x',x*100+'%');
    el.style.setProperty('--y',y*100+'%');
    el.style.setProperty('--pitch',(0.5-y)*8+'deg');
    el.style.setProperty('--yaw',(x-.5)*9+'deg');
  };
  el.onpointerleave=()=>{
    el.style.removeProperty('--pitch');
    el.style.removeProperty('--yaw');
  };
}

function planLink(){
  const url=new URL(location.href);
  url.searchParams.set('plan',selected);
  url.hash='accounts';
  return url.href;
}
byId('sharePlan').onclick=async()=>{
  if(location.protocol==='file:'){
    byId('planNotice').textContent='Open the published page to copy a shareable link.';
    return;
  }
  const link=planLink();
  try{
    await navigator.clipboard.writeText(link);
    byId('planNotice').textContent='Plan link copied.';
  }catch{byId('planNotice').textContent=link}
};

const questions = [...document.querySelectorAll('#faq details')];
const filters = [...document.querySelectorAll('.filters button')];
function filterQuestions(){
  const term = byId('findFaq').value.trim().toLowerCase();
  const group = document.querySelector('.filters [aria-pressed=true]').textContent;
  for (const question of questions){
    const visible = group === 'All' || question.dataset.group === group;
    question.hidden = !visible || !question.textContent.toLowerCase().includes(term);
  }
  byId('noMatches').hidden = questions.some(question => !question.hidden);
}
for (const button of filters){
  button.onclick = () => {
    for (const option of filters) option.setAttribute('aria-pressed', option === button);
    filterQuestions();
  };
}
byId('findFaq').oninput = filterQuestions;

function toggleMenu(open){
  byId('nav').classList.toggle('open',open);
  byId('menu').setAttribute('aria-expanded',open);
  byId('menu').firstElementChild.textContent=open?'Close':'Menu';
  if(open) byId('nav').querySelector('[aria-current]').focus({preventScroll:true});
}
byId('menu').onclick = () => toggleMenu(!byId('nav').classList.contains('open'));
byId('nav').onclick = () => toggleMenu(false);
document.addEventListener('keydown',event => {
  if(event.key==='Escape' && byId('nav').classList.contains('open')){
    toggleMenu(false);
    byId('menu').focus();
  }
});
const links=Array.from(byId('nav').children).filter(link => link.hash);
const sections=links.map(link=>document.querySelector(link.hash));
let current=0;
function highlightPage(){
  let index=0;
  const marker=Math.max(120,innerHeight*.32);
  sections.forEach((section,i)=>{
    if(section.getBoundingClientRect().top<=marker) index=i;
  });
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2) index=links.length-1;
  if(index!==current){
    links[current].removeAttribute('aria-current');
    links[index].setAttribute('aria-current','location');
    current=index;
  }
}
addEventListener('scroll',highlightPage,{passive:true});
addEventListener('resize',highlightPage);
highlightPage();
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('nav,#menu')) toggleMenu(false);
});
document.addEventListener('focusin',event=>{
  if(!event.target.closest('nav,#menu')) toggleMenu(false);
});
matchMedia('(max-width: 1100px)').onchange=()=>toggleMenu(false);


const brandImage = document.querySelector('.foBrand img');
function usePngLogo(){
  brandImage.parentElement.querySelector('source')?.remove();
}
brandImage.addEventListener('error',usePngLogo,{once:true});
if(brandImage.complete && !brandImage.naturalWidth) usePngLogo();


(() => {
  const control = document.getElementById('appearance');
  function sync(){
    const day = document.documentElement.classList.contains('day');
    control.textContent = day ? '☽' : '☼';
    control.title = day ? 'Switch to dark mode' : 'Switch to light mode';
    control.setAttribute('aria-label',control.title);
    document.querySelector('meta[name="theme-color"]').content = day ? '#f4faf6' : '#070908';
  }
  control.onclick = () => {
    const day = document.documentElement.classList.toggle('day');
    try { localStorage.setItem('fo-theme',day ? 'light' : 'dark') } catch {}
    sync();
  };
  sync();
})();
