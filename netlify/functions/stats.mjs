// واجهة الخادم: الدخول وإحصائية الوكلاء. المفتاح STATS_SETUP_KEY يُضبط في Netlify ولا يُكتب هنا.
import { Refuse, COOKIE } from '../lib/core.mjs';
import { theCore, tokenOf } from '../lib/live.mjs';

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
    const { _cookie, ...r } = await core(body, { token, ip: ctx.ip, waitUntil: ctx.waitUntil ? p => ctx.waitUntil(p) : null });
    return out(200, r, _cookie === undefined ? {} : { 'set-cookie': `${COOKIE}=${_cookie}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${_cookie ? 604800 : 0}` });
  } catch (e) {
    if (e instanceof Refuse) return out(e.status, { err: e.code, msg: e.message, ...e.more });
    console.error('stats', e.code || '', e.message); return out(500, { err: 'server', msg: 'تعذّر الوصول إلى الخادم. أعد المحاولة بعد قليل.' });
  }
}
export default (req, ctx) => handle(req, ctx, theCore(ctx));
export const config = { path: '/api/stats' };
