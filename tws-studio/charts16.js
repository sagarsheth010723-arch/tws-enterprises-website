(()=>{
  const el=id=>document.getElementById(id)
const room=document.querySelector('.chartRoom')
  const input=el('symbolSearch')
  const expand=el('expandChart')
  const instrumentsList=Array.from(el('taSelect').options)
  for(const item of instrumentsList){
    el('symbols').append(new Option(item.textContent,item.value))
  }
  const slot=el('workspaceChart').querySelector('.providerSlot')
  const initial=slot.querySelector('iframe')
  const base=initial.src.split('#')[0]
  const config=JSON.parse(decodeURIComponent(initial.src.split('#')[1]))
  const optionsById={GIFTNIFTY:'NSEIX:NIFTY1!',GC:'COMEX:GC1!',SI:'COMEX:SI1!'}
  function openChart(symbol){
    config.symbol=symbol
    config.theme=document.documentElement.dataset.theme==='dark'?'dark':'light'
    const frame=initial.cloneNode(false)
    frame.src=base+'#'+encodeURIComponent(JSON.stringify({...config,utm_source:location.hostname}))
    slot.replaceChildren(frame)
    el('tvDirect').href='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(symbol)
    const select=el('taSelect')
    if(instrumentsList.some(item=>item.value===symbol) && select.value!==symbol){
      select.value=symbol
      select.dispatchEvent(new Event('change'))
    }
  }
  function pick(symbol){
    openChart(symbol)
    room.scrollIntoView({block:'start'})
  }
  for(const item of instrumentsList){
    const btn=document.createElement('button')
    btn.textContent=item.textContent
    btn.onclick=()=>pick(item.value)
    el('chartPicks').append(btn)
    optionsById[item.value.split(':')[1].replace('1!','')]=item.value
  }
  for(const link of document.querySelectorAll('[data-chart-id]')){
    link.onclick=event=>{
      event.preventDefault()
      pick(optionsById[link.dataset.chartId])
    }
  }
  el('retryChart').onclick=()=>openChart(config.symbol)
  new MutationObserver(()=>openChart(config.symbol)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  input.oninput=()=>input.setCustomValidity('')
  el('symbolForm').onsubmit=event=>{
    event.preventDefault()
    const query=input.value.trim().toUpperCase()
    const match=instrumentsList.find(item=>item.textContent.toUpperCase()===query)
    const symbol=match?.value || optionsById[query] || query
    if(!/^(?:[A-Z0-9_]+:)?[A-Z0-9_&.!-]+$/.test(symbol)){
      input.setCustomValidity('Choose a suggestion or use the search inside the chart for company names.')
      input.reportValidity()
      return
    }
    openChart(symbol)
    input.value=''
  }
  function toggleSize(){
    const large=room.classList.toggle('expanded')
    expand.textContent=large?'Restore':'Expand'
    expand.setAttribute('aria-pressed',String(large))
    document.body.classList.toggle('chartExpanded',large)
  }
  expand.onclick=toggleSize
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && room.classList.contains('expanded'))toggleSize()
  })
  const startSymbol=new URLSearchParams(location.search).get('symbol')
  if(startSymbol && /^[A-Z0-9_]+:[A-Z0-9_&.!-]+$/.test(startSymbol))openChart(startSymbol)
  else if(document.documentElement.dataset.theme==='dark')openChart(config.symbol)
})()
