// الإشعارات للمدير ونوابه ومدير النظام. الحفظ لا ينتظرها: يُسجَّل ما حدث، ثم يجمعه المؤقت في إشعار واحد ويرسله.
// القاعدة تُحاسب على مدة استيقاظها، فالمؤقت لا يلمسها إلا إذا كان عنده موعد مكتوب في مخزن الملفات.
import { newKeys, pubOf, send } from './push.mjs';
import K from '../../statistics/calc.js';
export const KINDS = ['approved', 'complete', 'changed', 'late', 'locked'];
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], mname = m => MON[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const many = n => n === 1 ? 'وكيل واحد' : n === 2 ? 'وكيلان' : n <= 10 ? n + ' وكلاء' : n + ' وكيلًا';
// الانتظار قبل الجمع، ثم مواعيد الإعادة بالدقائق إن تعذر الإرسال
const WAIT = 8, AGAIN = [5, 15, 60, 180, 360, 720];
// تذكير من لم يعتمد إحصائية الشهر السابق: يختار مدير النظام تاريخًا وساعة بتوقيت الكويت، فيصل في التاريخ نفسه ولو كان عطلة، ثم يتكرر كل شهر في رقم اليوم نفسه.
// شهر أقصر من رقم اليوم: آخر يوم فيه. قبل أول اختيار: يوم 3 من كل شهر. و d يُحفظ أيضًا لأن النسخة السابقة من الخادم تقرؤه، وتقبل حتى 28
export const LATE = { on: true, at: '', d: 3, h: 9 };
const lateDay = (month, L) => { const d = L.at ? +L.at.slice(8) : L.d, [y, m] = month.split('-').map(Number); return month + '-' + String(Math.min(d, new Date(Date.UTC(y, m, 0)).getUTCDate())).padStart(2, '0'); };
export const lateSet = (at, old) => at ? { at, d: Math.min(28, +at.slice(8)) } : { at: '', d: old.d };
export const lateNext = (L, t) => { const kw = new Date(t + 3 * 36e5).toISOString(), now = kw.slice(0, 13), at = m => lateDay(m, L) + 'T' + String(L.h).padStart(2, '0'); let m = L.at && L.at.slice(0, 7) > now.slice(0, 7) ? L.at.slice(0, 7) : now.slice(0, 7); if (at(m) < now) m = K.shift(m, 1); return at(m) + ':00'; };
export const SAMPLE = { t: 'إشعار تجريبي', b: 'الإشعارات تعمل على هذا الجهاز.', k: 'test', u: 'statistics/?t=state' };

export function makeNotify({ pool, flags, site, doFetch, now = () => Date.now() }) {
  const q = (sql, a) => pool.query(sql, a).then(r => r.rows);
  // مفتاح الخادم يُنشأ مرة واحدة ويبقى في القاعدة، فلا يُكتب في المستودع ولا يُطلب من أحد
  let keys; const getKeys = async () => keys ||= await (async () => { const read = async () => (await q("SELECT val FROM st_settings WHERE key = 'push'"))[0]; let r = await read(); if (!r) { await q("INSERT INTO st_settings (key, val) VALUES ('push', $1) ON CONFLICT (key) DO NOTHING", [JSON.stringify(newKeys())]); r = await read(); } return JSON.parse(r.val); })();
  const due = mins => flags.add(now() + mins * 6e4);
  const payload = n => ({ t: n.title, b: n.body, k: n.kind, m: n.month, u: n.kind === 'locked' ? 'statistics/?t=users' : 'statistics/?t=' + (n.kind === 'complete' ? 'print' : 'state') + '&m=' + n.month });

  // يُرسل ما حان موعده. كل سطر يُحجز قبل إرساله فلا يصل مرتين
  async function deliver() {
    const L = await q(`UPDATE st_sends s SET next_at = now() + interval '4 minutes', tries = tries + 1 FROM st_notes n, st_push p WHERE n.id = s.note_id AND p.id = s.push_id AND s.next_at <= now()
      RETURNING s.note_id, s.push_id, s.tries, n.kind, n.month, n.title, n.body, n.at < now() - interval '1 day' AS gone, p.endpoint, p.p256dh, p.auth`);
    if (L.length) { const k = await getKeys(), one = async x => { const out = x.gone ? 'late' : await send(x, payload(x), k, site, doFetch), a = [x.note_id, x.push_id];
        if (out === 'dead') return q('DELETE FROM st_push WHERE id = $1', [x.push_id]);
        if (out === 'ok') await q('UPDATE st_push SET last_ok = now() WHERE id = $1', [x.push_id]);
        if (out === 'ok' || out === 'late' || x.tries > AGAIN.length) return q('DELETE FROM st_sends WHERE note_id = $1 AND push_id = $2', a);
        console.warn('push', out, x.tries); await q("UPDATE st_sends SET next_at = now() + $3 * interval '1 minute' WHERE note_id = $1 AND push_id = $2", [...a, AGAIN[x.tries - 1]]); };
      for (let i = 0; i < L.length; i += 10) await Promise.allSettled(L.slice(i, i + 10).map(one)); }
    const [n] = await q('SELECT extract(epoch FROM min(next_at) - now()) / 60 AS m FROM st_sends'); if (n.m !== null) await due(Math.max(1, +n.m));
    return L.length;
  }
  const put = async (c, kind, month, title, body) => { const { rows: [n] } = await c.query('INSERT INTO st_notes (kind, month, title, body) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id', [kind, month, title, body]); if (!n) return;
    await c.query(`INSERT INTO st_sends (note_id, push_id) SELECT $1, p.id FROM st_push p JOIN st_users u ON u.id = p.user_id LEFT JOIN st_push_prefs f ON f.user_id = u.id WHERE u.active AND u.role = ANY($2) AND coalesce(f.${kind}, true)`, [n.id, kind === 'locked' ? ['admin'] : ['manager', 'deputy', 'admin']]); };
  async function tx(f) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await f(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => { }); throw e; } finally { c.release(); } }
  // كم وكيلًا يعمل، وكم اعتمد الشهر ولم تتغير أرقامه
  const state = async (c, month) => (await c.query("SELECT count(*)::int AS all, count(s.month) FILTER (WHERE s.chg IS NULL)::int AS done FROM st_users u LEFT JOIN st_subs s ON s.user_id = u.id AND s.month = $1 WHERE u.role = 'agent' AND u.active", [month])).rows[0];
  async function gather() {
    await tx(async c => { const { rows } = await c.query(`DELETE FROM st_marks m USING st_users u WHERE u.id = m.user_id RETURNING m.kind, m.month, m.at, u.name, m.kind = 'locked' OR EXISTS (SELECT 1 FROM st_subs s WHERE s.user_id = m.user_id AND s.month = m.month AND (s.chg IS NULL) = (m.kind = 'approved')) AS still`);
      // حساب مقفل: لمدير النظام وحده، واسم صاحبه كما في «المستخدمون». لا رمز ولا رقم سري
      const lk = d => [...new Set(rows.filter(r => r.kind === 'locked' && (r.month === 'day') === d).map(r => r.name))], nm = L => L.slice(0, 3).join('، ') + (L.length > 3 ? ' وغيرهم' : ''), day = lk(true), now1 = lk(false).filter(n => !day.includes(n));
      if (day.length) await put(c, 'locked', 'day', day.length === 1 ? 'محاولات كثيرة على حساب' : 'محاولات كثيرة على حسابات', `${nm(day)}: أُوقف الدخول من الجهاز الذي يجرب يومًا. لفك القفل افتح «المستخدمون».`);
      if (now1.length) await put(c, 'locked', '', now1.length === 1 ? 'حساب مقفل على جهاز' : 'حسابات مقفلة على أجهزة', `${nm(now1)}: محاولات دخول خاطئة. يقف الجهاز الذي يجرب 15 دقيقة، ويبقى الدخول من الأجهزة المعتادة.`);
      for (const month of [...new Set(rows.filter(r => r.kind !== 'locked').map(r => r.month))].sort()) { const of = k => rows.filter(r => r.still && r.kind === k && r.month === month), ok = of('approved'), ch = of('changed');
        if (ok.length) { const s = await state(c, month); if (s.all && s.done === s.all) await put(c, 'complete', month, 'اكتملت إحصائية ' + mname(month), `اعتمدها كل الوكلاء (${s.all})، والكشوف جاهزة للطباعة.`);
          else await put(c, 'approved', month, 'اعتماد إحصائية ' + mname(month), (ok.length === 1 ? `اعتمدها ${ok[0].name}.` : `اعتمدها ${many(ok.length)}.`) + ` المكتمل ${s.done} من ${s.all}.`); }
        if (ch.length) await put(c, 'changed', month, 'تغيرت الأرقام بعد الاعتماد', ch.length === 1 ? `إحصائية ${ch[0].name} لشهر ${mname(month)} تحتاج اعتمادًا من جديد.` : `إحصائية ${mname(month)} عند ${many(ch.length)} تحتاج اعتمادًا من جديد.`); }
      await c.query("DELETE FROM st_notes WHERE at < now() - interval '120 days'"); });
  }
  const anyone = async () => (await q('SELECT 1 FROM st_push LIMIT 1')).length > 0;
  const N = {
    setLate: async L => { await flags.put('conf/late', { on: L.on, at: L.at, d: L.d, h: L.h }); },
    admins: async () => (await q("SELECT 1 FROM st_push p JOIN st_users u ON u.id = p.user_id WHERE u.role = 'admin' AND u.active LIMIT 1")).length > 0,
    // بلا انتظار للجمع: يخرج مع أول مرور للمؤقت
    async locked(uid, day) { await q("INSERT INTO st_marks (kind, user_id, month) VALUES ('locked', $1, $2) ON CONFLICT DO NOTHING", [uid, day ? 'day' : '']); await due(0); },
    pub: async () => pubOf(await getKeys()),
    test: async s => send(s, SAMPLE, await getKeys(), site, doFetch),
    // يُسجل الاعتماد ثم يُكتب موعد الجمع. إن لم يفعّل أحد الإشعارات فلا شيء يُكتب
    async approved(uid, month) { if (!await anyone()) return; await q("INSERT INTO st_marks (kind, user_id, month) VALUES ('approved', $1, $2) ON CONFLICT (kind, user_id, month) DO UPDATE SET at = now()", [uid, month]); await q("DELETE FROM st_marks WHERE kind = 'changed' AND user_id = $1 AND month = $2", [uid, month]); await due(WAIT); },
    // بعد كل تعديل على القضايا: هل اختلفت أرقام شهر سبق اعتماده؟ يُحسب بعد الرد على الوكيل
    async touched(uids, rowsOf) { let hit = false;
      for (const uid of new Set(uids)) for (const s of await q('SELECT month, fig, chg FROM st_subs WHERE user_id = $1 ORDER BY month DESC LIMIT 3', [uid])) { const diff = K.figKey(K.items(await rowsOf(uid, s.month), s.month), uid) !== s.fig; if (diff === !!s.chg) continue;
          const r = await pool.query('UPDATE st_subs SET chg = $4 WHERE user_id = $1 AND month = $2 AND fig = $3 RETURNING 1', [uid, s.month, s.fig, diff ? new Date(now()) : null]); if (!r.rowCount) continue;
          if (diff && await anyone()) { await q("INSERT INTO st_marks (kind, user_id, month) VALUES ('changed', $1, $2) ON CONFLICT DO NOTHING", [uid, s.month]); hit = true; } else if (!diff) await q("DELETE FROM st_marks WHERE kind = 'changed' AND user_id = $1 AND month = $2", [uid, s.month]); }
      if (hit) await due(WAIT); },
    // المؤقت، كل 10 دقائق. في يوم التذكير وساعته يُحسب من لم يعتمد الشهر الماضي، مرة لكل موعد. وإن اختير تاريخ آخر في الشهر نفسه بعد الإرسال حل تذكيره محل الأول. الموعد من مخزن الملفات لا من القاعدة
    async tick() { const t = now(), kw = new Date(t + 3 * 36e5).toISOString(), L = await flags.get('conf/late').catch(() => null) || LATE, late = L.on && lateNext(L, t).slice(0, 13) === kw.slice(0, 13) ? K.shift(kw.slice(0, 7), -1) : '', slot = 'late-' + kw.slice(0, 13), due1 = await flags.take(t + 3e4), once = late && await flags.once(slot);
      if (!due1 && !once) return 'idle';
      try { if (due1) await gather(); if (once) { const s = await state(pool, late), n = s.all - s.done; if (n > 0 && !(await q('SELECT 1 FROM st_closed WHERE month = $1 AND opened_at IS NULL', [late])).length) await tx(async c => { await c.query("DELETE FROM st_notes WHERE kind = 'late' AND month = $1", [late]); await put(c, 'late', late, 'لم تكتمل إحصائية ' + mname(late), `بقي ${many(n)} من ${s.all} دون اعتماد.`); }); } return 'sent ' + await deliver(); }
      catch (e) { await flags.add(t + 5 * 6e4).catch(() => { }); if (once) await flags.undo(slot).catch(() => { }); throw e; } }
  };
  return N;
}
// المواعيد في مخزن الملفات: اسم كل ملف هو وقته، فلا يمحو طلبٌ موعد طلب آخر
export const blobFlags = store => ({
  add: async at => { await store.set('due/' + Math.round(at), '1'); },
  take: async t => { const L = (await store.list({ prefix: 'due/' })).blobs.map(b => b.key).filter(k => +k.slice(4) <= t); await Promise.all(L.map(k => store.delete(k))); return L.length > 0; },
  once: async k => (await store.set('once/' + k, '1', { onlyIfNew: true })).modified,
  undo: k => store.delete('once/' + k),
  put: (k, v) => store.setJSON(k, v), get: k => store.get(k, { type: 'json' })
});
