// نماذج النيابة: تعمل دون اتصال لمن سبق دخوله. الصفحة تُجلب من الشبكة أولًا، فتصل النسخة الجديدة عند الفتح التالي. النسخة يكتبها build.mjs.
const CACHE = 'nnh-@VERSION@';
const FILES = @FILES@;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (k, r) => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(x => x.put(k, c)); } return r; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), base = new URL('./', self.registration.scope).pathname;
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname.slice(base.length);
  if (/^(api|\.netlify)\//.test(p)) return;
  // الإحصائية من الخادم دائمًا ولا تُحفظ هنا. ودون شبكة تعود إلى الرئيسية
  if (/^statistics(\/|$)/.test(p)) { if (r.mode === 'navigate') e.respondWith(fetch(r).catch(() => Response.redirect(base + '?off=1', 302))); return; }
  if (r.mode === 'navigate' || p === 'index.html' || p.endsWith('.webmanifest')) {
    const k = p.endsWith('.webmanifest') ? './manifest.webmanifest' : /^in(\/|$)/.test(p) ? './in/' : /^forms(\/|$)/.test(p) ? './forms/' : './';
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => keep(k, x)).catch(() => caches.match(k).then(m => m || Response.error())));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(x => keep(r, x))));
});
