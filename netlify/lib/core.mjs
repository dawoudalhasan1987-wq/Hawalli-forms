// منطق الخادم كله: الدخول، والصلاحيات، والقضايا. يستقبل pool فيُختبر محلياً كما يعمل على الخادم.
// كل طلب: POST بجسم JSON فيه action وحقولها. أي حقل خارج القائمة يُرفض الطلب كله بسببه، ومنه الأسماء.
import { createHash, randomBytes, randomInt, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import K from '../../statistics/calc.js';
import CFG from '../../statistics/config.js';
import { demo, bulk } from './demo.mjs';

const scrypt = promisify(_scrypt);
const HOURS = 12, IDLE = 3, TRIES = 5, IP_TRIES = 40, LOCK = 15;      // ساعات الجلسة، وساعات الخمول، والمحاولات، ودقائق القفل
export const COOKIE = 'nnh_stats';
export class Refuse extends Error { constructor(status, code, msg, more) { super(msg); Object.assign(this, { status, code, more }); } }
const no = (msg, more) => new Refuse(422, 'invalid', msg, more);
const sha = s => createHash('sha256').update(s).digest('hex');
const hashCode = async (code, salt) => (await scrypt(code, salt, 32)).toString('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

// ---------- فحص الحقول ----------
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);               // تاريخ الكويت
const V = {
  id: v => Number.isInteger(v) && v > 0 && v < 2 ** 31,
  ver: v => Number.isInteger(v) && v > 0 && v < 2 ** 31,
  bool: v => typeof v === 'boolean',
  auto: v => typeof v === 'string' && /^\d{9}$/.test(v),
  hasr: v => typeof v === 'string' && /^(19|20)\d\d\/[1-9]\d{0,5}$/.test(v),
  main: v => v === '' || V.hasr(v),
  month: v => typeof v === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(v),
  date: v => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
  police: v => typeof v === 'string' && /^[\d\/ -]{0,30}$/.test(v),                            // أرقام فقط، فلا يُكتب فيها اسم
  type: v => v === 'w' || v === 's',
  src: v => Object.hasOwn(CFG.sources, v),
  crime: v => [...CFG.common, ...CFG.charges, CFG.OTHER].includes(v),
  kind: v => CFG.disp.includes(v),
  act: v => CFG.acts.includes(v),
  why: v => CFG.whys.includes(v),
  role: v => ['agent', 'manager', 'admin'].includes(v),
  name: v => typeof v === 'string' && v.trim().length >= 2 && v.length <= 80,
  sec: v => typeof v === 'string' && v.length <= 80,
  code: v => typeof v === 'string' && v.length <= 60,
  key: v => typeof v === 'string' && v.length <= 200
};
const list = (shape, max) => v => Array.isArray(v) && v.length > 0 && v.length <= max && v.every(x => typeof shape === 'function' ? shape(x) : fits(x, shape));
function fits(o, shape) { if (!o || typeof o !== 'object' || Array.isArray(o)) return false; const k = Object.keys(o); return k.length === Object.keys(shape).length && k.every(x => Object.hasOwn(shape, x) && shape[x](o[x])); }
const items = list({ id: V.auto, v: V.ver }, 200);
const SHAPES = {
  setup: { key: V.key, name: V.name }, login: { code: V.code }, logout: {}, me: {}, demo: {},
  load: { month: V.month }, submit: { month: V.month }, unsubmit: { month: V.month }, office: { month: V.month },
  add: { type: V.type, crime: V.crime, fam: V.bool, src: V.src, arrived: V.date, disp: v => v === null || fits(v, { kind: V.kind, on: V.date, main: V.main }), rows: list({ id: V.auto, hasr: V.hasr, police: V.police }, 200) },
  disp: { items, kind: V.kind, on: V.date, main: V.main }, undisp: { items },
  move: { items, to: V.id, on: V.date }, unmove: { items },
  why: { items, act: V.act, actOn: V.date, why: V.why },
  edit: { id: V.auto, v: V.ver, hasr: V.hasr, crime: V.crime, police: V.police, fam: V.bool, arrived: V.date },
  remove: { id: V.auto, v: V.ver },
  users: {}, bulk: {}, user_add: { name: V.name, sec: V.sec, role: V.role }, user_edit: { id: V.id, name: V.name, sec: V.sec, role: V.role, active: V.bool },
  user_code: { id: V.id }, user_order: { ids: list(V.id, 300) }, handover: { from: V.id, to: V.id, on: V.date }
};
const NEEDS = { load: 'agent', submit: 'agent', unsubmit: 'agent', add: 'agent', disp: 'agent', undisp: 'agent', move: 'agent', unmove: 'agent', why: 'agent', edit: 'agent', remove: 'agent',
  office: 'office', users: 'admin', bulk: 'admin', user_add: 'admin', user_edit: 'admin', user_code: 'admin', user_order: 'admin', handover: 'admin' };

export function makeCore({ pool, setupKey, trial = false }) {
  const q = (sql, a) => pool.query(sql, a).then(r => r.rows);
  async function tx(f) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await f(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }

  // ---------- الدخول ----------
  const makeCode = () => String(randomInt(0, 1e8)).padStart(8, '0');
  const show = (id, c) => id + '-' + c.slice(0, 4) + '-' + c.slice(4);
  async function newSecret() { const code = makeCode(), salt = randomBytes(16).toString('hex'); return { code, salt, hash: await hashCode(code, salt) }; }
  // تُحجز المحاولة قبل التحقق، فلا تنفع المحاولات المتزامنة في تجاوز الحد
  async function attempt(key, max) {
    const [r] = await q(`INSERT INTO st_tries (key, n, until) VALUES ($1, 1, now() + $2 * interval '1 minute')
      ON CONFLICT (key) DO UPDATE SET n = CASE WHEN st_tries.until < now() THEN 1 ELSE st_tries.n + 1 END,
        until = CASE WHEN st_tries.until < now() OR st_tries.n < $3 THEN now() + $2 * interval '1 minute' ELSE st_tries.until END RETURNING n`, [key, LOCK, max]);
    if (r.n > max) throw new Refuse(429, 'locked', 'محاولات كثيرة. انتظر ' + LOCK + ' دقيقة ثم أعد المحاولة.');
  }
  async function login({ code }, ctx) {
    const d = code.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''), id = d.length >= 11 && d.length <= 14 ? +d.slice(0, -8) : 0, ipKey = 'ip:' + sha(ctx.ip || '-').slice(0, 24);
    await attempt(ipKey, IP_TRIES); if (id) await attempt('u:' + id, TRIES);
    const [u] = id ? await q('SELECT * FROM st_users WHERE id = $1', [id]) : [];
    const ok = same(await hashCode(d.slice(-8), u ? u.salt : 'x'.repeat(32)), u ? u.hash : 'y'.repeat(64));
    if (!u || !ok || !u.active) throw new Refuse(401, 'code', 'الرمز غير صحيح.');
    const token = randomBytes(32).toString('base64url');
    await q('DELETE FROM st_tries WHERE key = $1 OR until < now() - interval \'1 day\'', ['u:' + id]); await q('UPDATE st_tries SET n = greatest(n - 1, 0) WHERE key = $1', [ipKey]);
    await q('DELETE FROM st_sessions WHERE expires_at < now()'); await q(`INSERT INTO st_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 hour')`, [sha(token), id, HOURS]);
    return Object.assign(await me(u), { _cookie: token });
  }
  async function userOf(token) {
    if (!token || !/^[\w-]{43}$/.test(token)) return null;
    const [u] = await q(`SELECT u.*, s.seen_at < now() - interval '5 minutes' AS old FROM st_sessions s JOIN st_users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND s.seen_at > now() - $2 * interval '1 hour' AND u.active`, [sha(token), IDLE]);
    if (u && u.old) await q('UPDATE st_sessions SET seen_at = now() WHERE token_hash = $1', [sha(token)]);
    return u || null;
  }
  const agents = () => q(`SELECT id, name, sec, active FROM st_users WHERE role = 'agent' ORDER BY ord, id`);
  async function me(u) { return { user: { id: u.id, name: u.name, sec: u.sec, role: u.role }, agents: u.role === 'agent' ? (await agents()).map(a => ({ id: a.id, name: a.name, active: a.active })) : [], today: today(), hours: HOURS, trial }; }
  async function setup({ key, name }, ctx) {
    await attempt('setup:' + sha(ctx.ip || '-').slice(0, 24), TRIES);
    if (!setupKey || setupKey.length < 12 || !same(sha(key), sha(setupKey))) throw new Refuse(401, 'code', 'مفتاح التهيئة غير صحيح.');
    const s = await newSecret();
    return tx(async c => { await c.query('LOCK TABLE st_users IN EXCLUSIVE MODE'); if ((await c.query('SELECT 1 FROM st_users LIMIT 1')).rowCount) throw new Refuse(409, 'done', 'التهيئة تمت من قبل.');
      const r = await c.query(`INSERT INTO st_users (name, role, ord, salt, hash) VALUES ($1, 'admin', 0, $2, $3) RETURNING id`, [name.trim(), s.salt, s.hash]); return { code: show(r.rows[0].id, s.code) }; });
  }

  // ---------- القضايا ----------
  const COLS = 'auto, hasr, police, crime, fam, spans, holder, people, version';
  // ما يراه الوكيل: المراحل التي مرت عليه، وإلى حد خروج القضية من عنده فقط
  function view(r, uid) {
    const spans = [];
    for (const s of r.spans) { const mv = s.moves || [], at = [s.agent, ...mv.map(v => v.to)]; const i = at.lastIndexOf(uid); if (i < 0) continue;
      spans.push(i === at.length - 1 ? s : { ...s, moves: mv.slice(0, i + 1), disp: null, act: '', actOn: '', why: '' }); }
    const mine = r.holder === uid; if (!spans.length) return null;
    return { id: r.auto, hasr: r.hasr, police: mine ? r.police : '', crime: r.crime, fam: r.fam, spans, v: mine ? r.version : 0, mine };
  }
  function derive(spans) {
    const l = spans[spans.length - 1], d = spans.filter(s => s.disp).map(s => s.disp.on).sort();
    return [K.holder(l), [...new Set(spans.flatMap(s => [s.agent, ...(s.moves || []).map(v => v.to)]))], !l.disp, spans.map(s => s.arrived).sort()[0], d.length ? d[d.length - 1] : null];
  }
  const insertMany = async (c, list) => { const rows = list.map(k => { const [holder, people, is_open, first_on, last_disp] = derive(k.spans); return { ...k, holder, people, is_open, first_on, last_disp }; });
    await c.query(`INSERT INTO st_cases (auto, hasr, police, crime, fam, spans, holder, people, is_open, first_on, last_disp, updated_by) SELECT auto, hasr, police, crime, fam, spans, holder, ARRAY(SELECT jsonb_array_elements_text(people)::int), is_open, first_on, last_disp, holder FROM jsonb_to_recordset($1::jsonb) AS x (auto text, hasr text, police text, crime text, fam boolean, spans jsonb, holder int, people jsonb, is_open boolean, first_on date, last_disp date)`, [JSON.stringify(rows)]); return rows.length; };
  const nameOf = async id => (await q('SELECT name FROM st_users WHERE id = $1', [id]))[0]?.name || '';
  const log = (c, u, action, auto, before) => c.query('INSERT INTO st_log (user_id, action, auto, before) VALUES ($1, $2, $3, $4)', [u.id, action, auto, before ? JSON.stringify(before) : null]);
  // تعديل مجموعة قضايا: تُقفل الصفوف، ويُتحقق من الحائز ومن رقم النسخة، ثم يُحفظ الكل أو لا شيء
  async function change(u, its, action, f, { left = false } = {}) {
    if (new Set(its.map(x => x.id)).size !== its.length) throw no('قضية مكررة في الطلب.');
    return tx(async c => {
      const { rows } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = ANY($1) ORDER BY auto FOR UPDATE`, [its.map(x => x.id)]), by = new Map(rows.map(r => [r.auto, r]));
      const owns = r => left ? r.people.includes(u.id) : r.holder === u.id;
      if (its.some(x => !by.has(x.id) || !owns(by.get(x.id)))) throw new Refuse(403, 'notyours', 'قضية من المحددة ليست عندك.');
      if (its.some(x => by.get(x.id).version !== x.v)) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر، وحُدّثت بياناتها الآن. راجعها ثم أعد المحاولة.', { cases: rows.map(r => view(r, u.id)).filter(Boolean) });
      const out = [], vs = {};
      for (const r of rows) { const before = { hasr: r.hasr, police: r.police, crime: r.crime, fam: r.fam, spans: r.spans }, n = structuredClone(before); await f(n, n.spans[n.spans.length - 1], r);
        const res = await c.query(`UPDATE st_cases SET hasr = $2, police = $3, crime = $4, fam = $5, spans = $6, holder = $7, people = $8, is_open = $9, first_on = $10, last_disp = $11, version = version + 1, updated_at = now(), updated_by = $12 WHERE auto = $1 RETURNING ${COLS}`,
          [r.auto, n.hasr, n.police, n.crime, n.fam, JSON.stringify(n.spans), ...derive(n.spans), u.id]);
        await log(c, u, action, r.auto, before); out.push(view(res.rows[0], u.id) || { id: r.auto, gone: true }); vs[r.auto] = res.rows[0].version; }
      return { cases: out, vs };
    }).catch(e => { if (e.code === '23505') throw no('رقم الحصر مسجل لقضية أخرى.'); throw e; });
  }
  const checkOn = (n, s, on) => { if (on > today()) throw no('التاريخ بعد اليوم.'); if (on < s.arrived || (s.moves || []).some(v => v.on > on)) throw no('التاريخ يسبق ورود القضية أو نقلها: ' + n.hasr); };
  const mustOpen = (n, s) => { if (s.disp) throw no('القضية ' + n.hasr + ' متصرف فيها.'); };
  const dispOf = d => { if ((d.kind === CFG.JOIN) !== (d.main !== '')) throw no(d.main ? 'رقم القضية الأصلية للضم فقط.' : 'اكتب رقم حصر القضية الأصلية.'); return { kind: d.kind, on: d.on, main: d.main }; };
  const target = async to => { const [t] = await q(`SELECT id, name FROM st_users WHERE id = $1 AND role = 'agent' AND active`, [to]); if (!t) throw no('اختر وكيلًا من القائمة.'); return t; };
  const subsOf = async (uid, month) => (await q('SELECT month, fig, at FROM st_subs WHERE user_id = $1 AND month = $2', [uid, month]))[0] || null;
  const mineRows = (uid, month) => { const a = month.slice(0, 4) + '-01-01', b = K.range(K.shift(month, -1)).s; return q(`SELECT ${COLS} FROM st_cases WHERE people @> ARRAY[$1]::int[] AND first_on <= $2 AND (is_open OR last_disp >= $3)`, [uid, K.range(month).e, a < b ? a : b]); };

  const DO = {
    setup, login,
    // نسخة المعاينة فقط: مستخدمون وقضايا وهمية برموز عشوائية تظهر مرة واحدة. لا تعمل في الموقع الأصلي، ولا بعد وجود أي مستخدم.
    async demo() { if (!trial) throw new Refuse(403, 'role', 'هذه التهيئة لنسخة المعاينة فقط.'); const d = demo(CFG), us = []; for (const u of d.users) us.push({ ...u, s: await newSecret() });
      return tx(async c => { await c.query('LOCK TABLE st_users IN EXCLUSIVE MODE'); if ((await c.query('SELECT 1 FROM st_users LIMIT 1')).rowCount) throw new Refuse(409, 'done', 'التهيئة تمت من قبل.');
        const ids = {}, codes = []; for (const [i, u] of us.entries()) { const { rows: [x] } = await c.query('INSERT INTO st_users (name, sec, role, ord, salt, hash) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [u.name, u.sec, u.role, i, u.s.salt, u.s.hash]); ids[u.key] = x.id; codes.push({ name: u.name, role: u.role, code: show(x.id, u.s.code) }); }
        return { codes, n: await insertMany(c, d.cases(ids)) }; }); },
    // المعاينة فقط: 24 وكيلاً ونحو 4300 قضية وهمية في ثلاثة أشهر، لقياس السرعة بحجم النيابة الفعلي
    async bulk(_, { user: u }) { if (!trial) throw new Refuse(403, 'role', 'هذه البيانات لنسخة المعاينة فقط.'); if ((await q("SELECT 1 FROM st_users WHERE name = 'وكيل تجريبي 30'")).length) throw new Refuse(409, 'done', 'أُضيفت من قبل.');
      const s = await newSecret(); return tx(async c => { const { rows } = await c.query("INSERT INTO st_users (name, sec, role, ord, salt, hash) SELECT 'وكيل تجريبي ' || n, 'أمين سر تجريبي ' || n, 'agent', 100 + n, $1, $2 FROM generate_series(7, 30) n RETURNING id", [s.salt, s.hash]); return { n: await insertMany(c, bulk(CFG, rows.map(x => x.id))) }; }); },
    async logout(_, ctx) { if (ctx.token) await q('DELETE FROM st_sessions WHERE token_hash = $1', [sha(ctx.token)]); return { _cookie: '' }; },
    async me(_, ctx) { if (!ctx.user) return { user: null, trial, fresh: !(await q('SELECT 1 FROM st_users LIMIT 1')).length }; return me(ctx.user); },
    async load({ month }, { user: u }) { const [rows, sub, ag] = await Promise.all([mineRows(u.id, month), subsOf(u.id, month), agents()]); return { month, cases: rows.map(r => view(r, u.id)).filter(Boolean), sub, agents: ag.map(a => ({ id: a.id, name: a.name, active: a.active })), today: today() }; },
    async add(b, { user: u }) {
      if (b.arrived > today()) throw no('تاريخ الورود بعد اليوم.'); const disp = b.disp ? dispOf(b.disp) : null; if (disp && (disp.on < b.arrived || disp.on > today())) throw no('راجع تاريخ التصرف: لا يسبق الورود ولا يتجاوز اليوم.');
      if (new Set(b.rows.map(r => r.id)).size !== b.rows.length || new Set(b.rows.map(r => r.hasr)).size !== b.rows.length) throw no('رقم مكرر في القائمة.');
      const span = { type: b.type, agent: u.id, src: b.src, arrived: b.arrived, moves: [], disp, act: '', actOn: '', why: '' };
      return tx(async c => { const results = [], cases = [];
        for (const r of [...b.rows].sort((x, y) => x.id < y.id ? -1 : 1)) {
          const ins = await c.query(`INSERT INTO st_cases (auto, hasr, police, crime, fam, spans, holder, people, is_open, first_on, last_disp, updated_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING RETURNING ${COLS}`,
            [r.id, r.hasr, r.police.trim(), b.crime, b.fam, JSON.stringify([span]), ...derive([span]), u.id]);
          if (ins.rowCount) { await log(c, u, 'add', r.id); cases.push(view(ins.rows[0], u.id)); results.push({ id: r.id, st: 'ok' }); continue; }
          const { rows: [x] } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = $1 FOR UPDATE`, [r.id]), bad = msg => results.push({ id: r.id, st: 'no', msg });
          if (!x) { const { rows: [t] } = await c.query('SELECT holder FROM st_cases WHERE hasr = $1', [r.hasr]); bad('رقم الحصر مسجل لقضية أخرى' + (t ? ' عند ' + await nameOf(t.holder) : '') + '.'); continue; }
          const l = x.spans[x.spans.length - 1], w = await nameOf(x.holder);
          if (!l.disp) { bad('الرقم الآلي مسجل، والقضية عند ' + w + ' (حصر ' + x.hasr + ').'); continue; }
          if (b.type !== 's') { bad('الرقم الآلي مسجل، وتصرف فيها ' + w + ' (حصر ' + x.hasr + '). إن عادت للاستيفاء فاختر «استيفاء».'); continue; }
          if (x.hasr !== r.hasr) { bad('الرقم الآلي مسجل لقضية حصرها ' + x.hasr + '. راجع الرقمين.'); continue; }
          if (b.arrived < l.disp.on) { bad('تاريخ الورود يسبق التصرف السابق في ' + l.disp.on.replaceAll('-', '/') + '.'); continue; }
          const spans = [...x.spans, span], up = await c.query(`UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1 RETURNING ${COLS}`, [r.id, JSON.stringify(spans), ...derive(spans), u.id]);
          await log(c, u, 'return', r.id, { spans: x.spans }); cases.push(view(up.rows[0], u.id)); results.push({ id: r.id, st: 'back' }); }
        return { results, cases }; });
    },
    disp: (b, { user: u }) => { const d = dispOf(b); return change(u, b.items, 'disp', (n, s) => { mustOpen(n, s); checkOn(n, s, d.on); if (d.main === n.hasr) throw no('لا تُضم القضية إلى نفسها.'); s.disp = d; }); },
    undisp: (b, { user: u }) => change(u, b.items, 'undisp', (n, s) => { if (!s.disp) throw no('القضية ' + n.hasr + ' باقية.'); s.disp = null; }),
    async move(b, { user: u }) { await target(b.to); if (b.to === u.id) throw no('القضية عندك.'); return change(u, b.items, 'move', (n, s) => { mustOpen(n, s); checkOn(n, s, b.on); s.moves.push({ from: u.id, to: b.to, on: b.on }); }); },
    // التراجع عن آخر نقل، ما دام المستلم لم يغير شيئاً (رقم النسخة يضمن ذلك)
    unmove: (b, { user: u }) => change(u, b.items, 'unmove', (n, s, r) => { const l = (s.moves || []).at(-1); if (!l || l.from !== u.id || s.disp) throw new Refuse(403, 'notyours', 'لا يمكن التراجع عن هذا النقل.'); s.moves.pop(); }, { left: true }),
    why: (b, { user: u }) => change(u, b.items, 'why', (n, s) => { mustOpen(n, s); if (b.actOn > today() || b.actOn < s.arrived) throw no('راجع تاريخ آخر إجراء: لا يسبق الورود ولا يتجاوز اليوم.'); Object.assign(s, { act: b.act, actOn: b.actOn, why: b.why }); }),
    edit: (b, { user: u }) => change(u, [{ id: b.id, v: b.v }], 'edit', (n, s) => { const p = n.spans[n.spans.length - 2];
      if (b.arrived !== s.arrived && (b.arrived > today() || (s.disp && s.disp.on < b.arrived) || (s.moves || []).some(v => v.on < b.arrived) || (s.actOn && s.actOn < b.arrived) || (p && p.disp.on > b.arrived) || s.agent !== u.id)) throw no('راجع تاريخ الورود: لا يتجاوز اليوم ولا تاريخ التصرف أو النقل، ويعدله من وردت إليه.');
      Object.assign(n, { hasr: b.hasr, crime: b.crime, police: b.police.trim(), fam: b.fam }); s.arrived = b.arrived; }),
    async remove(b, { user: u }) { return tx(async c => { const { rows: [r] } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = $1 FOR UPDATE`, [b.id]); if (!r || r.holder !== u.id) throw new Refuse(403, 'notyours', 'القضية ليست عندك.');
      if (r.version !== b.v) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر، وحُدّثت بياناتها الآن.', { cases: [view(r, u.id)] });
      const l = r.spans[r.spans.length - 1]; if (l.agent !== u.id || l.moves.length) throw no('القضية منقولة إليك، فلا تُحذف. انقلها إلى وكيلها السابق أو راجع مدير النظام.'); await log(c, u, 'remove', r.auto, r);
      if (r.spans.length === 1) { await c.query('DELETE FROM st_cases WHERE auto = $1', [r.auto]); return { cases: [{ id: r.auto, gone: true }] }; }
      const spans = r.spans.slice(0, -1), up = await c.query(`UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1 RETURNING ${COLS}`, [r.auto, JSON.stringify(spans), ...derive(spans), u.id]);
      return { cases: [view(up.rows[0], u.id) || { id: r.auto, gone: true }] }; }); },
    async submit({ month }, { user: u }) { const cs = (await mineRows(u.id, month)).map(r => view(r, u.id)).filter(Boolean), fig = K.figKey(K.items(cs, month), u.id);
      await q('INSERT INTO st_subs (user_id, month, fig) VALUES ($1, $2, $3) ON CONFLICT (user_id, month) DO UPDATE SET fig = $3, at = now()', [u.id, month, fig]); return { sub: await subsOf(u.id, month) }; },
    async unsubmit({ month }, { user: u }) { await q('DELETE FROM st_subs WHERE user_id = $1 AND month = $2', [u.id, month]); return { sub: null }; },
    async office({ month }) {
      const [rows, ag, subs] = await Promise.all([q(`SELECT auto AS id, spans FROM st_cases WHERE first_on <= $1 AND (is_open OR last_disp >= $2)`, [K.range(month).e, K.range(K.shift(month, -2)).s]), agents(), q('SELECT user_id, fig, at FROM st_subs WHERE month = $1', [month])]);
      const r = K.report(rows, month, ag.map(a => a.id)), list = ag.filter(a => a.active || r.rows[a.id].w.G || r.rows[a.id].s.G); return { report: r, agents: list.map(a => ({ id: a.id, name: a.name, active: a.active })), subs }; },

    // ---------- إدارة المستخدمين ----------
    users: async () => ({ users: await q(`SELECT u.id, u.name, u.sec, u.role, u.active, (SELECT count(*)::int FROM st_cases c WHERE c.holder = u.id AND c.is_open) AS open FROM st_users u ORDER BY (role <> 'agent') DESC, ord, id`) }),
    async user_add(b) { const s = await newSecret(), [r] = await q(`INSERT INTO st_users (name, sec, role, ord, salt, hash) VALUES ($1, $2, $3, (SELECT coalesce(max(ord), 0) + 1 FROM st_users), $4, $5) RETURNING id`, [b.name.trim(), b.sec.trim(), b.role, s.salt, s.hash]); return { ...(await DO.users()), code: show(r.id, s.code), id: r.id }; },
    async user_edit(b, { user: u }) { if (b.id === u.id && (b.role !== 'admin' || !b.active)) throw no('لا توقف حسابك ولا تغير صلاحيتك بنفسك.');
      const [o] = await q('SELECT role FROM st_users WHERE id = $1', [b.id]); if (!o) throw no('المستخدم غير موجود.'); if (o.role !== b.role && (o.role === 'agent' || b.role === 'agent') && (await q('SELECT 1 FROM st_cases WHERE people @> ARRAY[$1]::int[] LIMIT 1', [b.id])).length) throw no('له قضايا مسجلة، فلا تتغير صلاحيته. أوقف حسابه وأضف له حسابًا جديدًا.');
      await q('UPDATE st_users SET name = $2, sec = $3, role = $4, active = $5 WHERE id = $1', [b.id, b.name.trim(), b.sec.trim(), b.role, b.active]); if (!b.active || o.role !== b.role) await q('DELETE FROM st_sessions WHERE user_id = $1', [b.id]); return DO.users(); },
    async user_code(b) { const s = await newSecret(), r = await q('UPDATE st_users SET salt = $2, hash = $3 WHERE id = $1 RETURNING id', [b.id, s.salt, s.hash]); if (!r.length) throw no('المستخدم غير موجود.'); await q('DELETE FROM st_sessions WHERE user_id = $1', [b.id]); await q('DELETE FROM st_tries WHERE key = $1', ['u:' + b.id]); return { code: show(b.id, s.code), id: b.id }; },
    async user_order({ ids }) { await q('UPDATE st_users u SET ord = x.n FROM unnest($1::int[]) WITH ORDINALITY AS x (id, n) WHERE u.id = x.id AND u.role = \'agent\'', [ids]); return DO.users(); },
    async handover(b, { user: u }) { await target(b.to); if (b.to === b.from) throw no('اختر وكيلًا آخر.'); if (b.on > today()) throw no('التاريخ بعد اليوم.');
      const n = await tx(async c => { const { rows } = await c.query(`SELECT ${COLS} FROM st_cases WHERE holder = $1 AND is_open ORDER BY auto FOR UPDATE`, [b.from]);
        for (const r of rows) { const spans = structuredClone(r.spans), s = spans[spans.length - 1]; checkOn(r, s, b.on); s.moves.push({ from: b.from, to: b.to, on: b.on });
          await c.query('UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1', [r.auto, JSON.stringify(spans), ...derive(spans), u.id]); await log(c, u, 'handover', r.auto, { spans: r.spans }); } return rows.length; });
      return { ...(await DO.users()), n }; }
  };

  // نقطة الدخول الوحيدة
  return async function run(body, ctx) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.action !== 'string' || !Object.hasOwn(SHAPES, body.action)) throw new Refuse(400, 'bad', 'طلب غير معروف.');
    const { action, ...b } = body, user = ['login', 'setup', 'logout'].includes(action) ? null : await userOf(ctx.token), need = NEEDS[action];
    if (need) { if (!user) throw new Refuse(401, 'signin', 'انتهت الجلسة. ادخل برمزك من جديد.'); if (need === 'office' ? !['manager', 'admin'].includes(user.role) : user.role !== need) throw new Refuse(403, 'role', 'هذه الصفحة ليست ضمن صلاحيتك.'); }
    if (!fits(b, SHAPES[action])) throw new Refuse(400, 'fields', 'في الطلب حقل غير مسموح أو قيمة غير صحيحة.');
    return DO[action](b, { ...ctx, user });
  };
}
