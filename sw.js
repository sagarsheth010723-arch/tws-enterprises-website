const cacheName='tws-v21-'+self.registration.scope
const assets=['sessions21.js','sessions21.css','session-recap.json','charts16.js','charting.html','index.html','lab.html','style.css','studio.css','studio.js','app.js','config.js','candles.js','land.js','manrope.woff2','inter.woff2','tws-logo.webp','founder.png','page1.jpg','icon192.png','icon512.png','manifest.webmanifest']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets))))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||!url.href.startsWith(self.registration.scope)) return
  const file=url.pathname.split('/').pop()||'index.html'
  if(!assets.includes(file))return
  event.respondWith(fetch(event.request).catch(async()=>await caches.match(new URL(file,self.registration.scope).href)||Response.error()))
})
