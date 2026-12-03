const el=id=>document.getElementById(id)
function add(parent,tag,text,url){
  const node=document.createElement(tag)
  node.textContent=text
  if(url) node.href=url
  parent.append(node)
  return node
}
function menu(open){
  el('menu').setAttribute('aria-expanded',String(open))
  el('nav').classList.toggle('show',open)
}
document.onclick=e=>menu(!!e.target.closest('#menu')&&!el('nav').classList.contains('show'))
document.onkeydown=e=>{if(e.key==='Escape') menu(false)}
const instruments=[
  ['XAUUSD','OANDA:XAUUSD','Gold / US Dollar','Au'],
  [settings.goldLabel,settings.goldSymbol,settings.goldLabel,'Au'],
  ['DXY','TVC:DXY','US Dollar Index','$'],
  ['USDINR','FX_IDC:USDINR','US Dollar / Indian Rupee','₹'],
  ['Nifty 50','NSE:NIFTY','Nifty 50','50'],
  ['Bank Nifty','NSE:BANKNIFTY','Bank Nifty','BN']
]
if(location.pathname.endsWith('metals.html')){
  instruments.splice(4,2,['XAGUSD','OANDA:XAGUSD','Silver / US Dollar','Ag'],['MCX Silver','MCX:SILVER1!','MCX Silver continuous','Ag'])
}
function widget(host,type,options,url){
  const box=document.createElement('div')
  box.className='tradingview-widget-container'
  if(type==='advanced-chart') box.setAttribute('aria-label','TradingView chart')
  host.replaceChildren(box)
  const area=add(box,'div','')
  area.className='tradingview-widget-container__widget'
  const script=document.createElement('script')
  script.src='https://s3.tradingview.com/external-embedding/embed-widget-'+type+'.js'
  script.async=true
  script.textContent=JSON.stringify({locale:'en',theme:'light',width:'100%',height:'100%',...options})
  function failed(){
    if(!box.isConnected || box.querySelector('iframe')) return
    const note=document.createElement('div')
    note.className='failure'
    add(note,'a','Open on TradingView ↗',url)
    add(note,'button','Retry').onclick=()=>widget(host,type,options,url)
    host.replaceChildren(note)
  }
  script.onerror=failed
  box.append(script)
  setTimeout(failed,18000)
}
function select(index){
  const [name,symbol,title]=instruments[index]
  const url='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(symbol)
  el('external').href=url
  el('name').textContent=title
  Array.from(el('choices').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)))
  el('credit').replaceChildren()
  add(el('credit'),'a',name+' chart by TradingView',url)
  add(el('credit'),'span',symbol.startsWith('MCX:')?'MCX may require TradingView sign-in':'15 min default · IST')
  widget(el('plot'),'advanced-chart',{autosize:true,symbol,interval:'15',timezone:'Asia/Kolkata',style:'1',allow_symbol_change:false,hide_side_toolbar:innerWidth<700,calendar:false,backgroundColor:'#ffffff'},url)
}
if(el('choices')){
  instruments.forEach(([name,symbol,title,icon],i)=>{
    const btn=add(el('choices'),'button','')
    add(btn,'i',icon)
    const text=add(btn,'span',name)
    add(text,'small',symbol.split(':')[0])
    add(btn,'b','›')
    btn.onclick=()=>select(i)
  })
  select(Math.max(0,instruments.findIndex(row=>row[1]===new URLSearchParams(location.search).get('symbol'))))
}
if(el('tape')){
  widget(el('tape'),'ticker-tape',{symbols:instruments.map(([title,proName])=>({title,proName})),height:46,displayMode:'compact',colorTheme:'light',showSymbolLogo:true},'https://www.tradingview.com/markets/')
  add(el('tape'),'a','Quotes by TradingView ↗','https://www.tradingview.com/markets/')
}
if(el('feed')){
  widget(el('feed'),'timeline',{feedMode:'all_symbols',displayMode:'regular',colorTheme:'light'},'https://www.tradingview.com/news/')
  add(el('feed'),'a','Headlines by TradingView ↗','https://www.tradingview.com/news/')
}
function card(host,title,body,label,url){
  const c=add(host,'article','')
  add(c,'h2',title)
  add(c,'p',body)
  add(c,'a',label,url)
}
if(el('symbols')) for(const [name,symbol] of instruments) card(el('symbols'),name,symbol,'View chart ↗','index.html?symbol='+encodeURIComponent(symbol))
if(el('offers')) for(const [title,body,url] of settings.services) card(el('offers'),title,body,'Explore ↗',url)
if(el('contacts')){
  for(const n of [settings.phone,settings.whatsapp]){
    const number='+91 '+n.slice(2,7)+' '+n.slice(7)
    card(el('contacts'),'Phone',number,'Call now ↗','tel:+'+n)
    if(n===settings.whatsapp) card(el('contacts'),'WhatsApp',number,'Start chat ↗','https://wa.me/'+n)
  }
  card(el('contacts'),'Email',settings.email,'Write to us ↗','mailto:'+settings.email)
}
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
  el('hours').replaceChildren()
  nextBell = null
  for (const [city,flag,zone,ranges] of sessions) {
    const local = wallTime(now,zone)
    const offset = Math.round((local-now)/60000)
    const day = Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())
    let open = false
    let hours = ''
    for (let d=0;d<10;d++) {
      const date = new Date(day+d*86400000)
      const workday = date.getUTCDay()%6 && !settings.closures?.[city]?.includes(date.toISOString().slice(0,10))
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
    const row = add(el('hours'),'div','')
    row.className = 'row'
    add(row,'strong',flag+'  '+city)
    add(row,'time',hours)
    add(row,'em',open?'● Open':'● Closed').classList.toggle('open',open)
  }
}
const ist = (stamp,options) => new Date(stamp).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',...options})
const dateTime = stamp => ist(stamp,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' IST'
const list = value => Array.isArray(value) ? value.filter(v=>v && typeof v==='object') : []
const valid = n => typeof n==='number' && Number.isFinite(n)
function explain(e,now,box) {
  const released = Date.parse(e.at)<=now
  const actual = released && valid(e.actual)
  add(box,'h3',e.title+' · '+dateTime(e.at))
  const unit=e.unit || ''
  if(valid(e.forecast)||actual) add(box,'p','Forecast '+(valid(e.forecast)?e.forecast+unit:'unavailable')+'   |   Actual '+(actual?e.actual+unit:released?'awaiting release':'pending'))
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
let events=settings.events
let feedTime=0
function renderEvents(){
  if(!el('events')) return
  el('source').replaceChildren()
  if(feedTime) el('source').textContent='Investing.com · Updated '+dateTime(feedTime)
  else add(el('source'),'a','Selected US releases · December 2026 BLS schedule ↗','https://www.bls.gov/schedule/2026/12_sched.htm')
  const filter=el('filter').value
  const host=el('events')
  const expanded=new Set(Array.from(host.querySelectorAll('details[open]')).map(d=>d.dataset.id))
  host.replaceChildren()
  for(const e of events){
    const past=Date.parse(e.at)<=Date.now()
    if((filter==='past'&&!past)||(filter==='future'&&past)) continue
    const d=add(host,'details','')
    d.dataset.id=e.title+e.at
    d.open=expanded.has(d.dataset.id)
    const row=add(d,'summary','')
    add(row,'time',dateTime(e.at))
    add(row,'strong',e.title)
    add(row,'span',past?'Past':'Upcoming')
    explain(e,Date.now(),d)
    add(d,'a','Compare MCX prices and USD/INR ↗','metals.html')
  }
  if(!host.children.length) add(host,'p','No releases in this selection. Check the full calendar below.')
}
if(el('filter')) el('filter').onchange=renderEvents
let lastKey=''
function tick(){
  const now=Date.now()
  if(feedTime && now-feedTime>90000){feedTime=0;events=settings.events;lastKey=''}
  el('clock').textContent=ist(now,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' IST'
  const upcoming=events.filter(e=>Date.parse(e.at)>now)
  const key=Math.floor(now/60000)+'/'+upcoming.length
  if(key!==lastKey){
    renderEvents()
    if(el('hours')) updateSessions(new Date(now))
    lastKey=key
  }
  if(!el('release')) return
  const next=upcoming.find(e=>!e.impact||e.impact==='high')
  el('release').textContent=next?next.title:'View economic calendar'
  el('date').textContent=next?dateTime(next.at):'See the full release schedule'
  const s=next?Math.ceil((Date.parse(next.at)-now)/1000):0
  el('timer').textContent=next?[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':'):''
}
tick()
setInterval(tick,1000)
if(settings.streamURL){
  const stream=new EventSource(settings.streamURL)
  stream.onmessage=message=>{
    let data
    try{data=JSON.parse(message.data)}catch{return}
    const at=Date.parse(data?.asOf)
    if(!Number.isFinite(at)||at<feedTime||Math.abs(Date.now()-at)>90000)return
    if(Array.isArray(data.events)){
      events=list(data.events).filter(e=>e.title&&Number.isFinite(Date.parse(e.at))).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
      feedTime=at
      lastKey=''
      tick()
    }
    const items=list(data.news).filter(n=>n.title&&/^https:\/\/([a-z0-9-]+\.)*investing\.com\//i.test(n.url))
    if(el('feed')&&items.length){
      el('feed').replaceChildren()
      for(const n of items) add(el('feed'),'a',n.title,n.url)
    }
  }
}
