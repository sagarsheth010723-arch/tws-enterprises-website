(() => {
  const navbar = document.querySelector('.mainNav');
  const button = document.querySelector('.navToggle');
  const menus = [...navbar.querySelectorAll('details')];
  const narrow = matchMedia('(max-width: 1080px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function closeMenus(except) {
    menus.forEach(item => {
      if (item !== except) item.open = false;
    });
  }
  function setMenu(open) {
    navbar.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.innerHTML = icon(open ? 'close' : 'menu');
    if (!open) closeMenus();
  }
  for (const item of menus) {
    item.addEventListener('toggle', () => {
      if (item.open) closeMenus(item);
    });
  }
  button.onclick = () => setMenu(!navbar.classList.contains('open'));
  document.addEventListener('click', event => {
    if (event.composedPath().includes(button)) return;
    if (!navbar.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!navbar.contains(event.target) && !button.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const current = menus.find(item => item.open);
    if (current) {
      current.open = false;
      current.querySelector('summary').focus();
    } else if (navbar.classList.contains('open')) {
      setMenu(false);
      button.focus();
    }
  });
  narrow.addEventListener('change', () => setMenu(false));
  window.addEventListener('pageshow', () => setMenu(false));

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!motion.matches) entry.target.animate(
        [{opacity:.3, transform:'translateY(20px)'},{opacity:1,transform:'none'}],
        {duration:620,easing:'cubic-bezier(.2,.7,.22,1)'});
    }
  });
  document.querySelectorAll('.band,.story,.twsDifference,.enquire46,.related42,.homeAbout,.curriculumGroup,.topicGroup,.learning,.serviceCard,.featureRow>section').forEach(node=>observer.observe(node));
  const sculpture = document.querySelector('.sculpt');
  if (sculpture) {
    const artwork = sculpture.querySelector('img');
    sculpture.onpointermove = event => {
      if (motion.matches || event.pointerType !== 'mouse') return;
      const rect = sculpture.getBoundingClientRect();
      const dx = (event.clientX - rect.left) / rect.width - .5;
      const dy = (event.clientY - rect.top) / rect.height - .5;
      artwork.style.transform='rotateY('+dx*23+'deg) rotateX('+dy*-16+'deg)';
    };
    sculpture.onpointerleave = () => artwork.style.transform='';
  }

  const rail = document.querySelector('.ticker');
  if (rail) {
    const copy = rail.querySelector('.track').cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    copy.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
    rail.append(copy);
    document.getElementById('pause').onclick = event => {
      const paused = rail.classList.toggle('paused');
      event.currentTarget.setAttribute('aria-label',paused ? 'Play publisher logos' : 'Pause publisher logos');
      event.currentTarget.innerHTML = icon(paused ? 'play' : 'pause');
    };
    document.getElementById('publisher').onchange = event => {
      document.getElementById('story-link').href = event.target.value;
    };
  }

  const hero = document.querySelector('.cinema');
  if (!hero) return;
  const video = hero.querySelector('video');
  video.addEventListener('error', () => {
    const poster = new Image();
    poster.alt = '';
    poster.src = video.poster;
    video.replaceWith(poster);
  }, {once:true});
  const scenes = [...hero.querySelectorAll('.scene')];
  const tabs = [...hero.querySelectorAll('.steps button')];
  const playback = document.getElementById('playback');
  let active = 0, timer, visible = true;
  let auto = !motion.matches && !navigator.connection?.saveData;
  function resume() {
    clearTimeout(timer);
    const run = auto && visible && !document.hidden && !document.querySelector('dialog[open]');
    playback.innerHTML = icon(auto ? 'pause' : 'play');
    playback.setAttribute('aria-label',auto ? 'Pause slideshow' : 'Play slideshow');
    hero.classList.toggle('stopped', !run);
    if (run && active===0 && video.isConnected) {
      if (!video.hasAttribute('src')) video.src='tws-studio/floor31.mp4';
      video.muted=true;
      video.play().catch(()=>{});
    } else video.pause();
    if (run) timer=setTimeout(()=>move(1),9000);
  }
  function move(step) {
    active=(active+step+scenes.length)%scenes.length;
    scenes.forEach((node,index)=>{
      node.inert=index!==active;
      node.classList.toggle('active',index===active);
      tabs[index].setAttribute('aria-pressed',String(index===active));
    });
    resume();
  }
  tabs.forEach((tab,index)=>tab.onclick=()=>move(index-active));
  hero.querySelector('.arrows button:first-child').onclick=()=>move(-1);
  hero.querySelector('.arrows button:last-child').onclick=()=>move(1);
  playback.onclick=()=>{auto=!auto;resume()};
  let touchX;
  hero.addEventListener('touchstart',event=>touchX=event.touches[0].clientX,{passive:true});
  hero.addEventListener('touchend',event=>{
    const distance=event.changedTouches[0].clientX-touchX;
    if (Math.abs(distance)>70) move(distance<0 ? 1 : -1);
  },{passive:true});
  hero.addEventListener('focusin',event=>{
    if (event.target.closest('.scene')) {auto=false;resume()}
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(hero);
  new MutationObserver(resume).observe(document.querySelector('#notice48'),{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',resume);
  motion.onchange=()=>{auto=!motion.matches;resume()};
  move(0);
})();
