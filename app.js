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
const askOneTrigger = el('askOneTrigger')
if (askOneTrigger?.tagName === 'BUTTON') {
  const link = document.createElement('a')
  link.id = askOneTrigger.id
  link.className = askOneTrigger.className
  link.href = new URL('ask-one.html', document.currentScript.src).href
  link.append(...askOneTrigger.childNodes)
  askOneTrigger.replaceWith(link)
  el('askOneDialog')?.remove()
}

// Use the same destination and brand artwork in every shared navigation area.
function addFundedOneLinks(anchor) {
  if (!anchor || document.getElementById('fundedOneLink')) return
  menuTrigger.setAttribute('aria-label', 'Menu')
  const base = document.currentScript.src
  function fundedLink() {
    const link = document.createElement('a')
    link.href = new URL('funded.html', base).href
    link.className = 'fundedOneNav'
    const image = document.createElement('img')
    image.width = 1800
    image.height = 320
    image.src = new URL('fundedone-logo.svg', base).href
    image.alt = 'FundedOne'
    image.addEventListener('error', () => {
      image.addEventListener('error', () => image.replaceWith('FundedOne'), {once:true})
      image.src = new URL('fundedone-logo.png', base).href
    }, {once:true})
    link.append(image)
    return link
  }
  const headerLink = fundedLink()
  headerLink.id = 'fundedOneLink'
  anchor.after(headerLink)
  const services = nav.querySelector('a[href$="portfolio.html"]')?.parentElement
  if (services) {
    const entry = fundedLink()
    const description = document.createElement('small')
    description.textContent = 'Compare accounts, trading rules and payouts.'
    entry.append(description)
    services.append(entry)
  }
  const portfolio = document.querySelector('.footGrid45 a[href$="portfolio.html"]')
  portfolio?.after(fundedLink())
}
addFundedOneLinks(el('askOneTrigger'))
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

const deskTime=el('deskTime')
if(deskTime){
  const format=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
  const sync=()=>{deskTime.textContent='Clock · '+format.format(Date.now())+' IST'}
  sync()
  setInterval(sync,15000)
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
const analysisHost=el('technical')
const analysisSelect=el('taSelect')
let analysisStarted=false
function startAnalysis(){
  analysisStarted=true
  showAnalysis()
}
if(analysisSelect && analysisHost){
  analysisSelect.onchange=startAnalysis
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting)) return
      observer.disconnect()
      if(!analysisStarted) startAnalysis()
    },{rootMargin:'260px'})
    observer.observe(analysisHost)
  }else startAnalysis()
}
const usHost=el('marlin')
const usDisclosure=usHost?.closest('details')
let usTheme
function loadUSIfOpen(){
  if((!usDisclosure || usDisclosure.open) && usHost && usTheme!==widgetTheme()){
    usTheme=widgetTheme()
    showUS()
  }
}
usDisclosure?.addEventListener('toggle',loadUSIfOpen)
loadUSIfOpen()
new MutationObserver(()=>{
  loadUSIfOpen()
  if(analysisStarted)showAnalysis()
  if(el('fullList'))el('impactFilter').onchange()
  if(el('majorList')?.children.length)calendar(el('majorList'),'in,us','1')
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})


;(() => {
  const form = el('askOneForm')
  if (!form) return
  const fields = el('askOneFields')
  const status = el('askOneStatus')
  const question = el('askOneQuestion')
  const input = el('askOneImage')
  const reply = el('askOneReply')
  const answer = el('askOneAnswer')
  const newChat = el('askOneNewChat')
  let activeRequest
  newChat?.addEventListener('click', () => {
    activeRequest?.abort()
    activeRequest = undefined
    form.reset()
    fields.disabled = !endpoint
    reply.hidden = true
    answer.replaceChildren()
    status.textContent = endpoint ? 'New chat started.' : 'Ask ONE is waiting for its backend connection.'
    if (endpoint) question.focus()
  })
  let endpoint
  try {
    const url = new URL(settings.askOneEndpoint)
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname) &&
      ['localhost', '127.0.0.1'].includes(location.hostname)
    if ((url.protocol === 'https:' || local) && !url.username && !url.password) endpoint = url.href
  } catch {}
  if (!endpoint) return
  fields.disabled = false
  status.textContent = 'Ask a market education question or share a chart.'

  form.querySelectorAll('[data-prompt]').forEach(button => {
    button.addEventListener('click', () => {
      question.value = button.dataset.prompt
      question.focus()
    })
  })

  function render(parts) {
    answer.replaceChildren()
    for (const part of parts) {
      if (typeof part?.text !== 'string') continue
      const paragraph = document.createElement('p')
      const chars = Array.from(part.text)
      let cursor = 0
      for (const cite of Array.isArray(part.citations) ? part.citations : []) {
        if (!cite || !Number.isInteger(cite.start) || !Number.isInteger(cite.end) ||
          cite.start < cursor || cite.end <= cite.start || cite.end > chars.length) continue
        let url
        try { url = new URL(cite.url) } catch { continue }
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) continue
        paragraph.append(chars.slice(cursor, cite.start).join(''))
        const link = document.createElement('a')
        link.href = url.href
        link.textContent = chars.slice(cite.start, cite.end).join('')
        link.title = String(cite.title || url.hostname)
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        paragraph.append(link)
        cursor = cite.end
      }
      paragraph.append(chars.slice(cursor).join(''))
      answer.append(paragraph)
    }
    if (!answer.textContent.trim()) throw new Error('No complete reply was received. Please try again.')
    reply.hidden = false
    // Focus the container so keyboard and screen-reader users reach the disclaimer first.
    reply.tabIndex = -1
    reply.focus()
  }

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (fields.disabled) return
    const text = question.value.trim()
    if (!text) { question.focus(); return }
    const file = input.files[0]
    if (file && (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 2*1024*1024)) {
      status.textContent = 'Choose a PNG, JPEG or WebP up to 2 MB.'
      return
    }
    const request = new AbortController()
    activeRequest = request
    fields.disabled = true
    reply.hidden = true
    status.textContent = 'Preparing your reply…'
    try {
      const image = file ? await new Promise((resolve,reject)=>{
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      }) : undefined
      if (request.signal.aborted) return
      const response = await fetch(endpoint,{
        method:'POST',
        credentials:'omit',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question:text,image}),
        signal:AbortSignal.any([request.signal, AbortSignal.timeout(110_000)])
      })
      if (response.status === 429) throw new Error('Ask ONE is busy. Please try again in a minute.')
      if (response.status === 503) throw new Error('Ask ONE is temporarily unavailable. Please try again later.')
      if (!response.ok) throw new Error('Ask ONE could not get a reply. Please try again.')
      const payload = await response.json()
      if (!Array.isArray(payload.parts)) throw new Error('No complete reply was received. Please try again.')
      if (activeRequest !== request) return
      render(payload.parts)
      status.textContent = 'Reply ready.'
    } catch (error) {
      if (activeRequest !== request) return
      status.textContent = error instanceof Error && ['Error'].includes(error.name) ? error.message : 'Ask ONE is temporarily unavailable. Please try again.'
    } finally {
      if (activeRequest === request) {
        activeRequest = undefined
        fields.disabled = false
      }
    }
  })
})()
