// هل تطلب النماذج الدخول بالرمز؟ جواب واحد للجميع، محفوظ ساعة في شبكة Netlify فلا تُوقظ القاعدة مع كل فتح
import { theCore } from '../lib/live.mjs';
export async function gate(req, core) {
  const H = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' };
  try { return new Response(JSON.stringify({ on: await core.gate() }), { headers: { ...H, 'netlify-cdn-cache-control': 'public, s-maxage=3600' } }); }
  catch (e) { console.error('gate', e.code || '', e.message); return new Response('{}', { status: 503, headers: { ...H, 'cache-control': 'no-store' } }); }      // الجهاز يبقى على آخر جواب عرفه
}
export default (req, ctx) => gate(req, theCore(ctx));
export const config = { path: '/api/gate', method: 'GET' };
