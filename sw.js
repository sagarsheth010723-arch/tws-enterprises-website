const scope=self.registration.scope
const cacheName='tws-v36-'+scope
const assets=['funded.html','funded36.css?v=36','funded36.js?v=36','risk.html','education.html','advisory.html','portfolio.html','live.html','experience35.css?v=35','experience35.js?v=35','charts16.js?v=21','releases.js?v=20','index.html','about.html','why.html','vision.html','company34.css?v=34','company34.js?v=34','home33.css?v=33','home33.js?v=33','funded-poster.jpg','charting.html','calendar.html','lab.html','config.js','app.js?v=23','studio.js?v=21','sessions21.js?v=24','content23.css','style.css','studio.css?v=20','edition20.css','sessions21.css?v=24','edition20.js','candles.js','land.js','manrope.woff2','inter.woff2','tws-logo.webp','founder.png','page1.jpg','icon192.png','icon512.png','manifest.webmanifest']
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
