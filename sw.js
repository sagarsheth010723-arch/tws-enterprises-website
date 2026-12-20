const scope=self.registration.scope
const cacheName='tws-v51-press-perspective-'+scope
const assets=['demat-management.html','economic-views.html','market-tools.html','hero-v51.js?v=press-perspective','slider-portfolio-hd.webp','slider-education-hd.webp','slider-tools-hd.webp','menu-final.css','site51.css?v=visual','site51.css?v=aligned','site51.css?v=press','site51.css?v=press-perspective','publisher-logos.webp','site51.css?v=publisher-logos','site51.css?v=inner','service-scenes-1.webp','service-scenes-2.webp','media.html','craft49.css','craft49.js','site48.css?v=notice','site48.js?v=notice','site47.css','enquiry46.css','enquiry46.js','site45.css','site43.css','site43.js','tws-hero43.webp','site42.css','index.html','charting.html','calendar.html','lab.html','config.js','app.js?v=press','studio.js?v=21','content23.css','style.css?v=quotes','studio.css?v=20','edition20.css','sessions21.css?v=44','edition20.js','candles.js','land.js','manrope.woff2','inter.woff2','tws-logo.webp','founder.png','page1.jpg','icon192.png','icon512.png','manifest.webmanifest']
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(assets.map(path=>new Request(new URL(path,scope),{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key!==cacheName && /^tws-v\d+-/.test(key) && key.substring(key.indexOf('-',4)+1)===scope)await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url)
  if(event.request.method!=='GET'||!u.href.startsWith(scope))return
  const path=u.href.slice(scope.length)||'index.html'
  if(!assets.includes(path))return
  event.respondWith(fetch(event.request).catch(async()=>(await (await caches.open(cacheName)).match(new URL(path,scope)))||Response.error()))
})
