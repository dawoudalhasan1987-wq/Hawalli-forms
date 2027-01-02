// نسخة واحدة من المنطق لكل دوال الخادم. المفتاحان STATS_SETUP_KEY (أول حساب) وSTATS_RECOVER_KEY (رجوع مدير النظام إلى حسابه، 32 خانة فأكثر) يُضبطان في Netlify ولا يُكتبان هنا
import { getDatabase } from '@netlify/database';
import { getStore } from '@netlify/blobs';
import { makeCore, COOKIE, DEVICE } from './core.mjs';
import { makeNotify, blobFlags } from './notify.mjs';
let run, tell;
const trialOf = ctx => ['deploy-preview', 'branch-deploy', 'dev'].includes(ctx.deploy?.context);
// مخزن المعاينة غير مخزن الموقع، فلا تأخذ إحداهما مواعيد الأخرى
// إذن المخزن مؤقت ويتجدد مع كل طلب، والدالة تبقى حية أطول منه: فيُفتح المخزن عند كل استعمال ولا يُحفظ
export const flagsOf = ctx => { const name = trialOf(ctx) ? 'push-trial' : 'push', F = () => blobFlags(getStore({ name, consistency: 'strong' })); return Object.fromEntries(['add', 'take', 'once', 'undo', 'put', 'get'].map(k => [k, async (...a) => F()[k](...a)])); };
export const theNotify = ctx => tell ||= makeNotify({ pool: getDatabase().pool, flags: flagsOf(ctx), site: 'https://myforms-kw.netlify.app' });
export const theCore = ctx => run ||= makeCore({ pool: getDatabase().pool, setupKey: Netlify.env.get('STATS_SETUP_KEY') || '', recoverKey: Netlify.env.get('STATS_RECOVER_KEY') || '', trial: trialOf(ctx), notify: theNotify(ctx), anchor: { get: () => flagsOf(ctx).get('chain'), set: v => flagsOf(ctx).put('chain', v) } });
const jar = (req, k) => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(k + '='))?.slice(k.length + 1) || '';
export const tokenOf = req => jar(req, COOKIE), devOf = req => jar(req, DEVICE);
