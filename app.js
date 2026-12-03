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
document.querySelector('header').addEventListener('click', e => {
  if (e.target.closest('a')) menu(false)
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
const contacts = {
  WhatsApp: settings.whatsapp && 'https://wa.me/' + settings.whatsapp,
  Email: settings.email && 'mailto:' + settings.email,
  YouTube: settings.youtube, Instagram: settings.instagram, Telegram: settings.telegram
}
for (const [name,url] of Object.entries(contacts)) {
  if (url) add(el('links'),'a',name + ' ↗',url)
}
if (!el('links').children.length) add(el('links'),'p','Contact details will be available soon.')

const sessions = [
  ['Mumbai','🇮🇳','Asia/Kolkata',[[555,930]]],
  ['Tokyo','🇯🇵','Asia/Tokyo',[[540,690],[750,930]]],
  ['London','🇬🇧','Europe/London',[[480,990]]],
  ['New York','🇺🇸','America/New_York',[[570,960]]]
]
const india = 'Asia/Kolkata'
const format = (date,options) => new Date(date).toLocaleString('en-GB',{timeZone:india,...options})
const hm = date => format(date,{hour:'2-digit',minute:'2-digit'})
const pad = n => String(n).padStart(2,'0')
function wallTime(date,timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(date)
  const t = Object.fromEntries(parts.map(p=>[p.type,Number(p.value)]))
  return new Date(Date.UTC(t.year,t.month-1,t.day,t.hour,t.minute,date.getUTCSeconds()))
}
let nextBell = null
function updateSessions(now) {
  el('rows').replaceChildren()
  nextBell = null
  for (const [city,flag,zone,ranges] of sessions) {
    const local = wallTime(now,zone)
    const offset = Math.round((local-now)/60000)
    const day = Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())
    let open = false
    let hours = ''
    for (let d=0;d<10;d++) {
      const date = new Date(day+d*86400000)
      const workday = date.getUTCDay()%6 && !settings.closures[city]?.includes(date.toISOString().slice(0,10))
      const noon = new Date(+date+43200000)
      const delta = d ? Math.round((wallTime(noon,zone)-noon)/60000) : offset
      const stamp = minute => +date+(minute-delta)*60000
      for (const [start,end] of ranges) {
        const a = stamp(start), b = stamp(end)
        if (!d && (!hours || now>=stamp(ranges[0][1]))) hours = hm(a)+' – '+hm(b)
        if (!workday) continue
        if (now>=a && now<b) open = true
        for (const at of [a,b]) {
          if (at>now && (!nextBell || at<nextBell.at)) nextBell={at,title:city+(at===a?' opens':' closes')}
        }
      }
    }
    const row = add(el('rows'),'div','')
    row.className = 'row'
    add(row,'strong',flag+'  '+city)
    add(row,'time',hours)
    add(row,'em',open?'● Open':'● Closed').classList.toggle('open',open)
  }
}
let releases = settings.events
let previousMinute
function tick() {
  const now = new Date()
  const minute = Math.floor(+now/60000)
  if (minute!==previousMinute) {
    updateSessions(now)
    previousMinute=minute
  }
  el('clock').textContent = format(now,{weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' IST'
  const release = releases.filter(e=>Date.parse(e.at)>now).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))[0]
  const event = release || nextBell
  if (!event) return
  const at = new Date(event.at)
  const seconds = Math.max(0,Math.ceil((at-now)/1000))
  el('kind').textContent = release?'HIGH IMPACT  /  FEATURED RELEASE':'NEXT REGULAR SESSION CHANGE'
  el('headline').textContent = event.title
  el('count').innerHTML = [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad).join('<span>:</span>')
  el('when').textContent = format(at,{weekday:'short',day:'numeric',month:'short'})+' · '+hm(at)+' IST'
  el('jump').textContent = release?'View economic calendar →':'Explore markets →'
  el('jump').href = release?'#calendar':'#markets'
}
tick()
setInterval(tick,1000)
async function refresh() {
  try {
    const response = await fetch(settings.eventsURL,{cache:'no-store'})
    if (!response.ok) throw Error(response.status)
    const data = await response.json()
    if (!Array.isArray(data)) throw Error('Expected events array')
    releases = data.filter(e=>e && typeof e.title==='string' && Number.isFinite(Date.parse(e.at)))
    el('analysis').replaceChildren()
    for (const e of releases.filter(e=>e.analysis)) {
      add(el('analysis'),'h3',e.title+' · '+format(e.at,{dateStyle:'medium'}))
      add(el('analysis'),'p','AI summary · '+e.analysis)
      if (/^https:\/\//.test(e.source)) add(el('analysis'),'a','Source ↗',e.source)
    }
    el('impact').hidden = !el('analysis').children.length
  } catch(error) {
    console.warn('Event feed unavailable',error)
    releases=settings.events
    el('impact').hidden=true
  }
}
if (settings.eventsURL) {
  refresh()
  setInterval(refresh,300000)
}

const groups = {
  India:[['NSE:NIFTY','Nifty 50'],['NSE:BANKNIFTY','Bank Nifty'],['BSE:SENSEX','Sensex'],['NSE:INDIAVIX','India VIX']],
  Global:[['FOREXCOM:SPXUSD','S&P 500'],['FOREXCOM:NSXUSD','Nasdaq 100'],['TVC:DXY','US Dollar Index'],['FX_IDC:USDINR','USD / INR']],
  'Gold & Silver':[['OANDA:XAUUSD','Spot Gold'],['OANDA:XAGUSD','Spot Silver'],['COMEX:GC1!','COMEX Gold'],['COMEX:SI1!','COMEX Silver']],
  MCX:[['MCX:GOLD1!','Gold'],['MCX:SILVER1!','Silver'],['MCX:CRUDEOIL1!','Crude Oil']]
}
function embed(id,type,options,path,label) {
  const host = el(id)
  host.replaceChildren()
  const frame = add(host,'div','')
  frame.className = 'tradingview-widget-container widget'
  add(frame,'div','').className='tradingview-widget-container__widget'
  const url = 'https://www.tradingview.com/'+path
  add(host,'a',label+' on TradingView ↗',url).className='source'
  const script = document.createElement('script')
  script.src='https://s3.tradingview.com/external-embedding/embed-widget-'+type+'.js'
  script.async=true
  script.textContent=JSON.stringify({colorTheme:'dark',locale:'en',width:'100%',height:'100%',isTransparent:true,...options})
  function fallback() {
    frame.replaceChildren()
    frame.style.cssText='display:grid;place-items:center;padding:16px;text-align:center'
    add(frame,'a','Feed unavailable here. Open '+label+' ↗',url)
  }
  script.onerror=fallback
  frame.append(script)
  setTimeout(()=>{if(frame.isConnected && !frame.querySelector('iframe')) fallback()},15000)
}
for (const [name,list] of Object.entries(groups)) {
  const btn=add(el('tabs'),'button',name)
  btn.onclick=()=>{
    for (const tab of el('tabs').children) {
      tab.classList.toggle('active',tab===btn)
      tab.setAttribute('aria-pressed',String(tab===btn))
    }
    embed('chart','market-overview',{dateRange:'1D',showChart:true,showFloatingTooltip:true,showSymbolLogo:true,showChartMetrics:true,tabs:[{title:name,symbols:list.map(([s,d])=>({s,d}))}]},'markets/','Markets')
  }
}
el('tabs').firstChild.click()
embed('tape','ticker-tape',{height:46,displayMode:'compact',showSymbolLogo:true,symbols:Object.values(groups).flat().map(([proName,title])=>({proName,title}))},'markets/','Quotes')
embed('events','events',{importanceFilter:'0,1',countryFilter:'in,us,eu,gb,jp'},'economic-calendar/','Economic calendar')
embed('feed','timeline',{feedMode:'all_symbols',displayMode:'regular'},'news/','News')

function globe() {
  const canvas=el('globe')
  canvas.width=canvas.height=840
  const ctx=canvas.getContext('2d')
  ctx.translate(420,420)
  ctx.rotate(-0.28)
  const radius=332
  const glow=ctx.createRadialGradient(0,0,120,0,0,370)
  glow.addColorStop(0,'#06183644')
  glow.addColorStop(.85,'#1789ff55')
  glow.addColorStop(.86,'#62caff99')
  glow.addColorStop(1,'#147dff00')
  ctx.fillStyle=glow
  ctx.fillRect(-420,-420,840,840)
  for(let j=-37;j<=37;j++){
    const lat=j*Math.PI/76
    for(let i=-54;i<=54;i++){
      const lon=i*Math.PI/108
      const x=radius*Math.cos(lat)*Math.sin(lon)
      const y=radius*Math.sin(lat)
      ctx.fillStyle='rgba(120,209,255,'+(.48+.28*Math.sin(i*.18+j*.27))+')'
      ctx.beginPath()
      ctx.arc(x,y,2.6,0,Math.PI*2)
      ctx.fill()
    }
  }
  for(const [x,y,u,v] of [[-244,90,126,-156],[-160,-120,208,106],[-260,0,205,106],[-244,90,170,210],[126,-156,170,210]]){
    ctx.strokeStyle='#a4ebffba'
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.quadraticCurveTo((x+u)/2,Math.min(y,v)-164,u,v)
    ctx.stroke()
    for(const [a,b] of [[x,y],[u,v]]){
      ctx.shadowBlur=24
      ctx.shadowColor='#59eaff'
      ctx.fillStyle='white'
      ctx.beginPath()
      ctx.arc(a,b,7,0,Math.PI*2)
      ctx.fill()
      ctx.shadowBlur=0
    }
  }
}
globe()
