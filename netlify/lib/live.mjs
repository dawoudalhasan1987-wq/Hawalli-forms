// نسخة واحدة من المنطق لكل دوال الخادم. المفتاح STATS_SETUP_KEY يُضبط في Netlify ولا يُكتب هنا
import { getDatabase } from '@netlify/database';
import { makeCore, COOKIE } from './core.mjs';
let run;
export const theCore = ctx => run ||= makeCore({ pool: getDatabase().pool, setupKey: Netlify.env.get('STATS_SETUP_KEY') || '', trial: ['deploy-preview', 'branch-deploy', 'dev'].includes(ctx.deploy?.context) });
export const tokenOf = req => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
