(()=>{
  const byId=id=>document.getElementById(id)
  const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text})
  function stored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
  function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
  const reading=make('button','Larger text')
  const bar=document.querySelector('.social20')
  function textSize(large){
    document.documentElement.classList.toggle('large20',large)
    reading.setAttribute('aria-pressed',String(large))
    reading.textContent=large?'Standard text':'Larger text'
  }
  textSize(stored('tws-large-text',false))
  reading.onclick=()=>{const large=reading.getAttribute('aria-pressed')!=='true';textSize(large);save('tws-large-text',large)}
  bar?.append(reading)
  if(!byId('fullList'))return
  byId('printReport').onclick=()=>window.print()
  const saved=new Set(stored('tws-saved-events',[]))
  const host=byId('fullList'),query=byId('eventQuery'),only=byId('savedOnly')
  const eventId=e=>e.country+'-'+e.at+'-'+e.title
  function download(name,type,body){
    const url=URL.createObjectURL(new Blob([body],{type}))
    const link=document.createElement('a')
    link.href=url;link.download=name;link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const utc=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  const escapeICS=s=>s.replace(/\\/g,'\\\\').replace(/[,;]/g,c=>'\\'+c).replace(/\r?\n/g,'\\n')
  function decorate(){
    for(const row of host.querySelectorAll('[data-event]')){
      if(row.querySelector('.eventActions'))continue
      const e=JSON.parse(row.dataset.event),key=eventId(e)
      const group=make('div','');group.className='eventActions'
      const pin=make('button','')
      function mark(){pin.textContent=saved.has(key)?'Saved ✓':'Save event';pin.setAttribute('aria-pressed',String(saved.has(key)))}
      mark()
      pin.onclick=()=>{if(saved.has(key))saved.delete(key);else saved.add(key);save('tws-saved-events',[...saved]);mark();filter()}
      const calendar=make('button','Add to calendar')
      calendar.onclick=()=>download('tws-event.ics','text/calendar;charset=utf-8',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TWS//Calendar//EN','BEGIN:VEVENT','UID:'+encodeURIComponent(key)+'@twsenterprises.in','DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(new Date(e.at)),'DURATION:PT15M','SUMMARY:'+escapeICS(e.country+' · '+e.title),'END:VEVENT','END:VCALENDAR',''].join('\r\n'))
      const share=make('button','Copy event link')
      const url=new URL(location.href);url.search='';url.searchParams.set('event',key);url.hash='schedule'
      share.onclick=async()=>{try{await navigator.clipboard.writeText(url.href);share.textContent='Link copied'}catch{window.prompt('Copy event link',url.href)}}
      group.append(pin,calendar,share)
      const record=[...document.querySelectorAll('#results article')].find(a=>a.dataset.releaseTime===e.at && (e.title==='Real earnings'?a.dataset.title==='US real earnings':e.title==='US Consumer Price Index'?a.dataset.title.startsWith('US CPI'):e.title==='India Consumer Price Index'?a.dataset.title.startsWith('India CPI'):true))
      if(record){
        const a=make('a','Release figures ↓');a.href='#'+record.id;group.append(a)
      } else if(['FOMC press conference','FOMC meeting minutes'].includes(e.title)){
        group.append(make('small','Policy communication · qualitative guidance'))
      }
      row.append(group)
    }
    filter()
  }
  function filter(){
    const term=query.value.trim().toLowerCase()
    let count=0
    for(const row of host.querySelectorAll('[data-event]')){
      const e=JSON.parse(row.dataset.event)
      row.hidden=!(e.title+' '+e.country+' '+(e.country==='US'?'United States':'India')).toLowerCase().includes(term)||(only.checked&&!saved.has(eventId(e)))
      if(!row.hidden)count++
    }
    byId('eventCount').textContent=count===1?'1 matching release':count+' matching releases'
  }
  byId('includePast').onchange=()=>byId('impactFilter').onchange()
  const target=new URL(location.href).searchParams.get('event')
  if(target){
    const e=[...settings.featuredEvents,...settings.otherEvents].find(e=>eventId(e)===target)
    if(e){query.value=e.title;if(Date.parse(e.at)<=Date.now()){byId('includePast').checked=true;byId('includePast').onchange()}}
  }
  query.oninput=filter;only.onchange=filter
  byId('agendaCsv').onclick=()=>{
    const quote=s=>'"'+String(s).replace(/"/g,'""')+'"'
    const rows=[['Country','Release','Scheduled time (IST)','TWS impact']]
    for(const row of host.querySelectorAll('[data-event]:not([hidden])')){
      const e=JSON.parse(row.dataset.event)
      rows.push([e.country,e.title,e.at,row.querySelector('small').textContent])
    }
    download('tws-economic-schedule.csv','text/csv;charset=utf-8','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'))
  }
  new MutationObserver(decorate).observe(host,{childList:true})
  new MutationObserver(()=>{host.querySelectorAll('.eventActions').forEach(g=>g.remove());decorate()}).observe(byId('results'),{childList:true})
  decorate()
})()
