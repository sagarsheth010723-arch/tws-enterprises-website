(() => {
  const admin = !!document.getElementById('rail');
  const toggle = document.getElementById(admin ? 'rail' : 'collapse');
  const key = admin ? 'fo-admin-rail' : 'fo-trader-rail';
  const paths = {
    private:'M3 12V4h8l10 10-8 8zM8 8h.1',
    overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    orders:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h4',
    accounts:'M3 4h18v13H3zM8 21h8M12 17v4M6 13l4-4 3 2 5-5',
    clients:'M12 3a4 4 0 1 0 .01 0M4 21a8 7 0 0 1 16 0',
    withdrawal:'M4 20L19 5M8 5h11v11',
    refund:'M3 10h12a5 5 0 0 1 0 10H9M9 4l-6 6 6 6',
    settlements:'M3 5h18v16H3zM3 10h18M7 3v4M17 3v4M8 15l3 3 5-5',
    support:'M3 13v-2a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-4M3 12h4v6H3zM17 12h4v6h-4z',
    portal:'M14 4h6v6M20 4L10 14M10 5H4v15h15v-6',
    logout:'M10 4H4v16h6M9 12h12M16 7l5 5-5 5'
  };
  for(const item of document.querySelectorAll('aside nav a, aside nav button, .side-bottom a, .side-bottom button')){
    const label = item.textContent.trim();
    item.title = label;
    item.setAttribute('aria-label',label);
    if(admin){
      const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
      icon.setAttribute('viewBox','0 0 24 24');
      icon.setAttribute('aria-hidden','true');
      const path = document.createElementNS(icon.namespaceURI,'path');
      path.setAttribute('d',paths[item.dataset.page || item.id || 'portal']);
      icon.append(path);
      item.prepend(icon);
    }
  }
  function collapse(value){
    document.body.classList.toggle('compact',value);
    toggle.setAttribute('aria-expanded',String(!value));
    toggle.title = value ? 'Expand sidebar' : 'Minimise sidebar';
    toggle.setAttribute('aria-label',toggle.title);
    if(admin) toggle.textContent = value ? '»' : '«';
  }
  let saved = false;
  try { saved = localStorage.getItem(key)==='1'; } catch {}
  collapse(saved);
  toggle.onclick = () => {
    const value = !document.body.classList.contains('compact');
    collapse(value);
    try { localStorage.setItem(key,value?'1':'0'); } catch {}
  };
  if(admin){
    document.addEventListener('click',event=>{
      const sidebar = document.getElementById('sidebar');
      if(!event.target.closest('#sidebar,#menu') && sidebar.classList.contains('open')){
        document.getElementById('menu').click();
      }
    });
  }
})();
