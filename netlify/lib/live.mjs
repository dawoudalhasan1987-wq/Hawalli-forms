// نسخة واحدة من المنطق لكل دوال الخادم. المفتاحان STATS_SETUP_KEY (أول حساب) وSTATS_RECOVER_KEY (رجوع مدير النظام إلى حسابه، 32 خانة فأكثر) يُضبطان في Netlify ولا يُكتبان هنا
import { getDatabase } from '@netlify/database';
import { getStore } from '@netlify/blobs';
import { makeCore, COOKIE } from './core.mjs';
import { makeNotify, blobFlags } from './notify.mjs';
let run, tell;
const trialOf = ctx => ['deploy-preview', 'branch-deploy', 'dev'].includes(ctx.deploy?.context);
// مخزن المعاينة غير مخزن الموقع، فلا تأخذ إحداهما مواعيد الأخرى
export const theNotify = ctx => tell ||= makeNotify({ pool: getDatabase().pool, flags: blobFlags(getStore({ name: trialOf(ctx) ? 'push-trial' : 'push', consistency: 'strong' })), site: 'https://myforms-kw.netlify.app' });
export const theCore = ctx => run ||= makeCore({ pool: getDatabase().pool, setupKey: Netlify.env.get('STATS_SETUP_KEY') || '', recoverKey: Netlify.env.get('STATS_RECOVER_KEY') || '', trial: trialOf(ctx), notify: theNotify(ctx) });
export const tokenOf = req => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
