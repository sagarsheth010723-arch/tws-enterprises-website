const el = id => document.getElementById(id)
function add(parent, tag, text, href) {
  const item = document.createElement(tag)
  item.textContent = text
  if (href) item.href = href
  parent.append(item)
  return item
}
el('brand').textContent = settings.brand
document.title = settings.brand + ' | Market Intelligence'
function menu(open) {
  el('nav').classList.toggle('show', open)
  el('menu').setAttribute('aria-expanded', String(open))
}
el('menu').onclick = () => menu(!el('nav').classList.contains('show'))
document.addEventListener('click', e => {
  if (!e.target.closest('#menu')) menu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && el('nav').classList.contains('show')) {
    menu(false)
    el('menu').focus()
  }
})
function activeLink() {
  for (const link of document.querySelectorAll('nav a')) {
    link.classList.toggle('active', link.hash === (location.hash || '#home'))
  }
}
window.onhashchange = activeLink
activeLink()
for (const [title, body, link] of settings.services) {
  const card = add(el('offers'), 'article', '')
  add(card, 'h3', title)
  add(card, 'p', body)
  add(card, 'a', link ? 'Explore ↗' : 'Enquire ↗', link || '#contact')
}
function displayNumber(digits) {
  return '+' + digits.slice(0,2) + ' ' + digits.slice(2,7) + ' ' + digits.slice(7)
}
for (const number of [settings.phone, settings.whatsapp]) {
  if (number) add(el('links'),'a','Call ' + displayNumber(number),'tel:+' + number)
}
if (settings.whatsapp) {
  add(el('links'),'a','WhatsApp ' + displayNumber(settings.whatsapp),'https://wa.me/' + settings.whatsapp)
}
if (settings.email) add(el('links'),'a',settings.email,'mailto:' + settings.email)
const contacts = {
  YouTube: settings.youtube, Instagram: settings.instagram, Telegram: settings.telegram
}
for (const [name,url] of Object.entries(contacts)) {
  if (url) add(el('links'),'a',name + ' ↗',url)
}
if (!el('links').children.length) add(el('links'),'p','Contact details will be available soon.')

function globe() {
  const canvas=el('globe')
  canvas.width=canvas.height=840
  const ctx=canvas.getContext('2d')
  ctx.translate(420,420)
  ctx.rotate(-0.28)
  const radius=332
  const glow=ctx.createRadialGradient(0,0,120,0,0,370)
  glow.addColorStop(0,'#00271544')
  glow.addColorStop(.85,'#22bf6355')
  glow.addColorStop(.86,'#8cff9e99')
  glow.addColorStop(1,'#147d4200')
  ctx.fillStyle=glow
  ctx.fillRect(-420,-420,840,840)
  for(let j=-37;j<=37;j++){
    const lat=j*Math.PI/76
    for(let i=-54;i<=54;i++){
      const lon=i*Math.PI/108
      const x=radius*Math.cos(lat)*Math.sin(lon)
      const y=radius*Math.sin(lat)
      ctx.fillStyle='rgba(143,247,163,'+(.48+.28*Math.sin(i*.18+j*.27))+')'
      ctx.beginPath()
      ctx.arc(x,y,2.6,0,Math.PI*2)
      ctx.fill()
    }
  }
  for(const [x,y,u,v] of [[-244,90,126,-156],[-160,-120,208,106],[-260,0,205,106],[-244,90,170,210],[126,-156,170,210]]){
    ctx.strokeStyle='#dcff9aba'
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.quadraticCurveTo((x+u)/2,Math.min(y,v)-164,u,v)
    ctx.stroke()
    for(const [a,b] of [[x,y],[u,v]]){
      ctx.shadowBlur=24
      ctx.shadowColor='#86ff95'
      ctx.fillStyle='white'
      ctx.beginPath()
      ctx.arc(a,b,7,0,Math.PI*2)
      ctx.fill()
      ctx.shadowBlur=0
    }
  }
}
globe()

const base = 'https://in.investing.com'
function widget(host,url,title,path) {
  if (url && /^https:\/\/([a-z0-9-]+\.)*investing\.com\//i.test(url)) {
    const frame = add(host,'iframe','')
    frame.title=title
    frame.src=url
  }
  add(host,'a',title+' on Investing.com ↗',base+path).className='source'
}
widget(el('events'),settings.calendarWidget,'Economic calendar','/economic-calendar/')
const ist = (stamp,options) => new Date(stamp).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',...options})
const dateTime = stamp => ist(stamp,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' IST'
const list = value => Array.isArray(value) ? value.filter(v=>v && typeof v==='object') : []
let snapshot = {}
let preview = null
let connected = false
let lastRender = ''
function renderMarket() {
  for (const id of ['rows','chart','tape','feed']) el(id).replaceChildren()
  const quotes=list(snapshot.quotes)
  const sessions=list(snapshot.sessions)
  const news=list(snapshot.news)
  if (connected) add(el('tape'),'small','Investing.com · '+dateTime(snapshot.asOf))
  for (const q of quotes) {
    const line=q.symbol+'   '+q.price+'   '+(q.changePct==null?'':q.changePct+'%')
    add(el('tape'),'span',line)
    add(el('chart'),'div',line).className='row'
  }
  if (!quotes.length) {
    add(el('tape'),'a','Investing.com · Open market quotes ↗',base+'/markets/')
    add(el('chart'),'p','On-site quotes awaiting provider connection.')
    add(el('chart'),'a','Gold ↗',base+'/commodities/gold')
    add(el('chart'),'span','   ·   ')
    add(el('chart'),'a','Silver ↗',base+'/commodities/silver')
  }
  for (const s of sessions) {
    const row=add(el('rows'),'div','')
    add(row,'strong',s.name)
    add(row,'span',s.status)
    if (Date.parse(s.nextAt)) add(row,'time',dateTime(s.nextAt))
  }
  if (!sessions.length) add(el('rows'),'p','Check exchange openings, breaks and closing times on Investing.com. On-site status is awaiting the provider feed.')
  for (const n of news) {
    if (/^https:\/\/([a-z0-9-]+\.)*investing\.com\//i.test(n.url)) add(el('feed'),'a',n.title+' ↗',n.url)
  }
  widget(el('feed'),el('feed').children.length?'':settings.newsWidget,'Market news','/news/')
}
const valid = n => typeof n==='number' && Number.isFinite(n)
function explain(e,now) {
  const box=el('analysis')
  const released = Date.parse(e.at)<=now
  const actual = released && valid(e.actual)
  add(box,'h3',e.title+' · '+dateTime(e.at))
  const unit=e.unit || ''
  add(box,'p','Forecast '+(valid(e.forecast)?e.forecast+unit:'unavailable')+'   |   Actual '+(actual?e.actual+unit:released?'awaiting release':'pending'))
  const inverse=e.type==='Unemployment Rate'
  if (!['CPI','PPI','Nonfarm Payrolls','Fed Rate Decision'].includes(e.type) && !inverse) {
    add(box,'p','No directional model for this release. Check the dollar, real yields and USD/INR.')
    return
  }
  if (actual && valid(e.forecast)) {
    const diff=(e.actual-e.forecast)*(inverse?-1:1)
    add(box,'strong',diff===0?'In line with forecast. No clear signal from the headline.':diff>0?'Possible pressure on metals if the dollar and real yields rise.':'Possible support for metals if the dollar and real yields fall.')
  } else {
    add(box,'strong',(inverse?'Below':'Above')+' forecast: possible pressure if the dollar and real yields rise.')
    add(box,'p',(inverse?'Above':'Below')+' forecast: possible support if the dollar and real yields fall.')
  }
  if (e.type==='Fed Rate Decision') add(box,'p','Policy guidance can outweigh the rate decision.')
  if (e.type==='Nonfarm Payrolls') add(box,'p','Check wage growth, unemployment and revisions alongside payrolls.')
}
function tick() {
  const now=Date.now()
  el('clock').textContent=dateTime(now)
  if (connected && now-Date.parse(snapshot.asOf)>90000) disconnect()
  const events=(preview?[preview]:list(connected?snapshot.events:settings.events))
    .filter(e=>Number.isFinite(Date.parse(e.at)) && e.title && e.impact==='high')
    .sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
  const next=events.find(e=>Date.parse(e.at)>now)
  const recent=events.filter(e=>Date.parse(e.at)<=now && now-Date.parse(e.at)<3600000)
  const featured=next || recent.at(-1) || preview
  const mode=preview?'PREVIEW':connected?'INVESTING.COM':'MANUAL SCHEDULE'
  const key=JSON.stringify([mode,next,recent,featured])
  if (lastRender!==key) {
    lastRender=key
    el('kind').textContent=featured?mode+' / HIGH IMPACT':'ECONOMIC EVENTS'
    el('headline').textContent=featured?.title || 'Upcoming releases'
    el('when').textContent=featured?dateTime(featured.at):connected?'No upcoming high-impact event in feed':'Automatic countdown awaiting event feed'
    el('jump').href='#calendar'
    el('jump').textContent='View economic calendar →'
    const box=el('analysis')
    box.replaceChildren()
    add(box,'small',featured?mode:'SCENARIOS')
    if (!featured) add(box,'h3','What can move local prices?')
    for(const e of events.filter(e=>e===featured || recent.includes(e) || e.at===next?.at)) explain(e,now)
    add(box,'p','MCX Gold · A rise in USD/INR can cushion a fall in dollar gold. A stronger rupee can reduce local gains.')
    add(box,'p','MCX Silver · Currency moves matter here too. Weaker industrial demand can limit gains even when gold rises.')
    add(box,'p','Rule-based scenarios. Simultaneous releases can conflict. Check observed prices for the actual reaction.')
  }
  const seconds=next?Math.ceil((Date.parse(next.at)-now)/1000):0
  el('count').textContent=next?[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':'):featured?'Release time passed':''
}
const form=el('demo')
form.elements.date.value=new Date(Date.now()+19800000).toISOString().slice(0,10)+'T20:00'
form.onsubmit=event=>{
  event.preventDefault()
  const f=form.elements
  const type=f.type.value
  preview={title:'US '+type,type,impact:'high',at:f.date.value+'+05:30',forecast:f.forecast.valueAsNumber,actual:f.actual.valueAsNumber,unit:type==='Nonfarm Payrolls'?'K':'%'}
  tick()
  el('home').scrollIntoView()
}
el('clear').onclick=()=>{preview=null;tick()}
function disconnect() {
  connected=false
  snapshot={}
  renderMarket()
}
renderMarket()
tick()
setInterval(tick,1000)
if (settings.streamURL) {
  const stream=new EventSource(settings.streamURL)
  stream.onmessage=message=>{
    try {
      const data=JSON.parse(message.data)
      const time=Date.parse(data.asOf)
      if (!Number.isFinite(time) || Math.abs(Date.now()-time)>90000) throw Error('Stale feed')
      if (connected && time<Date.parse(snapshot.asOf)) return
      snapshot=data
      connected=true
      renderMarket()
      tick()
    } catch { disconnect() }
  }
  stream.onerror=disconnect
}
