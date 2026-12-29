const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const root=document.documentElement
function showTheme(){
  el('theme').textContent=root.dataset.theme==='dark'?'☀':'☾'
}
showTheme()
el('theme').onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
  try{localStorage.setItem('tws-mode',root.dataset.theme)}catch{}
  showTheme()
}
let installPrompt
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
el('install').onclick=async()=>{
  if(!installPrompt) return el('installHelp').showModal()
  await installPrompt.prompt()
  installPrompt=null
}
if('serviceWorker' in navigator && location.protocol.startsWith("http") && window.top===window.self){
  const register=()=>navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline cache unavailable',error))
  if(document.readyState==='complete') register()
  else window.addEventListener('load',register,{once:true})
}
let progressFrame=null
function progress(){
  if(progressFrame!==null)return
  progressFrame=requestAnimationFrame(()=>{
    progressFrame=null
    const extent=root.scrollHeight-innerHeight
    root.style.setProperty('--progress',(extent>0?Math.min(100,Math.max(0,scrollY/extent*100)):0)+'%')
  })
}
window.addEventListener('scroll',progress,{passive:true})
window.addEventListener('resize',progress)
window.addEventListener('pageshow',progress)
progress()
const dayIST=()=>Math.floor((Date.now()+19800000)/86400000)
const pad=n=>String(n).padStart(2,'0')
const indianTime=ms=>new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})
if(el('earth')){
  const markets=[
    ['New York','NYSE','America/New_York',-74,40.7,[[570,960]]],
    ['London','LSE','Europe/London',-.12,51.5,[[480,990]]],
    ['Mumbai','NSE','Asia/Kolkata',72.88,19.07,[[555,930]]],
    ['Tokyo','TSE','Asia/Tokyo',139.7,35.7,[[540,690],[750,930]]]
  ]
  const atlas=document.querySelector('.atlas')
  const project=([x,y])=>[(x+180)/360,(84-y)/144]
  const ctx=el('earth').getContext('2d')
  el('earth').width=1440
  el('earth').height=576
  ctx.fillStyle='#347462'
  function drawLand(){
    for(const ring of worldLand){
      ctx.beginPath()
      ring.forEach(coord=>{
        const [x,y]=project(coord)
        ctx.lineTo(x*1440,y*576)
      })
      ctx.fill()
    }
  }
  function loadLand(){
    if(typeof worldLand !== 'undefined') return drawLand()
    const data = document.createElement('script')
    data.src = 'tws-studio/land.js'
    data.fetchPriority = 'low'
    data.onload = drawLand
    data.onerror = () => window.addEventListener('online',loadLand,{once:true})
    document.head.append(data)
  }
  if('IntersectionObserver' in window){
    const coast = new IntersectionObserver(entries => {
      if(!entries.some(entry => entry.isIntersecting)) return
      coast.disconnect()
      loadLand()
    },{rootMargin:'480px'})
    coast.observe(atlas)
  }else loadLand()
  let active=2
  const nodes=markets.map(([name,code,zone,x,y],i)=>{
    const pin=add(atlas,'button','')
    pin.setAttribute('aria-label',name)
    const [left,top]=project([x,y])
    pin.style.left=left*100+'%'
    pin.style.top=top*100+'%'
    const btn=add(el('cities'),'button',name)
    const label=add(btn,'small','')
    pin.onmouseenter=pin.onfocus=btn.onclick=pin.onclick=()=>{active=i;tickMap();document.dispatchEvent(new CustomEvent('tws-exchange',{detail:code}))}
    return {pin,btn,label}
  })
  function tickMap(){
    const now=new Date()
    const hour=(now.getUTCHours()+5+Math.floor((now.getUTCMinutes()+30)/60))%24
    el('welcome').textContent=[0,6].includes((dayIST()+4)%7)?'Weekend market review':hour<5?'Global markets':hour<12?'Good morning':hour<17?'Midday markets':'Good evening'
    markets.forEach(([name,code,zone,x,y,hours],i)=>{
      const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now)
      const t=Object.fromEntries(parts.map(v=>[v.type,v.value]))
      const today=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(t.weekday)
      const minute=Number(t.hour)*60+Number(t.minute)
      const dayStart=+now-minute*60000-now.getSeconds()*1000-now.getMilliseconds()
      const calendar=settings.sessions[code]
      let next,open=false,periods=[],dateKey='',nextDate=''
      for(let d=0;d<15&&!next;d++){
        const probe=new Date(dayStart+86400000*d+43200000)
        const key=new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(probe)
        const local=probe.toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'}).split(':')
        const base=dayStart+86400000*d+(720-Number(local[0])*60-Number(local[1]))*60000
        const closed=[0,6].includes((today+d)%7)||calendar.closed.includes(key)
        const ranges=calendar.special[key]??(closed?[]:hours)
        if(!d) {dateKey=key;periods=ranges}
        for(const [a,b] of ranges){
          if(+now<base+b*60000){
            open=+now>=base+a*60000
            next=base+(open?b:a)*60000
            nextDate=key
            break
          }
        }
      }
      const secs=Math.ceil((next-now)/1000)
      const state=open?'Open':code==='NSE' && periods.length && minute>=540 && minute<555?'Pre-open':calendar.closed.includes(dateKey)?'Holiday':'Closed'
      const {pin,btn,label}=nodes[i]
      pin.className='pin '+state
      btn.setAttribute('aria-pressed',String(active===i))
      pin.setAttribute('aria-pressed',String(active===i))
      label.textContent=state+' · '+t.hour+':'+t.minute
      label.className=state
      if(i===active){
        const trading=periods.map(([a,b])=>indianTime(dayStart+a*60000)+' to '+indianTime(dayStart+b*60000)).join(' / ')
        const todayText=trading?trading+' IST':state==='Holiday'?'Exchange holiday':'Closed today'
        const countdown=next?(open?'Closes':'Opens')+' in '+[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(pad).join(':'):'Check exchange'
        el('session').textContent=code+' · '+t.hour+':'+t.minute+' local · '+todayText+' · '+countdown
        el('coverage').textContent=nextDate>calendar.through?'Regular hours estimate · Holiday schedule pending':'Scheduled hours · Holiday calendar through '+calendar.through
      }
    })
  }
  tickMap()
  const desk=el('marketDesk')
  let clockTimer
  function setClock(active){
    clearInterval(clockTimer)
    if(active && !document.hidden){
      tickMap()
      clockTimer=setInterval(tickMap,1000)
    }
  }
  let clockVisible=true
  if(desk && 'IntersectionObserver' in window){
    const observer=new IntersectionObserver(([entry])=>{
      clockVisible=entry.isIntersecting
      setClock(clockVisible)
    })
    observer.observe(desk)
  }else setClock(true)
  document.addEventListener('visibilitychange',()=>setClock(clockVisible))
}
if(el('quiz')){
  const ctx=el('quiz').getContext('2d')
  const runs=read('tws-results',{})
  let day=dayIST()
  function sample(){
    let i=25+((day*137)%(historyBars.length-25))
    while(historyBars[i][1]===historyBars[i][4]) i=i===historyBars.length-1?25:i+1
    return i
  }
  function quiz(){
    const hit=runs[day]
    el('level').disabled=!!hit
    if(hit) el('level').value=hit.level
    const count=[7,13,23][el('level').selectedIndex]
    const index=sample()
    const bars=historyBars.slice(index-count,index+(hit?1:0))
    const low=Math.min(...bars.map(r=>r[3])),high=Math.max(...bars.map(r=>r[2]))
    const y=v=>28+(high-v)/(high-low)*262
    ctx.canvas.width=850
    ctx.canvas.height=360
    ctx.fillStyle='#092e26'
    ctx.fillRect(0,0,850,360)
    ctx.font='18px Arial'
    for(let n=0;n<=4;n++){
      const price=low+(high-low)*n/4
      ctx.fillStyle='#295045'
      ctx.fillRect(0,y(price),760,1)
      ctx.fillStyle='#beddd1'
      ctx.fillText(price.toFixed(2),770,y(price)+6)
    }
    const dx=742/(count+1)
    bars.forEach(([date,o,h,l,c],j)=>{
      const x=dx*(j+.6)
      ctx.fillStyle=c>=o?'#64e4a9':'#ff9487'
      ctx.fillRect(x-1.5,y(h),3,Math.max(2,y(l)-y(h)))
      ctx.fillRect(x-dx*.29,y(Math.max(o,c)),dx*.58,Math.max(2,Math.abs(y(c)-y(o))))
    })
    ctx.fillStyle='white'
    if(!hit)ctx.fillText('?',dx*(count+.6)-5,165)
    ctx.fillText(bars[0][0]+'   /   '+bars.at(-1)[0],20,335)
    el('answers').hidden=!!hit
    const [date,open,highPrice,lowPrice,close]=historyBars[index]
    el('result').textContent=hit?(hit.win?'Correct. ':'Missed this one. ')+date+' closed '+(close>open?'bullish':'bearish')+'. Open $'+open.toFixed(2)+', close $'+close.toFixed(2)+'. The full range was $'+lowPrice.toFixed(2)+' to $'+highPrice.toFixed(2)+'.':'Choose a level to change the number of visible candles.'
    let streak=0
    for(let d=hit?day:day-1;runs[d]?.win;d--) streak++
    const scores=Object.values(runs)
    el('stats').textContent=scores.filter(r=>r.win).length+' correct / '+scores.length+' played · '+streak+' day winning streak'
  }
  function answer(up){
    if(day!==dayIST()){day=dayIST();quiz();return}
    if(runs[day])return
    const row=historyBars[sample()]
    runs[day]={win:up===(row[4]>row[1]),level:el('level').value}
    save('tws-results',runs)
    quiz()
  }
  el('level').onchange=quiz
  el('bull').onclick=()=>answer(true)
  el('bear').onclick=()=>answer(false)
  setInterval(()=>{if(day!==dayIST()){day=dayIST();quiz()}},1000)
  quiz()
  const moments=[
    ['2008','Lehman Brothers bankruptcy','15 Sep 2008','S&P 500',1251.70,1192.70,'Credit risk dominated the session.','https://github.com/plotly/datasets/blob/master/stockdata.csv'],
    ['2020','Pandemic sell-off','16 Mar 2020','S&P 500',2711.02,2386.13,'A sharp sell-off followed emergency policy action.'],
    ['2022','Russia invades Ukraine','24 Feb 2022','S&P 500',4225.50,4288.70,'US stocks recovered from early losses and closed higher.'],
    ['Jun 2024','India election results','4 Jun 2024','Nifty 50',23263.90,21884.50,'The result-day decline reversed the previous session’s rally.','https://www.reuters.com/markets/currencies/india-stocks-perched-record-highs-vote-counting-set-begin-2024-06-04/'],
    ['Sep 2024','Fed cuts rates by 50 basis points','18 Sep 2024','S&P 500',5634.58,5618.26,'The index finished slightly lower on the announcement day.']
  ]
  function moment(i){
    const [year,title,date,index,prev,end,detail,source]=moments[i]
    const change=(end/prev-1)*100
    const box=el('moment')
    box.replaceChildren()
    add(box,'h3',title+' · '+date)
    add(box,'strong',index+'   '+(change>0?'+':'')+change.toFixed(2)+'%')
    add(box,'p','Prior close '+prev.toFixed(2)+' → Event close '+end.toFixed(2)+'. '+detail)
    add(box,'a','Historical source ↗',source||'https://fred.stlouisfed.org/data/SP500')
    Array.from(el('years').children).forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
  }
  moments.forEach(([year],i)=>add(el('years'),'button',year).onclick=()=>moment(i))
  moment(0)
  const cases=[
    [-100,100,25,-50,' basis points','Lower rates can help gold if real yields fall. Equities may still weaken if growth is the concern.','Higher rates can raise borrowing costs. Gold may face pressure if real yields rise.',4],
    [50,150,5,100,' USD per barrel','Cheaper crude can reduce India’s import costs. A demand slowdown can offset that benefit.','Costlier crude can raise import costs and squeeze fuel-intensive businesses. Check the rupee and fuel taxes.',2],
    [-5,5,.5,2,'%','A stronger rupee can reduce local metal prices if dollar prices hold steady.','A weaker rupee can lift rupee-denominated metals if dollar prices hold steady.',3],
    [-1,1,.1,.3,' percentage points vs forecast','Softer inflation can pull yields down. Check the core reading and revisions.','A hotter reading may push yields up and weigh on gold. Currency moves can offset the effect.',4]
  ]
  function simulate(){
    const i=el('scenario').selectedIndex
    const [min,max,step,start,unit,down,up,event]=cases[i]
    const v=Number(el('shock').value)
    el('unit').textContent=(i===1?'Oil price · ':'Change · ')+v+unit
    const box=el('outlook')
    box.replaceChildren()
    add(box,'h3','Possible impact')
    add(box,'p',i===1?(v<80?down:up):v===0?'No change in this input. Other drivers can still move prices.':v<0?down:up)
    if(i===2 || i===1) add(box,'p',i===2?'₹100 of dollar exposure becomes ₹'+(100+v).toFixed(2)+' before costs, holding the dollar price constant.':'At an illustrative ₹85 per dollar, one barrel costs ₹'+(85*v).toLocaleString('en-IN')+' before taxes and freight.')
    const related=add(box,'a','Explore related history · '+moments[event][0]+' ↓','#timeline')
    related.onclick=()=>moment(event)
    add(box,'p','Hypothetical scenario. The historical comparison illustrates a different set of conditions.')
  }
  el('scenario').onchange=()=>{
    const [min,max,step,value]=cases[el('scenario').selectedIndex]
    Object.assign(el('shock'),{min,max,step,value})
    simulate()
  }
  el('shock').oninput=simulate
  el('scenario').onchange()
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelectorAll('.countdown b').forEach(n=>{
    let last=n.textContent
    new MutationObserver(()=>{
      if(n.textContent!==last){
        last=n.textContent
        n.animate([{transform:'rotateX(-55deg)',opacity:.5},{transform:'rotateX(0)',opacity:1}],{duration:280})
      }
    }).observe(n,{childList:true})
  })
}
