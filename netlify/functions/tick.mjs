// المؤقت: يجمع ما حدث ويرسل الإشعارات، ويعيد ما تعذر إرساله. لا يُستدعى من رابط
import { theNotify } from '../lib/live.mjs';
export default async (req, ctx) => { const r = await theNotify(ctx).tick(); if (r !== 'idle') console.log('tick', r); };
export const config = { schedule: '*/10 * * * *' };
