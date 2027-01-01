// نماذج نيابة حولي: works offline; the page itself is fetched fresh when online, so a new version shows on the next open.
const CACHE = 'nnh-v49';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (/\/(statistics|api)\//.test(new URL(r.url).pathname)) return;   // الإحصائية الشهرية تأتي من الخادم دائماً ولا تُحفظ هنا
  if (r.mode === 'navigate' || r.url.endsWith('/index.html') || r.url.endsWith('.webmanifest')) {
    // network first: newest version when online, cached copy when offline
    e.respondWith(fetch(r, {cache: 'no-cache'}).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r.mode === 'navigate' ? './index.html' : r, c)); }
      return res;
    }).catch(() => caches.match(r.mode === 'navigate' ? './index.html' : r).then(m => m || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); }
    return res;
  })));
});
