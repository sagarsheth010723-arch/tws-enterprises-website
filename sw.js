const scope = self.registration.scope
const cacheName = 'tws-v56-speed-' + scope
const core = [
  'index.html',
  'ask-one.html',
  'tws-brand-530.webp',
  'fo-brand-720.webp',
  'tws-base.css?v=68278a314c',
  'config.js',
  'app.js?v=733cc8e596',
  'studio.js?v=ea5401f220',
  'releases.js?v=20',
  'edition20.js',
  'sessions21.css?v=44',
  'content23.css',
  'tws-layout.css?v=d5e222ca82',
  'site43.js',
  'tws-navigation.css?v=3f81b5cc29',
  'site48.js?v=notice',
  'craft49.js',
  'hero-v51.js?v=final',
  'tws-assistant.css?v=07331aff3e',
  'ask-one-workspace.js?v=browser-history'
]

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName)
  // Reuse fresh browser responses from the page that registered this worker.
  await cache.addAll(core.map(path => new URL(path, scope).href))
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  const names = await caches.keys()
  await Promise.all(names
    .filter(name => name !== cacheName && /^tws-v\d+-/.test(name) && name.endsWith('-' + scope))
    .map(name => caches.delete(name)))
  if (self.registration.navigationPreload) {
    await self.registration.navigationPreload.enable().catch(() => {})
  }
  await self.clients.claim()
})()))

self.addEventListener('fetch', event => {
  const {request} = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(scope) ||
      request.headers.has('range') || request.headers.has('authorization') ||
      request.cache === 'no-store') return

  const route = url.pathname.slice(new URL(scope).pathname.length)
  const asset = /\.(?:js|css|png|webp|svg|jpe?g|woff2|webmanifest)$/.test(route)
  const page = !route || /^[\w-]+\.html$/.test(route)
  if (!asset && !page) return
  const key = new URL(url)
  if (!route) key.pathname += 'index.html'
  // Cache only the public HTML shell. Query parameters belong to the client.
  if (page) key.search = ''
  const versioned = url.searchParams.has('v') && /\.(?:css|js)$/.test(route)
  const saved = () => caches.match(key, {cacheName}).catch(() => undefined)

  event.respondWith((async () => {
    if (versioned && request.cache === 'default') {
      const hit = await saved()
      if (hit) return hit
    }
    let response
    try {
      const preload = request.mode === 'navigate' && event.preloadResponse && await event.preloadResponse.catch(() => undefined)
      response = preload || await fetch(request)
    } catch {
      return await saved() || Response.error()
    }
    if (response.ok && response.type === 'basic' && !response.redirected &&
        !/private|no-store/i.test(response.headers.get('Cache-Control') || '')) {
      // Deliver the body immediately. A slow disk must not block rendering.
      const copy = response.clone()
      event.waitUntil(caches.open(cacheName).then(cache => cache.put(key, copy)).catch(() => {}))
    }
    return response
  })())
})
