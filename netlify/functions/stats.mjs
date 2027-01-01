// واجهة الخادم للإحصائية الشهرية. المفتاح STATS_SETUP_KEY يُضبط في Netlify ولا يُكتب هنا.
import { getDatabase } from '@netlify/database';
import { makeCore, Refuse, COOKIE } from '../lib/core.mjs';

const H = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
let run;
export async function handle(req, ctx, core) {
  const out = (status, body, extra) => new Response(JSON.stringify(body), { status, headers: { ...H, ...extra } });
  // طلبات الصفحة نفسها فقط: POST بنوع JSON ومن الموقع ذاته
  const origin = req.headers.get('origin');
  if (req.method !== 'POST' || !(req.headers.get('content-type') || '').startsWith('application/json') || !origin || new URL(origin).host !== new URL(req.url).host) return out(400, { err: 'bad', msg: 'طلب غير مقبول.' });
  const token = (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  try {
    const text = await req.text(); if (text.length > 200000) return out(413, { err: 'bad', msg: 'الطلب كبير.' });
    let body; try { body = JSON.parse(text); } catch { return out(400, { err: 'bad', msg: 'طلب غير مقبول.' }); }
    const { _cookie, ...r } = await core(body, { token, ip: ctx.ip });
    return out(200, r, _cookie === undefined ? {} : { 'set-cookie': `${COOKIE}=${_cookie}; Path=/api/stats; HttpOnly; Secure; SameSite=Strict; Max-Age=${_cookie ? 43200 : 0}` });
  } catch (e) {
    if (e instanceof Refuse) return out(e.status, { err: e.code, msg: e.message, ...e.more });
    console.error('stats', e.code || '', e.message); return out(500, { err: 'server', msg: 'تعذّر الوصول إلى الخادم. أعد المحاولة بعد قليل.' });
  }
}
export default (req, ctx) => handle(req, ctx, run ||= makeCore({ pool: getDatabase().pool, setupKey: Netlify.env.get('STATS_SETUP_KEY') || '', trial: ['deploy-preview', 'branch-deploy', 'dev'].includes(ctx.deploy?.context) }));
export const config = { path: '/api/stats' };
