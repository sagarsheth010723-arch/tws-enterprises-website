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
document.onclick=e=>{
  const toggle=e.target.closest('#menu')
  if(toggle) menu(!el('nav').classList.contains('show'))
  else if(!e.target.closest('nav') || e.target.closest('a')) menu(false)
  for(const item of document.querySelectorAll('.drop')) if(!item.contains(e.target)) item.open=false
}
document.onkeydown=e=>{
  if(e.key==='Escape'){
    menu(false)
    for(const item of document.querySelectorAll('.drop')) item.open=false
  }
}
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
const indian=instruments.filter(i=>['NSE','BSE','NSE IX','MCX'].includes(i.exchange))

let quotes=new Map()
let stamp=0
const prices=new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:4})
function format(q){
  return q?prices.format(q.price)+(Number.isFinite(q.changePct)?'  '+(q.changePct>0?'+':'')+q.changePct.toFixed(2)+'%':''):''
}
function marketLink(parent,item){
  const a=add(parent,'a',item.name,item.url)
  a.target='_blank'
  a.rel='noopener'
  return a
}
for(let copy=0;copy<2;copy++){
  const group=add(el('ticker'),'div','')
  if(copy) group.setAttribute('aria-hidden','true')
  for(const item of indian){
    const link=el('workspaceChart') ? add(group,'a',item.name,'#symbolForm') : marketLink(group,item)
    if(el('workspaceChart'))link.dataset.chartId=item.id
    if(copy) link.tabIndex=-1
    add(link,'span','').dataset.price=item.id
  }
}
el('pause').onclick=()=>{
  const paused=el('ticker').classList.toggle('paused')
  el('pause').textContent=paused?'▶':'Ⅱ'
  el('pause').setAttribute('aria-label',paused?'Play ticker':'Pause ticker')
}
function refreshPrices(){
  window.dispatchEvent(new Event('prices'))
  for(const tag of document.querySelectorAll('[data-price]')){
    const q=quotes.get(tag.dataset.price)
    tag.textContent=format(q)||tag.dataset.fallback||''
    tag.className=q?.changePct<0?'down':q?.changePct>0?'up':''
  }

}
if(settings.marketStream||settings.snapshotURL){
  function ingest(message){
    let data
    try{data=JSON.parse(message.data)}catch{return}
    const at=Date.parse(data?.asOf)
    if(!Number.isFinite(at)||at<=stamp||Math.abs(Date.now()-at)>90000) return
    window.dispatchEvent(new CustomEvent("schedule",{detail:data}))
    if(!Array.isArray(data.quotes)) return
    stamp=at
    quotes=new Map(data.quotes.filter(q=>Number.isFinite(q?.price) && q.price>0 && (!q.observed || Math.abs(Date.now()-q.observed*1000)<90000)).map(q=>[q.id,q]))
    refreshPrices()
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
  setInterval(()=>{
    const before=quotes.size
    for(const [id,q] of quotes){
      if(Date.now()-(q.observed?q.observed*1000:stamp)>90000) quotes.delete(id)
    }
    if(before!==quotes.size)refreshPrices()
  },1000)
}

function calendar(host,countries,impact){
  host.replaceChildren()
  const releases=impact==='1' ? settings.featuredEvents : settings.featuredEvents.concat(settings.otherEvents)
  const upcoming=releases.filter(event=>countries.split(',').includes(event.country.toLowerCase()) && Date.parse(event.at)>Date.now())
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
  if(upcoming.length)host.nextRefresh=setTimeout(()=>calendar(host,countries,impact),Math.min(2147483000,Math.max(1000,Date.parse(upcoming[0].at)-Date.now()+100)))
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

