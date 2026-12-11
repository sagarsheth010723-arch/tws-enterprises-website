(()=>{
  const desk=document.getElementById('marketDesk')
  if(!desk)return
  try{localStorage.removeItem('tws-session-observations')}catch{}
  const nse='https://www.nseindia.com/market-data/live-market-indices'
  const mcx='https://www.mcxindia.com/en/market-data/market-watch'
  const markets={
    NSE:['India',[['Nifty 50',nse],['Bank Nifty',nse],['Sensex','https://www.bseindices.com/indices-details/code/16'],['NSE stocks','https://www.nseindia.com/market-data/live-equity-market']]],
    NYSE:['New York',[['NYSE market data','https://www.nyse.com/market-data'],['Nasdaq indices','https://www.nasdaq.com/market-activity/index']]],
    LSE:['London',[['London Stock Exchange','https://www.londonstockexchange.com/indices']]],
    TSE:['Tokyo',[['Japan Exchange Group','https://www.jpx.co.jp/english/markets/indices/']]]
  }
  const get=id=>document.getElementById(id)
  let active='NSE',metals=false
  const latest = new Map()
  const quoteTime = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
  const priceFormat = new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:4})
  function refreshQuotes(){
    const box=get('sessionPrices')
    if(!box)return
    const now=Date.now()
    const indices={
      NSE:[['Nifty 50','NSE:NIFTY50-INDEX'],['Bank Nifty','NSE:NIFTYBANK-INDEX'],['Sensex','BSE:SENSEX-INDEX']],
      NYSE:[['Dow Jones','DJI'],['Nasdaq Composite','IXIC']],
      LSE:[['FTSE 100','UKX']],TSE:[['Nikkei 225','N225']]
    }
    const normalize=s=>s.toUpperCase().replace(/^(NSE|BSE):/,'').replace(/-INDEX$/,'').replace(/[^A-Z0-9]/g,'').replace(/^NIFTYBANK$/,'BANKNIFTY').replace(/^NIFTY$/,'NIFTY50')
    const quotes=new Map()
    for(const [id,q] of latest){
      if(q.timestamp>now || now-q.timestamp>=5000){latest.delete(id);continue}
      if(q.session===active && !metals)quotes.set(normalize(q.symbol),q)
    }
    const cards=metals?[['Gold futures','GOLD'],['Silver futures','SILVER']]:indices[active].slice()
    for(const [key,q] of quotes){
      if(!cards.some(([,symbol])=>normalize(symbol)===key))cards.push([q.symbol,q.symbol])
    }
    const signature=JSON.stringify([active,metals,cards,Array.from(quotes.values())])
    if(box.dataset.signature===signature)return
    box.dataset.signature=signature
    const nodes=cards.map(([title,symbol])=>{
      const q=quotes.get(normalize(symbol))
      const card=document.createElement('article')
      card.className='instrument24'
      for(const [tag,value] of [['h4',title],['strong',q?priceFormat.format(q.price):'—'],['small',q?q.unit+' · '+q.provider+' · '+quoteTime.format(q.timestamp)+' IST':metals?'MCX · See exchange':'Awaiting verified quote']]){
        const field=document.createElement(tag)
        field.textContent=value
        card.append(field)
      }
      return card
    })
    box.replaceChildren(...nodes)
    get('quoteStatus').textContent=metals?'Contract prices and expiries are available on the exchange.':quotes.size?'Exchange ticks · timestamps in IST':settings.sessionQuoteStream?'Waiting for current exchange ticks.':'Real-time price feed is not connected.'

  }
  if(settings.sessionQuoteStream && /^https:\/\//.test(settings.sessionQuoteStream)){
    const source=new EventSource(settings.sessionQuoteStream)
    source.onmessage=event=>{
      try{
        const q=JSON.parse(event.data)
        if(!Object.hasOwn(markets,q.session)||typeof q.symbol!=='string'||!q.symbol.trim())return
        const key=q.session+'|'+q.symbol
        if(q.mode!=='realtime'||q.trading!==true||!q.provider||!q.unit||!Number.isFinite(q.price)||q.price<=0||!Number.isInteger(q.timestamp)){
          latest.delete(key)
        }else if(!latest.has(key)||latest.get(key).timestamp<=q.timestamp){latest.set(key,q)}
        refreshQuotes()
      }catch{latest.clear();refreshQuotes()}
    }
    source.onerror=()=>{latest.clear();refreshQuotes()}
    document.addEventListener('visibilitychange',()=>{latest.clear();refreshQuotes()})
    setInterval(refreshQuotes,500)
  }
  function display(){
    const [name,links]=markets[active]
    get('marketName').textContent=metals?'MCX metals':name+' market'
    const picker=get('segmentPicker')
    picker.replaceChildren()
    if(active==='NSE'){
      for(const [label,value] of [['Cash market',false],['MCX metals',true]]){
        const button=document.createElement('button')
        button.textContent=label
        button.setAttribute('aria-pressed',String(metals===value))
        button.onclick=()=>{metals=value;display();picker.querySelector('[aria-pressed=true]').focus()}
        picker.append(button)
      }
    }
    const box=get('providerQuotes')
    const message=document.createElement('p')
    message.textContent='Verified quotes unavailable. Open the exchange page to check its latest published reading and timestamp.'
    const list=document.createElement('div')
    list.className='chip21'
    for(const [title,url] of metals?[['MCX contract prices and expiries',mcx]]:links){
      const a=document.createElement('a')
      a.href=url;a.target='_blank';a.rel='noopener';a.textContent=title+' ↗';a.className='cta'
      list.append(a)
    }
    message.id='quoteStatus'
    const ticks=document.createElement('div')
    ticks.id='sessionPrices'
    box.replaceChildren(message,ticks,list)
    refreshQuotes()
    get('deskBody').hidden=true
  }
  document.addEventListener('tws-exchange',event=>{
    if(markets[event.detail]){active=event.detail;metals=false;display()}
  })
  const format=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
  function clock(){get('deskTime').textContent='Clock · '+format.format(Date.now())+' IST'}
  clock();setInterval(clock,15000);display()
})()
