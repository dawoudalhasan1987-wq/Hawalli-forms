// واجهة الخادم: الدخول وإحصائية الوكلاء. المفتاح STATS_SETUP_KEY يُضبط في Netlify ولا يُكتب هنا.
import { Refuse, COOKIE, DEVICE } from '../lib/core.mjs';
import { theCore, tokenOf, devOf } from '../lib/live.mjs';

const H = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
export async function handle(req, ctx, core) {
  const out = (status, body, extra) => new Response(JSON.stringify(body), { status, headers: { ...H, ...extra } });
  // طلبات الصفحة نفسها فقط: POST بنوع JSON ومن الموقع ذاته
  const origin = req.headers.get('origin');
  if (req.method !== 'POST' || !(req.headers.get('content-type') || '').startsWith('application/json') || !origin || new URL(origin).host !== new URL(req.url).host) return out(400, { err: 'bad', msg: 'طلب غير مقبول.' });
  const token = tokenOf(req);
  try {
    const text = await req.text(); if (text.length > 200000) return out(413, { err: 'bad', msg: 'الطلب كبير.' });
    let body; try { body = JSON.parse(text); } catch { return out(400, { err: 'bad', msg: 'طلب غير مقبول.' }); }
    const { _cookie, _dev, ...r } = await core(body, { token, dev: devOf(req), ip: ctx.ip, waitUntil: ctx.waitUntil ? p => ctx.waitUntil(p) : null });
    const o = out(200, r), put = (k, v, age) => o.headers.append('set-cookie', `${k}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`);
    if (_cookie !== undefined) put(COOKIE, _cookie, _cookie ? 604800 : 0); if (_dev) put(DEVICE, _dev, 34560000); return o;
  } catch (e) {
    if (e instanceof Refuse) return out(e.status, { err: e.code, msg: e.message, ...e.more });
    console.error('stats', e.code || '', e.message); return out(500, { err: 'server', msg: 'تعذّر الوصول إلى الخادم. أعد المحاولة بعد قليل.' });
  }
}
export default (req, ctx) => handle(req, ctx, theCore(ctx));
export const config = { path: '/api/stats' };
