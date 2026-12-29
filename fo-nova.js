(() => {
  const tools = document.querySelector('.studio-tools');
  if (!tools) return;
  const body = document.body;
  const partner = body.classList.contains('partners');
  const key = partner ? 'fo:affiliate-rail' : 'fo:trader-rail';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m7-11-3 3 3 3"/></svg>';
  const label = document.createElement('span');
  label.className = 'studio-label';
  label.textContent = partner ? 'Partner' : 'Trader workspace';
  tools.append(toggle,label);
  function setRail(compact){
    body.classList.toggle('compact-rail',compact);
    toggle.title = compact ? 'Expand sidebar' : 'Collapse sidebar';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded',String(!compact));
  }
  let saved = false;
  try { saved = localStorage.getItem(key)==='compact'; } catch {}
  setRail(saved);
  toggle.onclick = () => {
    setRail(!body.classList.contains('compact-rail'));
    try { localStorage.setItem(key,body.classList.contains('compact-rail')?'compact':'expanded'); } catch {}
  };
  if(partner){
    const theme = document.createElement('button');
    theme.type='button';
    theme.className='partner-theme';
    function applyTheme(light){
      body.classList.toggle('light-partner',light);
      theme.title=light?'Use dark theme':'Use light theme';
      theme.setAttribute('aria-label',theme.title);
      theme.textContent=light?'☾':'☼';
    }
    applyTheme(false);
    try { applyTheme(localStorage.getItem('fo:partner-theme')==='light'); } catch {}
    theme.onclick=()=>{
      const light=!body.classList.contains('light-partner');
      applyTheme(light);
      try { localStorage.setItem('fo:partner-theme',light?'light':'dark'); } catch {}
    };
    document.querySelector('header nav').prepend(theme);
    return;
  }
  for(const item of document.querySelectorAll('#navigation a,#logout')){
    const text = item.textContent.trim();
    item.title = text;
    item.setAttribute('aria-label',text);
  }
})();
