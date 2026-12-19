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
  const relay = typeof settings.sessionQuoteStream === 'string' ? settings.sessionQuoteStream.trim() : ''
  const configured = /^https:\/\//i.test(relay) && typeof EventSource === 'function'
  let feedState = configured ? 'connecting' : 'exchange'
  const titles = {NSE:'India cash indices', NYSE:'US indices', LSE:'UK indices', TSE:'Japan indices'}
  const quoteTime = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
  const priceFormat = new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:4})
  function refreshQuotes(){
    const box=get('sessionPrices')
    if(!box)return
    if (active==='NSE') { refreshIndia(box); return }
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
    const cards = indices[active]
    const signature = JSON.stringify([active, metals, feedState, Array.from(quotes.values())])
    if (box.dataset.signature === signature) return
    box.dataset.signature = signature
    const status = get('quoteStatus')
    status.dataset.state = !metals && quotes.size ? 'live' : 'exchange'
    status.textContent = metals ? 'MCX exchange'
      : quotes.size ? 'Live exchange ticks'
      : feedState === 'connecting' ? 'Connecting to live feed'
      : feedState === 'retry' ? 'Live feed interrupted'
      : feedState === 'open' ? 'Waiting for fresh ticks' : 'Exchange links'
    const note = get('quoteNote44')
    note.textContent = metals ? 'Check contract prices and expiries on MCX.'
      : quotes.size ? 'Prices show the provider and exchange timestamp in IST.'
      : 'Open the exchange for the latest published value and timestamp.'
    const rows = []
    for (const [key,q] of quotes) {
      const row = document.createElement('article')
      row.className = 'instrument44'
      for (const [tag,value] of [['h4',cards.find(([,symbol])=>normalize(symbol)===key)?.[0] || q.symbol],['strong',priceFormat.format(q.price)],['small',q.unit+' · '+q.provider+' · '+quoteTime.format(q.timestamp)+' IST']]) {
        const field = document.createElement(tag)
        field.textContent = value
        row.append(field)
      }
      rows.push(row)
    }
    box.replaceChildren(...rows)
  }
  function refreshIndia(box){
    const displayed = (metals ? mcxProducts : indian).map(item=>[item,indiaQuotes.current(item.key)])
    const state = indiaQuotes.state()
    const signature = JSON.stringify([metals,state,displayed])
    if(box.dataset.signature===signature) return
    box.dataset.signature=signature
    const available=displayed.filter(([,q])=>q)
    const count=available.length
    const allLive=count>0 && available.every(([,q])=>q.kind==='live')
    const allClosed=count>0 && available.every(([,q])=>q.kind==='official-close')
    const status=get('quoteStatus')
    status.dataset.state=allLive?'live':'exchange'
    const label = allLive?'Live quotes':allClosed?'Official closing prices':'Live quotes and official closes'
    status.textContent=count
      ? label+(count<displayed.length?' · '+count+'/'+displayed.length+' available':'')
      : state==='unconfigured'?'Live feed not connected':state==='connecting'?'Connecting to data feed':'Verified quotes unavailable'
    get('quoteNote44').textContent = count
      ? 'Each price shows its source and market timestamp or closing date.'
      : 'Open the exchange for the latest published value.'
    box.replaceChildren(...displayed.map(([item,q])=>{
      const card=document.createElement('article')
      card.className='instrument44'
      for (const [tag,value] of [['h4',item.name],['strong',q?indiaQuotes.format(q.price):'—'],['small',q?indiaQuotes.description(q):'No verified price']]) {
        const field=document.createElement(tag)
        field.textContent=value
        card.append(field)
      }
      return card
    }))
  }
  document.addEventListener('tws-quote-update',refreshQuotes)

  if (configured) {
    try {
      const source = new EventSource(relay)
      source.onopen = () => { feedState = 'open'; refreshQuotes() }
      source.onmessage = event => {
        let q
        try { q = JSON.parse(event.data) } catch { return }
        if (!q || !Object.hasOwn(markets,q.session) || typeof q.symbol !== 'string' || !q.symbol.trim()) return
        const key = q.session + '|' + q.symbol
        if (q.mode === 'realtime' && q.trading === false && q.timestamp >= (latest.get(key)?.timestamp ?? 0)) {
          latest.delete(key)
          refreshQuotes()
          return
        }
        if (q.mode !== 'realtime' || q.trading !== true || typeof q.provider !== 'string' || !q.provider.trim() ||
          typeof q.unit !== 'string' || !q.unit.trim() || !Number.isFinite(q.price) || q.price <= 0 ||
          !Number.isInteger(q.timestamp)) return
        const now = Date.now()
        if (q.timestamp > now || now - q.timestamp >= 5000) return
        if (!latest.has(key) || latest.get(key).timestamp <= q.timestamp) latest.set(key,q)
        feedState = 'open'
        refreshQuotes()
      }
      source.onerror = () => { feedState = 'retry'; latest.clear(); refreshQuotes() }
      document.addEventListener('visibilitychange',refreshQuotes)
      setInterval(refreshQuotes,500)
    } catch {
      feedState = 'retry'
    }
  }

  function display(){
    const [,links]=markets[active]
    get('marketName').textContent=metals?'MCX metals':titles[active]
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
    const note=document.createElement('p')
    note.id='quoteNote44'
    const list=document.createElement('div')
    list.className='links44'
    for(const [title,url] of metals?[['MCX contract prices and expiries',mcx]]:links){
      const a=document.createElement('a')
      a.href=url;a.target='_blank';a.rel='noopener';a.textContent=title+' ↗'
      list.append(a)
    }
    message.id='quoteStatus'
    const ticks=document.createElement('div')
    ticks.id='sessionPrices'
    box.replaceChildren(message,note,ticks,list)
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
