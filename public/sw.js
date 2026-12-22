// Service worker de Dernier Rang : notifications push + démarrage hors connexion (coque de l'appli).
// Les données (Supabase, TMDB) ne sont jamais mises en cache : seulement les fichiers de l'appli.
const CACHE = 'dr-v1'
self.addEventListener('install', (e) => {
  e.waitUntil((async () => { // on garde tout de suite la page et ses fichiers : l'appli démarre même sans réseau dès la 2e visite
    try {
      const c = await caches.open(CACHE)
      const res = await fetch('/', { cache: 'reload' })
      const html = await res.clone().text()
      await c.put('/', res)
      const files = [...new Set(html.match(/\/(assets|fonts)\/[^"')\s]+/g) || [])]
      await Promise.all(files.map((f) => c.add(f).catch(() => {})))
    } catch { /* hors connexion : tant pis */ }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
))
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || url.pathname === '/sw.js') return
  if (req.mode === 'navigate') { // page : le réseau d'abord, la copie de l'appli si on est hors connexion
    event.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/', copy)) }
      return res
    }).catch(() => caches.match('/').then((r) => r || Response.error())))
    return
  }
  if (url.pathname.startsWith('/assets/')) { // fichiers au nom unique : la copie d'abord
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)) }
      return res
    })))
    return
  }
  event.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => { // images, polices, icônes : copie tout de suite, mise à jour en coulisse
    const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res }).catch(() => hit)
    return hit || net
  })))
})
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { /* ignoré */ }
  event.waitUntil(self.registration.showNotification(d.title || 'Dernier Rang', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: d.url || '/' },
  }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontained: true }).then((list) => {
    for (const c of list) {
      if ('focus' in c) return c.focus().then((w) => (w && 'navigate' in w && new URL(url, self.location.origin).pathname !== new URL(w.url).pathname ? w.navigate(url) : w))
    }
    return self.clients.openWindow(url)
  }))
})
