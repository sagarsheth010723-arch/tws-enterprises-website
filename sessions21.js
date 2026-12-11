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
    box.replaceChildren(message,list)
    get('deskBody').hidden=true
  }
  document.addEventListener('tws-exchange',event=>{
    if(markets[event.detail]){active=event.detail;metals=false;display()}
  })
  const format=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
  function clock(){get('deskTime').textContent='Clock · '+format.format(Date.now())+' IST'}
  clock();setInterval(clock,15000);display()
})()
