(()=>{
  const repository='sagarsheth010723-arch/tws-enterprises-website' // Custom domains: set to owner/repository for public GitHub results.
  const status=document.getElementById('reportStatus')
  const host=document.getElementById('results')
  const home=!document.getElementById('fullList')
  const owner=location.hostname.match(/^([^.]+)\.github\.io$/i)?.[1]
  const project=location.pathname.split('/')[1]
  const repo=repository || (owner && owner+'/'+(project && !project.endsWith('.html')?project:location.hostname))
  const url=repo?'https://raw.githubusercontent.com/'+repo+'/HEAD/results.json':'results.json'
  const fmt=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
  const percent=n=>Number.isFinite(n)?n+'%':'Pending'
  function analyze(key,event,values){
    if(event.context && !event.forecast.every(Number.isFinite))return event.context
    if(!event.forecast.every(Number.isFinite))return 'Forecast missing. No surprise or directional assessment available.'
    const signs=values.map((v,i)=>Math.sign(v-event.forecast[i]))
    let direction=signs[0]
    if(key==='us-q3'){
      if(!direction || direction!==-signs[1])return 'Mixed or in-line revision. Check US yields and DXY for confirmation.'
      direction=signs[1]
    }
    if(!direction)return 'In line with consensus. The headline reading gives no clear directional signal.'
    const title=key==='us-q3'?'Productivity and costs':key.startsWith('India-')?'India Consumer Price Index':key.startsWith('US-')?'US Consumer Price Index':key.startsWith('iip-')?'Index of Industrial Production':({pay:'Real earnings',trade:'Import and export prices',ppi:'US Producer Price Index','fed-dec':'Federal Reserve rate decision'})[key]
    const guide=impactGuides[title]
    if(!guide)return 'See the event guide for market context.'
    const move=direction>0?guide[4]:guide[5]
    return (direction>0?guide[1]:guide[2])+'. '+(move || (direction>0?
      'Rising real yields and DXY may pressure gold and silver. Higher USD/INR may cushion MCX losses. Nifty and Bank Nifty could face pressure.':
      'Falling real yields and DXY may support gold and silver. Lower USD/INR may limit MCX gains. Nifty and Bank Nifty could benefit if growth expectations hold.'))
  }
  let last=''
  async function read(path){
    const response=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(!response.ok)throw Error('Unavailable')
    return response.json()
  }
  async function check(){
    try{
      const events=await read('events.json')
      let data,offline=false
      try{data=await read(url)}catch{offline=true;data=await read('results.json')}
      const sorted=Object.entries(events).sort((a,b)=>Date.parse(a[1].at)-Date.parse(b[1].at))
      const past=sorted.filter(([,e])=>Date.parse(e.at)<=Date.now()).reverse()
      if(home)past.sort((a,b)=>Number(Boolean(data[b[0]]||b[1].verified||b[1].actual?.every(Number.isFinite)))-Number(Boolean(data[a[0]]||a[1].verified||a[1].actual?.every(Number.isFinite))))
      const shown=past.concat(sorted.slice(past.length,past.length+1))
      const signature=JSON.stringify([shown,data,offline])
      if(signature===last)return
      host.replaceChildren()
      status.textContent=(offline?'Online results unavailable. Saved records shown. ':'')+'Selected US and Indian releases · All times in IST'
      for(const [key,event] of (home?shown.slice(0,1):shown)){
        const due=Date.parse(event.at)<=Date.now()
        const saved=event.auto?(data[key]||event.verified):event
        const ready=due && event.labels.every((_,i)=>Number.isFinite(saved?.actual?.[i]))
        const row=add(host,'article','')
        row.dataset.releaseTime=event.at
        row.dataset.title=event.title
        row.id='result-'+key
        const top=add(row,'div','')
        top.className='releaseTop'
        const info=add(top,'div','')
        add(info,'h3',event.title)
        add(info,'time',fmt.format(new Date(event.at))+' IST').dateTime=event.at
        add(top,'span',!due?'Scheduled':ready?'Published':event.auto?'Awaiting BLS confirmation':'Awaiting confirmed result')
        const table=add(row,'table','')
        table.setAttribute('aria-label',event.title)
        const titles=['Indicator',key==='us-q3'?'Preliminary':'Previous','Forecast','Actual','Change (pp)']
        const heading=table.createTHead().insertRow()
        for(const title of titles)add(heading,'th',title).scope='col'
        const body=table.createTBody()
        event.labels.forEach((label,i)=>{
          const f=event.forecast[i]
          const a=ready?saved.actual[i]:null
          const previous=saved?.previous?.[i]??event.previous[i]
          const line=body.insertRow()
          add(line,'th',label).scope='row'
          const values=[Number.isFinite(previous)?percent(previous):'Unavailable',Number.isFinite(f)?percent(f):'Not entered',percent(a),Number.isFinite(a)&&Number.isFinite(previous)?((a-previous)>0?'+':'')+(a-previous).toFixed(2):'Unavailable']
          values.forEach((value,index)=>{
            const cell=add(line,'td',value)
            cell.dataset.label=titles[index+1]
            if(!Number.isFinite([previous,f,a,Number.isFinite(a)&&Number.isFinite(previous)?a-previous:null][index]))cell.className='missing'
          })
          if(ready && Number.isFinite(f)){
            add(line.cells[3],'small','vs forecast '+(a-f>0?'+':'')+(a-f).toFixed(2)+' pp')
          }
        })
        if(ready){add(row,'h4','Market impact');add(row,'p',analyze(key,event,saved.actual))}
        add(row,'a','Official source ↗',due||!event.auto?event.source:'https://www.bls.gov/schedule/').target='_blank'
      }
      last=signature
    }catch{last='';status.textContent='Release check unavailable. Retrying automatically.'}
  }
  check()
  setInterval(check,60000)
})()
