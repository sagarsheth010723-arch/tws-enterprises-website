const scope = self.registration.scope
const cacheName = 'tws-v55-trader-dashboard-' + scope
const core = [
  'index.html', 'ask-one.html', 'ask-one-page.css', 'config.js', 'app.js?v=one-chat', 'studio.js?v=final', 'hero-v51.js?v=final',
  'style.css?v=quotes', 'studio.css?v=20', 'edition20.css', 'content23.css',
  'site42.css', 'site43.css', 'site45.css', 'site47.css', 'site48.css?v=notice',
  'sessions21.css?v=44', 'craft49.css', 'site51.css?v=one-chat', 'menu-final.css', 'fundedone-logo.svg',
  'land.js', 'site48.js?v=notice', 'tws-logo.webp'
]

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName)
  await cache.addAll(core.map(path => new Request(new URL(path, scope), {cache: 'reload'})))
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  const names = await caches.keys()
  await Promise.all(names
    .filter(name => name !== cacheName && /^tws-v\d+-/.test(name) && name.endsWith('-' + scope))
    .map(name => caches.delete(name)))
  await self.clients.claim()
})()))

function cacheablePath(path) {
  return /\.(?:html|js|css|png|webp|svg|jpe?g|woff2|json|webmanifest)$/.test(path)
}

self.addEventListener('fetch', event => {
  const {request} = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(scope) ||
      request.headers.has('range')) return

  const siteRoot = new URL(scope)
  const route = url.pathname.slice(siteRoot.pathname.length)
  if (route && !cacheablePath(route)) return
  const key = new URL(url.href)
  if (!route) key.pathname += 'index.html'
  const versioned = url.searchParams.has('v') && /\.(?:css|js)$/.test(route)

  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (versioned) {
      const saved = await cache.match(key)
      if (saved) return saved
    }
    let response
    try {
      response = await fetch(request)
    } catch {
      return await cache.match(key) || Response.error()
    }
    if (response.ok && response.type === 'basic') {
      await cache.put(key, response.clone()).catch(() => {})
    }
    return response
  })())
})
