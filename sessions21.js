(()=>{
  const $=id=>document.getElementById(id)
  const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-IN',{maximumFractionDigits:2}):'—'
  const sign=n=>Number.isFinite(n)?(n>0?'+':'')+n.toFixed(2):'—'
  const pct=(a,b)=>Number.isFinite(a)&&b>0?100*(a/b-1):NaN
  const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  const stamp=t=>format.format(t)+' IST'
  const day=t=>new Date(t+19800000).toISOString().slice(0,10)
  const minute=t=>Math.floor((t+19800000)%86400000/60000)
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const link=(url,text)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener">'+escape(text)+' ↗</a>'
  const chart=(id,title)=>'<a href="charting.html?symbol='+encodeURIComponent(id)+'">'+escape(title)+' ↗</a>'
  const regions={
    NSE:['India',[['^NSEI','Nifty 50','NSE:NIFTY'],['^NSEBANK','Bank Nifty','NSE:BANKNIFTY'],['^BSESN','Sensex','BSE:SENSEX']]],
    NYSE:['New York',[['^GSPC','S&P 500','SP:SPX'],['^DJI','Dow Jones','TVC:DJI'],['^IXIC','Nasdaq','NASDAQ:IXIC']]],
    LSE:['London',[['^FTSE','FTSE 100','TVC:UKX'],['GBPUSD=X','GBP/USD','FX:GBPUSD']]],
    TSE:['Tokyo',[['^N225','Nikkei 225','TVC:NI225'],['JPY=X','USD/JPY','FX:USDJPY']]]}
  const globalRefs=[['GC=F','COMEX gold'],['DX-Y.NYB','Dollar index'],['NQ=F','Nasdaq futures']]
  const sectors=[['^CNXIT','IT'],['^NSEBANK','Bank'],['^CNXAUTO','Auto'],['^CNXPHARMA','Pharma'],['^CNXFMCG','FMCG'],['^CNXMETAL','Metals']]
  const metals=[
    ['Gold','gold','05-Feb-2027','MCX:GOLD1!','₹ / 10 g'],['Silver','silver','05-Mar-2027','MCX:SILVER1!','₹ / kg'],
    ['Gold Mini','goldm','05-Jan-2027','MCX:GOLDM1!','₹ / 10 g'],['Silver Mini','silverm','26-Feb-2027','MCX:SILVERM1!','₹ / kg']]
  const recapURL='https://www.angelone.in/news/market-updates/top-gainers-and-losers-on-december-10-2026-bel-and-m-m-gain-while-reliance-drops-over-3'
  const wtURL='https://www.taurusmutualfund.com/sites/default/files/2026-12/nifty-index-constituent-as-on-08_12_2026.pdf'
  const quotes=new Map(),attempted=new Map()
  let history={}
  try{history=JSON.parse(localStorage.getItem('tws-session-observations')||'{}')||{}}catch{}
  let recap,region='NSE',segment='Cash indices',rank='Gainers',research='Opening gap',busy=false,metalData=[]
  const endpoint='https://pricify.in/api/proxy.php?action=stocks-detail&symbol='
  async function load(sym){
    if(Date.now()-(attempted.get(sym)||0)<55000)return
    attempted.set(sym,Date.now())
    try{
      const res=await fetch(endpoint+encodeURIComponent(sym),{signal:AbortSignal.timeout(5500),credentials:'omit'})
      if(!res.ok)return
      const q=(await res.json()).data,t=q?.marketTime*1000
      if(q?.symbol!==sym||!Number.isFinite(q.price)||q.price<=0||!Number.isFinite(t)||t<1e12||t>Date.now()+60000)return
      quotes.set(sym,{...q,t})
      const h=history[sym]??=[]
      if(!h.length||Math.floor(h.at(-1)[0]/60000)<Math.floor(t/60000)){
        h.push([t,q.price,Number.isFinite(q.volume)?q.volume:null])
        history[sym]=h.filter(v=>v[0]>Date.now()-12*86400000).slice(-3600)
      }
    }catch{}
  }
  function persist(){
    const today=day(Date.now())
    for(const id of Object.keys(history)){
      let bucket=-1
      history[id]=history[id].filter(([t])=>{
        if(t<Date.now()-12*86400000)return false
        if(day(t)===today)return true
        const next=Math.floor(t/300000)
        if(next===bucket)return false
        bucket=next
        return true
      })
    }
    try{localStorage.setItem('tws-session-observations',JSON.stringify(history))}catch{}
  }
  function near(sym,t,tolerance=120000){
    return (history[sym]||[]).filter(v=>v[0]<=t && t-v[0]<=tolerance).at(-1)
  }
  function snapshot(sym){
    const q=quotes.get(sym),base=recap?.indices[sym],t=Date.parse(recap?.asOf)
    if(q && (!base||q.t>=t))return q
    if(!base)return null
    const [price,previousClose,open,dayHigh,dayLow]=base
    return {price,previousClose,open,dayHigh,dayLow,t,archive:true}
  }
  function note(q){
    if(q.archive)return 'Closing recap'
    const age=(Date.now()-q.t)/60000
    return age<3?'Provider quote':age<60?'Delayed quote':'Last reported'
  }
  const colour=n=>n>0?'up21':n<0?'down21':''
  function spark(sym,t){
    const h=(history[sym]||[]).filter(p=>day(p[0])===day(t))
    if(h.length<2)return ''
    const prices=h.map(p=>p[1]),lo=Math.min(...prices),hi=Math.max(...prices)
    const points=h.map((v,i)=>(i*160/(h.length-1)).toFixed(1)+','+(28-26*(v[1]-lo)/(hi-lo||1)).toFixed(1)).join(' ')
    return '<svg class="spark21" viewBox="0 0 160 30" role="img" aria-label="Prices observed on this device during this session"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+points+'"/></svg>'
  }
  function priceCard([sym,name,tv]){
    const q=snapshot(sym)
    if(!q)return '<article><h4>'+name+'</h4><p>Quote unavailable</p>'+chart(tv,'Chart')+'</article>'
    const change=q.price-q.previousClose,b=q.dayLow,h=q.dayHigh
    const range=Number.isFinite(b)&&h>b?'<div class="range21"><i style="left:'+Math.max(0,Math.min(100,(q.price-b)/(h-b)*100))+'%"></i></div><div class="ends21"><span>L '+fmt(b)+'</span><span>H '+fmt(h)+'</span></div>':''
    return '<article><h4>'+chart(tv,name)+'</h4><b class="level21">'+fmt(q.price)+'</b><strong class="'+colour(change)+'">'+(q.previousClose>0?sign(change)+' · '+sign(pct(q.price,q.previousClose))+'%':'Change unavailable')+'</strong>'+spark(sym,q.t)+range+'<small>'+note(q)+' · '+stamp(q.t)+'</small></article>'
  }
  function buttons(items,value,type){
    return items.map(item=>'<button type="button" data-'+type+'="'+escape(item)+'" aria-pressed="'+(item===value)+'">'+escape(item)+'</button>').join('')
  }
  function table(head,rows){
    return '<div class="scroll21"><table><thead><tr>'+head.map(v=>'<th scope="col">'+escape(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+escape(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
  }
  function currentStocks(){
    const basket=Object.keys(recap?.weights||{}).map(k=>[k,quotes.get(k+'.NS')]).filter(([,q])=>q && Number.isFinite(q.changePercent))
    if(!basket.length)return []
    const latest=Math.max(...basket.map(x=>x[1].t))
    if(latest<Date.parse(recap.asOf))return []
    return basket.filter(([,q])=>day(q.t)===day(latest)&&latest-q.t<=30*60000)
  }
  function equityPanel(){
    const basket=currentStocks(),ws=recap?.weights||{},use=basket.length>0
    const latest=use?Math.max(...basket.map(x=>x[1].t)):Date.parse(recap.asOf)
    const counts=use?[1,-1,0].map(s=>basket.filter(x=>Math.sign(x[1].changePercent)===s).length):recap.breadth
    const sum=counts.reduce((a,b)=>a+b,0)
    let rows,caption,heads
    if(rank==='Activity now'){
      rows=basket.filter(([,q])=>q.volume>0).sort((a,b)=>b[1].price*b[1].volume-a[1].price*a[1].volume).slice(0,5).map(([n,q])=>[n,fmt(q.volume),'₹'+fmt(q.price*q.volume/1e7)+' cr'])
      heads=['Stock','Shares traded','Estimated value'];caption=rows.length?'Volume × last price · '+stamp(latest):'Waiting for session volume'
    }else if(rank==='Traded value'){
      rows=recap.turnover.map(([n,v])=>[n,'₹'+fmt(v)+' cr'])
      caption='10 Dec closing recap · 856-stock coverage · '+link('https://www.finduniya.com/market-summary/2026-12-10','Finduniya');heads=['Stock','Traded value']
    }else{
      const up=rank==='Gainers',s=up?1:-1
      rows=(use?basket.filter(x=>s*x[1].changePercent>0).sort((a,b)=>s*(b[1].changePercent-a[1].changePercent)).slice(0,5).map(([n,q])=>[n,q.price,q.changePercent]):recap[up?'gainers':'losers']).map(([n,v,ch])=>[n,'₹'+fmt(v),sign(ch)+'%'])
      caption=(use?'Nifty basket · '+sum+'/50 quotes · latest ':'Closing recap · Nifty 50 · ')+stamp(latest);heads=['Stock','Price','Change']
    }
    const latestS=sectors.map(([id,name])=>[name,quotes.get(id)]).filter(([,q])=>q && Number.isFinite(q.changePercent) && day(q.t)===day(latest))
    const tiles=latestS.length?latestS.map(([n,q])=>[n,q.changePercent]):Object.entries(recap.sectors)
    const sectorDate=latestS.length?stamp(Math.max(...latestS.map(x=>x[1].t))):'10 Dec 2026 close'
    return '<div class="mdSplit"><section><h3>Stocks in focus</h3><div class="chip21">'+buttons(['Gainers','Losers','Activity now','Traded value'],rank,'rank')+'</div><small>'+caption+'</small>'+table(heads,rows)+'</section><section><h3>Market breadth</h3><p>'+counts[0]+' advancing · '+counts[1]+' declining · '+counts[2]+' unchanged</p><div class="breadth21">'+counts.map((n,i)=>'<i class="part'+i+'" style="width:'+n/sum*100+'%"></i>').join('')+'</div><small>'+sum+'/50 · '+stamp(latest)+'</small><h4>Sector performance</h4><div class="tiles21">'+tiles.map(([n,v])=>'<div class="'+colour(v)+'">'+escape(n)+'<b>'+sign(v)+'%</b></div>').join('')+'</div><small>'+sectorDate+'</small></section></div>'
  }
  const tools=['Opening gap','Bank vs Nifty','Index drivers','Last 30 minutes','Unusual volume','After India close','Event reaction']
  function insight(){
    const ni=snapshot('^NSEI'),bank=snapshot('^NSEBANK'),stocks=currentStocks()
    const indices=[['^NSEI','Nifty 50',ni],['^NSEBANK','Bank Nifty',bank]].filter(x=>x[2])
    let html=''
    if(research==='Opening gap'){
      html=table(['Index','Previous close','Open','Opening gap','Gap status'],indices.map(([,name,q])=>{
        const g=q.open-q.previousClose,ok=q.open>0&&q.previousClose>0
        return [name,fmt(q.previousClose),fmt(q.open),ok?sign(g):'—',!ok?'Awaiting open':g===0?'Flat open':!(q.dayHigh>0&&q.dayLow>0)?'Range unavailable':(g>0?q.dayLow<=q.previousClose:q.dayHigh>=q.previousClose)?'Filled':(g>0?q.dayLow<q.open:q.dayHigh>q.open)?'Partly filled':'Holding']
      }))
    }else if(research==='Bank vs Nifty'){
      html=table(['Index','Open','Latest','Since open','IST'],indices.map(([,name,q])=>[name,fmt(q.open),fmt(q.price),sign(pct(q.price,q.open))+'%',stamp(q.t)]))
      if(ni&&bank&&ni.open>0&&bank.open>0&&Math.abs(ni.t-bank.t)<5*60000)html+='<p>Bank Nifty minus Nifty 50 since open: '+sign(pct(bank.price,bank.open)-pct(ni.price,ni.open))+' percentage points.</p>'
    }else if(research==='Index drivers'){
      const valid=stocks.filter(x=>ni && Math.abs(ni.t-x[1].t)<=30*60000)
      const points=valid.map(([n,q])=>[n,ni.previousClose*recap.weights[n]*q.changePercent/10000]).sort((a,b)=>b[1]-a[1])
      html=points.length?table(['Largest contributions by magnitude','Estimated points'],points.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,6).map(([n,v])=>[n,sign(v)])):'<p>Awaiting time-matched index and constituent quotes.</p>'
      html+='<small>Approximation with '+link(wtURL,'8 Dec 2026 weights')+'. Coverage '+valid.length+'/50.</small>'
    }else if(research==='Last 30 minutes'){
      html=table(['Index','Latest','30-min move'],indices.map(([id,n,q])=>{
        const old=near(id,q.t-1800000)
        return [n,fmt(q.price),old&&day(old[0])===day(q.t)?sign(pct(q.price,old[1]))+'%':'Collecting 30 min of observations']
      }))
    }else if(research==='Unusual volume'){
      const multiples=[]
      for(const [n,q] of stocks){
        const days=new Map()
        for(const [t,,v] of history[n+'.NS']||[]){
          if(day(t)<day(q.t)&&Math.abs(minute(t)-minute(q.t))<=2 && v>0)days.set(day(t),v)
        }
        if(days.size>=3 && q.volume>0)multiples.push([n,q.volume/([...days.values()].reduce((a,b)=>a+b,0)/days.size),days.size])
      }
      html=multiples.length?table(['Stock','Volume / typical','Prior sessions'],multiples.sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,v,d])=>[n,v.toFixed(2)+'×',d])):'<p>Collecting a baseline. At least three earlier sessions with volume at the same IST minute (±2 min) are needed on this device.</p>'
    }else if(research==='After India close'){
      const now=Date.now(),m=minute(now)

      const base=[...(history['^NSEI']||[])].reverse().find(([t])=>minute(t)>=928&&minute(t)<=930&&t<=now && (m>=930||day(t)<day(now)))
      html=table(['Market','Last observed','Since NSE close'],globalRefs.map(([id,n])=>{
        const q=quotes.get(id),at=base?new Date(day(base[0])+'T15:30:00+05:30').getTime():null
        const old=at?near(id,at):null
        return [n,q?fmt(q.price)+' · '+stamp(q.t):'Awaiting quote',old&&q&&q.t>=at&&now-at<4*86400000?sign(pct(q.price,old[1]))+'%':'Awaiting matched closing baseline']
      }))
    }else{
      const events=[...settings.featuredEvents,...settings.otherEvents].filter(e=>Date.parse(e.at)<=Date.now()).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))
      const e=events[0]
      html=e?'<h4>'+escape(e.title)+' · '+stamp(Date.parse(e.at))+'</h4>'+table(['Market','5 min','15 min','60 min'],[['GC=F','COMEX gold'],['^NSEI','Nifty 50']].map(([id,n])=>{
        const t=Date.parse(e.at),pre=near(id,t-1)
        return [n,...[5,15,60].map(m=>{const end=near(id,t+m*60000);return Date.now()>=t+m*60000&&pre&&end&&end[0]>t?sign(pct(end[1],pre[1]))+'%':'No matched quotes'})]
      })):'<p>No past release in this calendar.</p>'
      html+='<p>Recorded example · After the 10 Dec Fed decision (00:30 IST), the next Nifty cash open was 25,891.15 versus the previous close of 25,963.35, a gap of −72.20 points. Other overnight news can also affect the open.</p>'
    }
    return '<section class="mdResearch"><h3>Session analysis</h3><div class="chip21">'+buttons(tools,research,'analysis')+'</div>'+html+'</section>'
  }
  function mcx(){

    const now=Date.now(),key=day(now),week=new Date(key+'T12:00:00Z').getUTCDay()
    const winter=key>='2026-11-02'&&key<='2027-03-12'
    const scheduled=week>0&&week<6&&key!=='2026-12-25'&&minute(now)>=540&&minute(now)<1435
    const label=winter?'Regular metals hours · 09:00–23:55 IST · '+(key==='2026-12-25'?'Holiday':scheduled?'Inside scheduled window':'Outside scheduled window'):'Check current exchange hours'
    return '<section><h3>MCX metals contracts</h3><p>'+label+'</p><div class="metal21">'+metals.map(([n,id,exp,tv,unit])=>{
      const url='https://www.indiainfoline.com/commodity/mcxfut/'+id+'/'+exp.toLowerCase()
      const q=metalData.find(m=>m.contract===id&&m.expiry===exp)
      const stored=recap.metals.find(m=>m[0]===id&&m[1]===exp)
      return '<article><small>'+escape(unit)+'</small><h4>'+escape(n)+'</h4><p>Expiry '+exp+'</p>'+(q?'<b>'+fmt(q.price)+'</b><small>'+stamp(Date.parse(q.asOf))+' · '+escape(q.source)+'</small>':stored?'<b class="level21">'+fmt(stored[2])+'</b><small>Archived trade · '+stored[3]+' · IIFL</small><br>':'')+link(url,'Contract quote & range')+'<br>'+chart(tv,'Continuous chart')+'</article>'
    }).join('')+'</div><small>Contract pages carry their own timestamps. Verify holidays and expiry changes with '+link('https://www.mcxindia.com/en/market-data/market-watch','MCX market watch')+'.</small></section>'
  }
  function render(){
    if(!recap)return
    const focus=document.activeElement
    const attr=['data-segment','data-rank','data-analysis'].find(a=>focus?.hasAttribute(a))
    const value=attr?focus.getAttribute(attr):null
    const [title,list]=regions[region]
    $('marketName').textContent=title+' market'
    $('segmentPicker').innerHTML=region==='NSE'?buttons(['Cash indices','MCX metals'],segment,'segment'):''
    const isMetal=region==='NSE'&&segment==='MCX metals'
    const shown=isMetal?[['GC=F','COMEX gold futures','COMEX:GC1!'],['SI=F','COMEX silver futures','COMEX:SI1!'],['INR=X','USD/INR','FX_IDC:USDINR']]:list
    $('providerQuotes').innerHTML=(isMetal?'<small>Global references for MCX</small>':'')+'<div class="levels21">'+shown.map(priceCard).join('')+'</div><small>Source: '+link('https://pricify.in/widgets.php','Live price by Pricify')+' · Provider timestamp in IST · refreshing while visible</small>'
    $('deskBody').innerHTML=region==='NSE'?(isMetal?mcx():equityPanel()+insight())+'<details class="mdSources"><summary>Snapshot sources and coverage</summary><p>Closing fallback: '+link(recapURL,'Nifty stocks and breadth')+' · '+link('https://finance.sofhour.com/research/daily/2026-12-10','Index close')+' · '+link('https://www.dealplexus.com/markets/nifty-bank-today','Bank Nifty OHLC')+' · '+link('https://finance.yahoo.com/quote/%5ENSEI/history/','Nifty OHLC')+'. The saved recap is dated 10 Dec 2026. Stock ranks cover the available quotes from the 8 Dec Nifty basket. Rolling comparisons use timestamped observations collected on this browser while the dashboard is open.</p></details>':'<p class="mdSources">Local exchange clock and scheduled hours appear on the map. Click an index to open its interactive chart.</p>'
    if(attr){const next=[...document.querySelectorAll('['+attr+']')].find(b=>b.getAttribute(attr)===value);next?.focus({preventScroll:true})}
  }
  async function group(ids,concurrency=5){
    const initialRegion=region, initialSegment=segment
    const pending=[...new Set(ids)]
    await Promise.all(Array.from({length:Math.min(concurrency,pending.length)},async()=>{
      while(pending.length&&initialRegion===region&&initialSegment===segment)await load(pending.shift())
    }))
  }
  async function refresh(){
    if(!recap||busy||document.hidden)return
    busy=true
    const startRegion=region,startSegment=segment
    try{
      await group([...regions[region][1].map(r=>r[0]),...globalRefs.map(r=>r[0]),...(segment==='MCX metals'?['SI=F','INR=X']:[])])
      render()
      if(region==='NSE'&&segment==='Cash indices'){
        await group([...sectors.map(r=>r[0]),...Object.keys(recap.weights).map(s=>s+'.NS')])
      }
      if(region==='NSE'&&segment==='MCX metals'&&settings.mcxSnapshotURL){
        try{
          const response=await fetch(settings.mcxSnapshotURL,{cache:'no-store',signal:AbortSignal.timeout(6000)})
          if(response.ok){
            const json=await response.json()
            if(Array.isArray(json))metalData=json.filter(q=>q&&typeof q.source==='string'&&q.price>0&&Number.isFinite(q.price)&&Date.parse(q.asOf)<=Date.now())
          }
        }catch{}
      }
      persist();render()
    }finally{busy=false;if(startRegion!==region||startSegment!==segment)refresh()}
  }
  $('marketDesk').addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.segment){segment=b.dataset.segment;render();refresh()}
    if(b.dataset.rank){rank=b.dataset.rank;render()}
    if(b.dataset.analysis){research=b.dataset.analysis;render()}
  })
  document.addEventListener('tws-exchange',e=>{if(regions[e.detail]){region=e.detail;render();refresh()}})
  const clock=()=>$('deskTime').textContent=stamp(Date.now())
  clock();setInterval(clock,15000)
  fetch('session-recap.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{recap=r;render();refresh()}).catch(()=>{$('deskBody').textContent='Session data unavailable. Refresh to reconnect.'})
  setInterval(refresh,90000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
