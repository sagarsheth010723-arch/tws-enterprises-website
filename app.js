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
const instruments=[
  ['XAUUSD','OANDA:XAUUSD','Gold / US Dollar','Au'],
  [settings.goldLabel,settings.goldSymbol,settings.goldLabel,'Au'],
  ['DXY','TVC:DXY','US Dollar Index','$'],
  ['USDINR','FX_IDC:USDINR','US Dollar / Indian Rupee','₹'],
  ['Nifty 50','NSE:NIFTY','Nifty 50','50'],
  ['Bank Nifty','NSE:BANKNIFTY','Bank Nifty','BN']
]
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
  const ready=settings.priceINR>0 && settings.qrImage && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(settings.ordersURL)
  const modal=el('payment')
  el('availability').textContent=ready?'Payment is checked before email delivery.':'Checkout opening soon. The sample is available now.'
  if(ready){
    const price='₹'+settings.priceINR.toLocaleString('en-IN')
    el('amount').textContent='Pay '+price+' via Google Pay'
    el('buy').textContent+=' · '+price
    el('zoom').href=settings.qrImage
    el('qr').src=settings.qrImage
    el('receipt').action=settings.ordersURL
  }
  el('buy').onclick=()=>{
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
