// نماذج النيابة: تعمل دون اتصال لمن سبق دخوله. الصفحة تُطلب من الشبكة، فإن تأخرت أكثر من ربع ثانية فُتحت المحفوظة وحُفظت الجديدة للفتح التالي. النسخة يكتبها build.mjs.
const CACHE = 'nnh-@VERSION@';
const FILES = @FILES@;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (k, r) => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(x => x.put(k, c)); } return r; };
// الإشعار بأيقونة التطبيق، وفي شريط أندرويد ظلها الأبيض. الصورتان من المحفوظ على الجهاز، فتظهران دون شبكة ودون كلمة مرور الموقع
const pic = async f => { const r = await caches.match('./icons/' + f); if (!r) return 'icons/' + f; const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return 'data:image/png;base64,' + btoa(s); };
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch (x) { } e.waitUntil((async () => {
  const [icon, badge] = await Promise.all([pic('icon-192.png'), pic('badge-96.png')]).catch(() => []);
  await self.registration.showNotification(d.t || 'نماذج النيابة', { body: d.b || '', icon, badge, dir: 'rtl', lang: 'ar', tag: (d.k || 'n') + '-' + (d.m || ''), renotify: true, data: { u: d.u || './' } });
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ push: d.k || 'n' });
})()); });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = new URL(e.notification.data && e.notification.data.u || './', self.registration.scope); if (u.origin !== location.origin) return;
  e.waitUntil((async () => { for (const c of await self.clients.matchAll({ type: 'window' })) if (!/\/forms\//.test(c.url)) { try { await c.focus(); await c.navigate(u.href); return; } catch (x) { } } await self.clients.openWindow(u.href); })()); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), base = new URL('./', self.registration.scope).pathname;
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname.slice(base.length);
  if (/^(api|\.netlify)\//.test(p)) return;
  const st = /^statistics(\/|$)/.test(p); if (st && r.mode !== 'navigate') return;
  if (u.searchParams.has('net')) return;
  if (r.mode === 'navigate' || p === 'index.html' || p.endsWith('.webmanifest')) {
    const k = p.endsWith('.webmanifest') ? './manifest.webmanifest' : st ? './statistics/' : /^in(\/|$)/.test(p) ? './in/' : /^forms(\/|$)/.test(p) ? './forms/' : './';
    const net = fetch(r, { cache: 'no-cache' }).then(x => keep(k, x)); e.waitUntil(net.catch(() => { }));
    // دون شبكة تعود الإحصائية إلى الرئيسية كما كانت. وشاشة الدخول من الشبكة دائمًا ما دامت متاحة
    const off = () => st ? Response.redirect(base + '?off=1', 302) : caches.match(k).then(m => m || Response.error());
    e.respondWith(k === './in/' || k.endsWith('.webmanifest') ? net.catch(off) : caches.match(k).then(m => m ? Promise.race([net.catch(off), new Promise(ok => setTimeout(() => ok(m), 250))]) : net.catch(off)));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(x => keep(r, x))));
});
