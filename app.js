const el=id=>document.getElementById(id)
function add(parent,tag,text,url){
  const node=document.createElement(tag)
  node.textContent=text
  if(url) node.href=url
  parent.append(node)
  return node
}
const nav = el('nav')
const menuTrigger = el('menu')
const desktopNav = matchMedia('(min-width: 1050px)')
const groups = Array.from(nav.querySelectorAll('details'))
function closeGroups(except) {
  groups.forEach(group => { if (group !== except) group.open = false })
}
function setMobileMenu(open) {
  nav.classList.toggle('show', open)
  menuTrigger.setAttribute('aria-expanded', String(open))
  if (!open) closeGroups()
}
menuTrigger.addEventListener('click', () => setMobileMenu(!nav.classList.contains('show')))
desktopNav.addEventListener('change', () => setMobileMenu(false))
groups.forEach(group => group.addEventListener('toggle', () => {
  if (group.open) closeGroups(group)
}))
document.addEventListener('click', event => {
  if (menuTrigger.contains(event.target)) return
  if (!nav.contains(event.target) || event.target.closest('a')) setMobileMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const group = groups.find(item => item.open)
  if (group) {
    group.open = false
    group.querySelector('summary').focus()
  } else if (!desktopNav.matches && nav.classList.contains('show')) {
    setMobileMenu(false)
    menuTrigger.focus()
  }
})
for(const a of document.querySelectorAll('header a')){
  if(a.pathname===location.pathname || (location.pathname.endsWith('/') && a.getAttribute('href')==='index.html')) a.setAttribute('aria-current','page')
}
function card(host,title,body,label,url){
  const c=add(host,'article','')
  add(c,'h2',title)
  add(c,'p',body)
  add(c,'a',label,url)
}
if(el('contacts')){
  for(const n of [settings.phone,settings.whatsapp]){
    const number='+91 '+n.slice(2,7)+' '+n.slice(7)
    card(el('contacts'),'Phone',number,'Call now ↗','tel:+'+n)
    if(n===settings.whatsapp) card(el('contacts'),'WhatsApp',number,'Start chat ↗','https://wa.me/'+n)
  }
  card(el('contacts'),'Email',settings.email,'Write to us ↗','mailto:'+settings.email)
}
if(el('clock')){
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'medium'})
  const update=()=>el('clock').textContent=clock.format(new Date())+' IST'
  update()
  setInterval(update,1000)
}
if(el('buy')){
  let page=1
  function show(n){
    page=n
    el('page').src='page'+page+'.jpg'
    el('page').alt='Course sample page '+page
    el('num').textContent=page+' / 5'
    el('prev').disabled=page===1
    el('next').disabled=page===5
  }
  el('prev').onclick=()=>show(page-1)
  el('next').onclick=()=>show(page+1)
  const gateway=settings.priceINR>0 && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(settings.gatewayURL)
  const ready=!gateway && settings.priceINR>0 && settings.qrImage && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(settings.ordersURL)
  const modal=el('payment')
  el('availability').textContent=ready?'Payment is checked before email delivery.':'Checkout opening soon. Contact us for availability.'
  if(ready){
    const price='₹'+settings.priceINR.toLocaleString('en-IN')
    el('amount').textContent='Pay '+price+' via Google Pay'
    el('buy').textContent+=' · '+price
    el('zoom').href=settings.qrImage
    el('qr').src=settings.qrImage
    el('receipt').action=settings.ordersURL
  }
  if(gateway){
    el('buy').textContent='Continue to checkout'
    const showPrice=async()=>{
      try{
        const res=await fetch(settings.gatewayURL,{cache:'no-store'})
        const {price}=await res.json()
        if([0,499,999].includes(price))el('priceLabel').textContent=price?'₹'+price:'Reserved'
      }catch{el('priceLabel').textContent='Check price'}
    }
    el('priceLabel').textContent='Check price'
    showPrice()
    el('availability').textContent='Delivery by email after payment verification.'
    el('pay').hidden=true
    el('offline').hidden=true
    el('receipt').action=settings.gatewayURL
    el('receipt').elements.utr.parentElement.remove()
    el('receipt').querySelector('p').textContent='Check your delivery email before continuing to Razorpay.'
    el('receipt').querySelector('button').textContent='Continue to payment'
  }
  el('buy').onclick=()=>{
    if(gateway){el('receipt').hidden=false;modal.showModal();return}
    el('pay').hidden=!ready
    el('receipt').hidden=true
    el('offline').hidden=!!ready
    modal.showModal()
  }
  modal.querySelector('.close').onclick=()=>modal.close()
  el('paid').onclick=()=>{
    el('pay').hidden=true
    el('receipt').hidden=false
    el('receipt').elements.utr.focus()
  }
}

const instruments=[
  ['NIFTY','Nifty 50','NSE','indices/s-p-cnx-nifty'],
  ['BANKNIFTY','Bank Nifty','NSE','indices/bank-nifty'],
  ['SENSEX','Sensex','BSE','indices/sensex'],
  ['GIFTNIFTY','GIFT Nifty (SGX Nifty)','NSE IX','indices/gift-nifty-50-c1-futures'],
  ['DJI','Dow Jones','US','indices/us-30'],
  ['IXIC','Nasdaq Composite','US','indices/nasdaq-composite'],
  ['USDINR','USD/INR','FX','currencies/usd-inr'],
  ['DXY','Dollar Index','DXY','indices/usdollar'],
  ['GC','Gold COMEX','COMEX','commodities/gold'],
  ['SI','Silver COMEX','COMEX','commodities/silver'],
  ['GOLDM','Gold Mini MCX','MCX','commodities/gold-mini?cid=1219746'],
  ['SILVERM','Silver Mini MCX','MCX','commodities/silver-mini?cid=1219743'],
  ['GOLD','Gold MCX','MCX','search/?q=MCX%20Gold%20Futures'],
  ['SILVER','Silver MCX','MCX','search/?q=MCX%20Silver%20Futures']
].map(([id,name,exchange,path])=>({id,name,exchange,url:'https://in.investing.com/'+path}))
const indian = [
  ['NSE:NIFTY50','Nifty 50','NIFTY'],
  ['NSE:BANKNIFTY','Bank Nifty','BANKNIFTY'],
  ['BSE:SENSEX','Sensex','SENSEX'],
  ['NSE:MIDCPNIFTY','Nifty Midcap Select'],
  ['NSE:FINNIFTY','Nifty Financial Services'],
  ['BSE:BANKEX','Bankex'],
  ['NSE:NIFTYNEXT50','Nifty Next 50']
].map(([key,name,chartId])=>({key,name,chartId,url:instruments.find(item=>item.id===chartId)?.url||'https://www.nseindia.com/market-data/live-market-indices'}))
indian.find(item=>item.key==='BSE:BANKEX').url='https://www.bseindia.com/'
const mcxProducts = [
  ['GOLD','Gold MCX'], ['GOLDM','Gold Mini MCX'],
  ['SILVER','Silver MCX'], ['SILVERM','Silver Mini MCX']
].map(([symbol,name])=>({key:'MCX:'+symbol,name,chartId:symbol,url:'https://www.mcxindia.com/en/market-data/market-watch'}))

function marketLink(parent,item){
  const a=add(parent,'a',item.name,item.url)
  a.target='_blank'
  a.rel='noopener'
  return a
}

const indiaQuotes = (() => {
  const root = el('ticker')
  const cash = [...indian, {key:'NSEIX:GIFTNIFTY',name:'GIFT Nifty',chartId:'GIFTNIFTY',url:instruments.find(item=>item.id==='GIFTNIFTY').url}]
  const base = [...cash,...mcxProducts]
  const indexKeys = new Set(cash.map(item=>item.key))
  const metalKeys = new Set(mcxProducts.map(item=>item.key))
  const validSymbol = /^[A-Z0-9][A-Z0-9&.-]{0,29}$/
  const valueFormat = new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
  const timeFormat = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit'})
  const dateFormat = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'})
  const dateKey = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'})
  const snapshotMaxAge = 60000
  const tickMaxAge = 45000
  const rows = new Map()
  let snapshot, rosterKey = '', state = 'unconfigured'
  let endpoint
  try {
    if (settings.marketQuoteSnapshotURL) {
      const candidate = new URL(settings.marketQuoteSnapshotURL,location.href)
      if (candidate.protocol==='https:' || (candidate.origin===location.origin && location.hostname==='localhost')) endpoint = candidate
    }
  } catch {}
  if (endpoint) state = 'connecting'

  function renderTicker(stocks) {
    const roster = stocks.map(stock=>stock.key).join(',')
    if (root.childElementCount && roster===rosterKey) return
    rosterKey=roster
    for (const group of root.children)
      for (const link of group.querySelectorAll('[data-constituent]')) link.remove()
    const items=[...(root.childElementCount ? [] : base),...stocks]
    for (let copy=0;copy<2;copy++){
      const group=root.children[copy]||add(root,'div','')
      if(copy) group.setAttribute('aria-hidden','true')
      for(const item of items){
        const localChart=el('workspaceChart') && item.chartId
        const link=localChart ? add(group,'a',item.name,'#symbolForm') : marketLink(group,item)
        if(localChart) link.dataset.chartId=item.chartId
        if(copy) link.tabIndex=-1
        if (!item.chartId && stocks.includes(item)) link.dataset.constituent=''
        const value=add(link,'span','—')
        value.className='tickerValue51'
        if(!rows.has(item.key)) rows.set(item.key,[])
        rows.get(item.key).push({link,value})
      }
    }
    for (const [key,entries] of rows) {
      const attached=entries.filter(entry=>entry.link.isConnected)
      if(attached.length) rows.set(key,attached)
      else rows.delete(key)
    }
  }

  function current(key) {
    const now=Date.now()
    if(!snapshot || now-snapshot.at>snapshotMaxAge) return null
    const quote=snapshot.quotes.get(key)
    if(quote?.kind==='live' && now-quote.at>tickMaxAge) return null
    return quote || null
  }

  function refresh() {
    for(const [key,entries] of rows) {
      const q=current(key)
      const value=q ? valueFormat.format(q.price)+(q.kind==='official-close'?' Close':'') : '—'
      const detail=q ? description(q) : 'Verified quote unavailable'
      for(const row of entries) {
        if(row.value.textContent!==value) row.value.textContent=value
        if(row.link.title!==detail) row.link.title=detail
      }
    }
    document.dispatchEvent(new Event('tws-quote-update'))
  }

  function description(q) {
    const label=q.kind==='live'? 'Live · '+timeFormat.format(q.at)+' IST' : 'Official close · '+dateFormat.format(q.at)
    return [label,q.unit,q.contract?'Expiry '+q.contract:null,q.provider].filter(Boolean).join(' · ')
  }

  function ingest(batch) {
    const now=Date.now()
    const at=Date.parse(batch?.asOf)
    if(!Number.isFinite(at)||at>now+5000||now-at>snapshotMaxAge||at<=(snapshot?.at??0)) return false
    if(!Array.isArray(batch.quotes)||batch.quotes.length>70) return false
    const stocks=Array.isArray(batch.nifty50) && batch.nifty50.length===50 &&
      batch.nifty50.every(s=>typeof s==='string'&&validSymbol.test(s)) && new Set(batch.nifty50).size===50
      ? batch.nifty50.map(symbol=>({key:'NSE:EQ:'+symbol,name:symbol,url:'https://www.nseindia.com/get-quotes/equity?symbol='+encodeURIComponent(symbol)})) : []
    const equities=new Set(stocks.map(stock=>stock.key))
    const quotes=new Map()
    for(const q of batch.quotes) {
      if(!q || !Number.isFinite(q.price)||q.price<=0 || typeof q.provider!=='string'||!q.provider.trim()||q.provider.length>60||
         !['INR','pts','INR/10g','INR/kg','INR/troy oz'].includes(q.unit)) continue
      const metal=metalKeys.has(q.key)
      if(!metal&&!indexKeys.has(q.key)&&!equities.has(q.key)) continue
      if(q.unit!==(metal ? (q.key.startsWith('MCX:GOLD')?'INR/10g':'INR/kg') : indexKeys.has(q.key)?'pts':'INR')) continue
      if(metal && (typeof q.contract!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(q.contract)||q.contract<dateKey.format(at))) continue
      const quoteAt=Date.parse(q.timestamp)
      if(!Number.isFinite(quoteAt)||quoteAt>at+5000) continue
      if(q.kind==='live' ? q.marketState!=='open'|| now-quoteAt>tickMaxAge :
         q.kind!=='official-close'||q.marketState!=='closed'||now-quoteAt>14*86400000) continue
      if(quotes.has(q.key)&&quotes.get(q.key).at>=quoteAt) continue
      quotes.set(q.key,{...q,at:quoteAt})
    }
    snapshot={at,quotes}
    state='ready'
    renderTicker(stocks)
    refresh()
    return true
  }

  async function poll() {
    try {
      const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(8000),credentials:'omit'})
      if(!response.ok || !ingest(await response.json())) state='waiting'
    } catch {state='waiting'}
    refresh()
    setTimeout(poll,15000)
  }

  renderTicker([])
  if(endpoint) {
    poll()
    setInterval(refresh,5000)
    document.addEventListener('visibilitychange',refresh)
  }
  if (typeof ResizeObserver==='function') new ResizeObserver(()=>{
    const length=root.firstElementChild.getBoundingClientRect().width
    if(length>0) root.style.setProperty('--ticker-duration',Math.max(38,length/44)+'s')
  }).observe(root.firstElementChild)
  return {current,description,format:price=>valueFormat.format(price),state:()=>state}
})()

el('pause').onclick=()=>{
  const paused=el('ticker').classList.toggle('paused')
  el('pause').textContent=paused?'▶':'Ⅱ'
  el('pause').setAttribute('aria-label',paused?'Play ticker':'Pause ticker')
}
if(settings.marketStream||settings.snapshotURL){
  let stamp=0
  function ingest(message){
    let data
    try{data=JSON.parse(message.data)}catch{return}
    const at=Date.parse(data?.asOf)
    if(!Number.isFinite(at)||at<=stamp||Math.abs(Date.now()-at)>90000) return
    window.dispatchEvent(new CustomEvent("schedule",{detail:data}))
    stamp=at
  }
  if(settings.marketStream){
    const stream=new EventSource(settings.marketStream)
    stream.onmessage=ingest
  }else{
    async function poll(){
      try{
        const response=await fetch(settings.snapshotURL,{cache:'no-store',signal:AbortSignal.timeout(10000)})
        if(response.ok) ingest({data:await response.text()})
      }catch{ /* Existing quotes expire below. */ }
      finally{setTimeout(poll,15000)}
    }
    poll()
  }

}

const impactGuides={
  'Productivity and costs':[
    'Compare the revised figures with expectations. Faster output per hour can absorb higher wages, so read both numbers together.',
    'Unit labor costs above forecast, productivity weaker',
    'Unit labor costs below forecast, productivity stronger',
    'If both rise, check whether US yields and the Dollar Index (DXY) agree before reading a direction. A small revision may have little effect.'
  ],
  'Federal Reserve rate decision':[
    'Compare the rate decision and projected rate path with what markets had priced in.',
    'Higher rates or fewer cuts than expected','Lower rates or more cuts than expected',
    'Even an unchanged rate can move markets. The press conference may reverse the first reaction.'
  ],
  'FOMC press conference':[
    'Listen for how the Fed Chair balances inflation and employment risks against the earlier statement.',
    'More emphasis on persistent inflation','More concern about slowing employment',
    'Watch the two-year Treasury yield during the Q&A. Early moves can reverse.'
  ],
  'FOMC meeting minutes':[
    'Look for differences between the earlier meeting discussion and current market expectations.',
    'More support for keeping rates elevated','Broader support for easing',
    'New inflation or jobs data since the meeting may outweigh the minutes.'
  ],
  'US Consumer Price Index':[
    'Compare monthly headline and core inflation with forecasts. Check whether shelter and services confirm the surprise.',
    'Core inflation above forecast','Core inflation below forecast',
    'A fuel-driven headline surprise may fade if core inflation moves the other way.'
  ],
  'US Producer Price Index':[
    'Check whether producer price changes extend beyond energy to core goods and services.',
    'Broad price pressure above forecast','Core producer prices softer than forecast',
    'Producer costs may be absorbed by firms. The effect on consumer inflation can be limited.'
  ],
  'Import and export prices':[
    'Separate fuel from nonfuel imports. Export prices also reflect foreign demand.',
    'Broad import inflation above forecast','Nonfuel import prices below forecast',
    'An oil-only move may have little effect on US rates. Higher oil costs can independently weigh on the rupee.'
  ],
  'Real earnings':[
    'Real earnings measure purchasing power after inflation. Check hours worked and the CPI release at the same time.',
    'Stronger real earnings and firm demand','Weaker real earnings and softer demand',
    'Higher real pay driven by lower inflation can support equities and gold together. CPI may dominate.',
    'Stronger spending could support Nifty and industrial silver. If US yields rise, gold may soften and USD/INR may rise.',
    'Slower spending could weigh on equities and silver. Falling real yields may support gold, while safe-haven dollar demand could lift USD/INR.'
  ],
  'India Consumer Price Index':[
    'Compare inflation with consensus and check whether food prices or broader costs drove the surprise.',
    'Inflation above forecast','Inflation below forecast',
    'Food volatility can fade. Watch Indian bond yields and the rupee before interpreting the move.',
    'Fewer expected RBI cuts may pressure Nifty and Bank Nifty. If higher yields strengthen the rupee, USD/INR and MCX metals may ease.',
    'More room for RBI cuts may support rate-sensitive shares. If the rupee weakens, higher USD/INR can lift MCX gold and silver.'
  ],
  'Index of Industrial Production':[
    'Compare output growth with expectations and check manufacturing, mining and electricity separately.',
    'Broad industrial growth above forecast','Output below forecast',
    'Base effects can distort annual growth. Global industrial demand generally matters more for silver.',
    'Cyclical shares and credit demand may benefit. A firmer rupee could lower USD/INR and limit MCX gains even if silver demand improves.',
    'Cyclical shares may weaken. If USD/INR rises, rupee weakness could cushion local silver losses and support MCX gold.'
  ]
}
function addImpact(row,event){
  const guide=impactGuides[event.title]
  if(!guide)return
  const [focus,first,second,mixed,
    firstMove='If US real yields and DXY rise, gold and silver may fall. USD/INR may rise, cushioning losses on MCX. Nifty and Bank Nifty could face pressure at the next open.',
    secondMove='If US real yields and DXY fall, gold and silver may gain. Lower USD/INR could trim MCX gains. Nifty and Bank Nifty may benefit if growth concerns stay muted.']=guide
  const panel=add(row,'details','')
  panel.className='impactGuide'
  const toggle=add(panel,'summary','Market impact')
  toggle.setAttribute('aria-label','Market impact for '+event.title)
  add(panel,'p',focus)
  const grid=add(panel,'div','')
  for(const [condition,reaction] of [[first,firstMove],[second,secondMove]]){
    const item=add(grid,'section','')
    add(item,'h4',condition)
    add(item,'p',reaction)
  }
  add(panel,'p',mixed)
  add(panel,'small','TWS educational scenarios · See Release results for supported data.')
}

function calendar(host,countries,impact){
  host.replaceChildren()
  const releases=impact==='1' ? settings.featuredEvents : settings.featuredEvents.concat(settings.otherEvents)
  const upcoming=releases.filter(event=>countries.split(',').includes(event.country.toLowerCase()) && (Date.parse(event.at)>Date.now() || (host.id==='fullList' && el('includePast')?.checked)))
    .sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
  const fmt=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true})
  const list=add(host,'div','')
  list.className='twsAgenda'
  for(const event of upcoming){
    const row=add(list,'div','')
    const time=add(row,'time',fmt.format(new Date(event.at))+' IST')
    time.dateTime=event.at
    add(row,'b',event.country==='IN'?'India':'US')
    add(row,'strong',event.title)
    add(row,'small',settings.featuredEvents.includes(event)?'High':'Other')
    addImpact(row,event)
    if(host.id==='fullList')row.dataset.event=JSON.stringify(event)
  }
  if(!upcoming.length)add(list,'p','No upcoming entries in the saved schedule. Check the full calendar below.')
  const source='https://www.tradingview.com/economic-calendar/'
  const link=add(host,'a','Full calendar on TradingView ↗',source)
  link.target='_blank'
  link.rel='noopener'
  link.className='agendaLink'
  if(host.id==='fullList'){
    const panel=add(host,'details','')
    add(panel,'summary','More releases and results · TradingView')
    const view=add(panel,'div','')
    panel.ontoggle=()=>{
      if(panel.open && !view.children.length)tradingWidget(view,'events',{countryFilter:countries,importanceFilter:impact},source,'Economic calendar')
    }
  }
  clearTimeout(host.nextRefresh)
  const future=upcoming.find(e=>Date.parse(e.at)>Date.now())
  if(future)host.nextRefresh=setTimeout(()=>calendar(host,countries,impact),Math.min(2147483000,Math.max(1000,Date.parse(future.at)-Date.now()+100)))
}
if(el('fullList')){
  const buttons=document.querySelectorAll('[data-country]')
  const refreshCalendar=()=>{
    const selectedCountry=document.querySelector('[data-country][aria-pressed=true]').dataset.country
    calendar(el('fullList'),selectedCountry,el('impactFilter').value)
  }
  for(const btn of buttons) btn.onclick=()=>{
    for(const item of buttons) item.setAttribute('aria-pressed',String(item===btn))
    refreshCalendar()
  }
  el('impactFilter').onchange=refreshCalendar
  refreshCalendar()
}
if(el('majorList')){
  const panel=el('majorList').parentElement
  panel.ontoggle=()=>{
    if(panel.open && !el('majorList').children.length) calendar(el('majorList'),'in,us','1')
  }
}
if(el('eventName')){
  const digits=document.querySelectorAll('.countdown b')
  const display=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true})
  let liveEvents=[]
  let updated=0
  function countdown(){
    const now=Date.now()
    const fromFeed=updated && Math.abs(now-updated)<90000
    const events=fromFeed?liveEvents:settings.featuredEvents
    const next=events.filter(e=>e && ['US','IN'].includes(e.country) && e.title && Date.parse(e.at)>now).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))[0]
    document.querySelector('.countdown').hidden=!next
    if(!next){
      el('nation').textContent='INDIA + US'
      el('eventName').textContent='Economic releases'
      el('eventTime').textContent='See the current schedule below'
      if(el('majorList') && !el('majorList').children.length) el('majorList').parentElement.open=true
      return
    }
    el('nation').textContent=(next.country==='IN'?'INDIA':'UNITED STATES')+(fromFeed?' · LIVE SCHEDULE':' · FEATURED')
    el('eventName').textContent=next.title
    el('eventTime').dateTime=next.at
    el('eventTime').textContent=display.format(new Date(next.at))+' IST'
    const s=Math.ceil((Date.parse(next.at)-now)/1000)
    const values=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60]
    digits.forEach((node,i)=>node.textContent=String(values[i]).padStart(2,'0'))
  }
  window.addEventListener('schedule',e=>{
    const data=e.detail
    if(!Array.isArray(data.events)||Date.parse(data.asOf)<=updated) return
    updated=Date.parse(data.asOf)
    liveEvents=data.events.filter(item=>item?.impact==='high'||item?.impact===3)
    countdown()
  })
  countdown()
  setInterval(countdown,1000)
}

function widgetTheme(){
  return document.documentElement.dataset.theme==='dark'?'dark':'light'
}
function providerFrame(host,title,url,reload){
  const slot=document.createElement('div')
  slot.className='providerSlot'
  host.replaceChildren(slot)
  const loading=add(slot,'span','Loading '+title+'…')
  loading.className='providerLoading'
  const bar=add(host,'div','')
  bar.className='attribution'
  const link=add(bar,'a',title+' ↗',url)
  link.target='_blank'
  link.rel='noopener'
  add(bar,'button','Reload').onclick=reload
  function failed(){
    if(!slot.isConnected)return
    loading.textContent='Widget unavailable. Open the provider link below or reload.'
    loading.hidden=false
  }
  const timer=setTimeout(failed,20000)
  function observe(frame){
    frame.title=title
    frame.addEventListener('load',()=>{clearTimeout(timer);loading.hidden=true})
    frame.addEventListener('error',()=>{clearTimeout(timer);failed()})
  }
  return {slot,observe,failed}
}
function tradingWidget(host,type,params,url,title){
  const reload=()=>tradingWidget(host,type,params,url,title)
  const {slot,observe,failed}=providerFrame(host,title+' by TradingView',url,reload)
  const box=add(slot,'div','')
  box.className='tradingview-widget-container'
  add(box,'div','').className='tradingview-widget-container__widget'
  const watcher=new MutationObserver(()=>{
    const frame=slot.querySelector('iframe')
    if(frame){observe(frame);watcher.disconnect()}
  })
  watcher.observe(slot,{childList:true,subtree:true})
  const script=document.createElement('script')
  script.async=true
  script.src='https://s3.tradingview.com/external-embedding/embed-widget-'+type+'.js'
  script.textContent=JSON.stringify({width:'100%',height:'100%',locale:'en',colorTheme:widgetTheme(),isTransparent:false,...params})
  script.onerror=()=>{watcher.disconnect();failed()}
  box.append(script)
}
function showAnalysis(){
  const select=el('taSelect')
  const symbol=select.value
  const name=select.selectedOptions[0].textContent
  const url='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(symbol)
  tradingWidget(el('technical'),'technical-analysis',{symbol,interval:'15m',showIntervalTabs:true,displayMode:'single'},url,name+' technical analysis')
}
function showUS(){
  const {slot,observe}=providerFrame(el('marlin'),'Economic calendar by MarlinFx','https://marlinfx.com/calendar/',showUS)
  const frame=document.createElement('iframe')
  observe(frame)
  frame.src='https://marlinfx.com/embed/calendar/?rows=8&theme='+widgetTheme()
  slot.append(frame)
}
if(el('taSelect')){
  el('taSelect').onchange=showAnalysis
  showAnalysis()
}
if(el('marlin'))showUS()
new MutationObserver(()=>{
  if(el('marlin'))showUS()
  if(el('taSelect'))showAnalysis()
  if(el('fullList'))el('impactFilter').onchange()
  if(el('majorList')?.children.length)calendar(el('majorList'),'in,us','1')
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})

