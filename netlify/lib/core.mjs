// منطق الخادم كله: الدخول، والصلاحيات، والقضايا. يستقبل pool فيُختبر محلياً كما يعمل على الخادم.
// كل طلب: POST بجسم JSON فيه action وحقولها. أي حقل خارج القائمة يُرفض الطلب كله بسببه، ومنه الأسماء.
import { createHash, randomBytes, randomInt, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import K from '../../statistics/calc.js';
import CFG from '../../statistics/config.js';
import { demo, bulk } from './demo.mjs';
import { okEndpoint, okKey } from './push.mjs';

const scrypt = promisify(_scrypt);
// الدخول يفتح النماذج 7 أيام، والإحصائية 12 ساعة أو إلى أن تمضي 3 ساعات بلا عمل
const DAYS = 7, HOURS = 12, IDLE = 3;
// 5 محاولات ثم قفل 15 دقيقة، و20 في اليوم ثم قفل يوم كامل: فلا يُخمَّن رقم من 6 أرقام. والعدّ لكل رمز مستخدم مهما تغير الجهاز
const TRIES = 5, LOCK = 15, DAY_TRIES = 20, DAY = 1440, IP_TRIES = 40;
const PREFIX = { agent: 'PRS', manager: 'MGR', deputy: 'DEP', admin: 'ADM', forms: 'SEC' };
export const COOKIE = 'nnh_in';
export class Refuse extends Error { constructor(status, code, msg, more) { super(msg); Object.assign(this, { status, code, more }); } }
const no = (msg, more) => new Refuse(422, 'invalid', msg, more);
const sha = s => createHash('sha256').update(s).digest('hex');
const hashCode = async (code, salt) => (await scrypt(code, salt, 32)).toString('hex');
const latin = s => s.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x));
const codeKey = s => latin(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
// الأرقام السهلة: أقل من 3 أرقام مختلفة، أو متتالية صعودًا أو نزولًا، أو مقطع مكرر
export const easy = p => new Set(p).size < 3 || [1, 9].some(d => [...p].every((c, i) => !i || (+c - +p[i - 1] + 10) % 10 === d)) || p.slice(0, 3) === p.slice(3) || (p.slice(0, 2) === p.slice(2, 4) && p.slice(2, 4) === p.slice(4)) || /^(..)(..)(..)$/.exec(p).slice(1).every(x => x[0] === x[1]);
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

// ---------- فحص الحقول ----------
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);               // تاريخ الكويت
// كل بنود القوائم، المخفي معها حتى لا تُرفض قضية استعملته. تُقرأ من القاعدة مع كل طلب يحتاجها، وقبل فحص حقوله مباشرة
let ALL = CFG.ALL;
const V = {
  list: v => Object.hasOwn(CFG.LISTS, v),
  item: v => typeof v === 'string' && v.length <= 200,
  id: v => Number.isInteger(v) && v > 0 && v < 2 ** 31,
  ver: v => Number.isInteger(v) && v > 0 && v < 2 ** 31,
  bool: v => typeof v === 'boolean',
  end: okEndpoint, end0: v => v === '' || okEndpoint(v), p256dh: v => okKey(v, 65), auth: v => okKey(v, 16), device: v => ['iphone', 'android', 'pc'].includes(v),
  auto: v => typeof v === 'string' && /^\d{9}$/.test(v),
  hasr: v => typeof v === 'string' && /^(19|20)\d\d\/[1-9]\d{0,5}$/.test(v),
  main: v => v === '' || V.hasr(v),
  month: v => typeof v === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(v),
  date: v => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
  // أرقام فقط، أو «123/2026 جنح الجابرية»: النوع والمنطقة من القائمتين وحدهما، فلا يُكتب فيها اسم
  police: v => { if (typeof v !== 'string' || v.length > 50) return false; return /^[\d\/ -]*$/.test(v) ? v.length <= 30 : !!CFG.pol(v, ALL); },
  type: v => v === 'w' || v === 's',
  src: v => Object.hasOwn(CFG.sources, v),
  crime: v => ALL.crime.includes(v),
  kind: v => ALL.disp.includes(v),
  act: v => ALL.acts.includes(v),
  why: v => ALL.whys.includes(v),
  role: v => Object.hasOwn(PREFIX, v),
  name: v => typeof v === 'string' && v.trim().length >= 2 && v.length <= 80,
  sec: v => typeof v === 'string' && v.length <= 80,
  code: v => typeof v === 'string' && v.length <= 30,
  pin: v => typeof v === 'string' && v.length <= 12,
  key: v => typeof v === 'string' && v.length <= 200
};
const list = (shape, max) => v => Array.isArray(v) && v.length > 0 && v.length <= max && v.every(x => typeof shape === 'function' ? shape(x) : fits(x, shape));
function fits(o, shape) { if (!o || typeof o !== 'object' || Array.isArray(o)) return false; const k = Object.keys(o); return k.length === Object.keys(shape).length && k.every(x => Object.hasOwn(shape, x) && shape[x](o[x])); }
// رقم الحصر في الرسائل كما يُكتب في النيابة: الرقم ثم السنة
const hs = CFG.hz;
const items = list({ id: V.auto, v: V.ver }, 200);
const SHAPES = {
  setup: { key: V.key, name: V.name }, login: { code: V.code, pin: V.pin }, secret: { old: V.pin, pin: V.pin }, logout: {}, me: {}, demo: {},
  load: { month: V.month }, submit: { month: V.month }, unsubmit: { month: V.month }, office: { month: V.month },
  add: { type: V.type, crime: V.crime, fam: V.bool, src: V.src, arrived: V.date, disp: v => v === null || fits(v, { kind: V.kind, on: V.date, main: V.main }), rows: list({ id: V.auto, hasr: V.hasr, police: V.police }, 200) },
  disp: { items, kind: V.kind, on: V.date, main: V.main }, undisp: { items },
  move: { items, to: V.id, on: V.date }, unmove: { items },
  why: { items, act: V.act, actOn: V.date, why: V.why },
  edit: { id: V.auto, v: V.ver, hasr: V.hasr, crime: V.crime, police: V.police, fam: V.bool, arrived: V.date },
  remove: { id: V.auto, v: V.ver },
  notes: { endpoint: V.end0 }, push_on: { endpoint: V.end, p256dh: V.p256dh, auth: V.auth, device: V.device }, push_off: { endpoint: V.end }, push_test: { endpoint: V.end }, push_prefs: { approved: V.bool, complete: V.bool, changed: V.bool, late: V.bool, locked: V.bool },
  users: {}, bulk: {}, user_add: { name: V.name, sec: V.sec, role: V.role, code: V.code }, user_edit: { id: V.id, code: V.code, name: V.name, sec: V.sec, role: V.role, active: V.bool },
  agent: { id: V.id, month: V.month }, bayans: { month: V.month },
  lists: {}, list_add: { list: V.list, val: V.item, common: V.bool }, list_set: { list: V.list, val: V.item, hidden: V.bool, common: V.bool },
  user_code: { id: V.id }, user_unlock: { id: V.id }, log: {}, user_order: { ids: list(V.id, 300) }, handover: { from: V.id, to: V.id, on: V.date }
};
const READS = new Set(['add', 'disp', 'why', 'edit']);
const NEEDS = { load: 'agent', submit: 'agent', unsubmit: 'agent', add: 'agent', disp: 'agent', undisp: 'agent', move: 'agent', unmove: 'agent', why: 'agent', edit: 'agent', remove: 'agent',
  notes: 'office', push_on: 'office', push_off: 'office', push_test: 'office', push_prefs: 'office',
  office: 'office', agent: 'office', bayans: 'office', lists: 'admin', list_add: 'admin', list_set: 'admin', users: 'admin', bulk: 'admin', user_add: 'admin', user_edit: 'admin', user_code: 'admin', user_unlock: 'admin', log: 'admin', user_order: 'admin', handover: 'admin' };

// ما يغير أرقام وكيل، فقد تختلف عما اعتمده
const MOVES = new Set(['add', 'disp', 'undisp', 'move', 'unmove', 'edit', 'remove', 'handover']);

export function makeCore({ pool, setupKey = '', trial = false, notify = null }) {
  const q = (sql, a) => pool.query(sql, a).then(r => r.rows);
  async function tx(f) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await f(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }

  // ---------- الدخول ----------
  // الرقم السري المؤقت: عشوائي، ولا يفتح شيئًا حتى يغيره صاحبه
  async function newPin(pin) { if (!pin) do pin = String(randomInt(0, 1e6)).padStart(6, '0'); while (easy(pin)); const salt = randomBytes(16).toString('hex'); return { pin, salt, hash: await hashCode(pin, salt) }; }
  // تُحجز المحاولة قبل التحقق، فلا تنفع المحاولات المتزامنة في تجاوز الحد
  async function attempt(key, max, mins, msg) {
    const [r] = await q(`INSERT INTO st_tries (key, n, until) VALUES ($1, 1, now() + $2 * interval '1 minute')
      ON CONFLICT (key) DO UPDATE SET n = CASE WHEN st_tries.until < now() THEN 1 ELSE st_tries.n + 1 END,
        until = CASE WHEN st_tries.until < now() OR st_tries.n < $3 THEN now() + $2 * interval '1 minute' ELSE st_tries.until END RETURNING n`, [key, mins, max]);
    if (r.n > max) throw new Refuse(429, 'locked', msg || 'محاولات كثيرة. انتظر ' + LOCK + ' دقيقة ثم أعد المحاولة.'); return r.n;
  }
  const uKeys = code => { const k = sha('c:' + codeKey(code)).slice(0, 24); return ['u:' + k, 'd:' + k]; }, lnKey = code => 'ln:' + sha('c:' + codeKey(code)).slice(0, 24);
  // القفل على رمز المستخدم نفسه، موجودًا كان أو لا، فلا يكشف القفل أي الرموز صحيح
  async function tryUser(code) { const [u, d] = uKeys(code); const a = await attempt(u, TRIES, LOCK), b = await attempt(d, DAY_TRIES, DAY, 'قُفل هذا الرمز يومًا لكثرة المحاولات. اطلب من مدير النظام رقمًا سريًا جديدًا.'); return b === DAY_TRIES ? 'day' : a === TRIES ? 'now' : ''; }
  // آخر محاولة مسموحة وكانت خاطئة: الحساب مقفل الآن، فيُخبَر مدير النظام. ولا يتكرر لحساب واحد خلال 12 ساعة ولو استمرت المحاولات، إلا إذا زاد القفل إلى يوم
  const tellLock = (ctx, u, lock) => { if (notify && lock && u && u.active) ctx.later(async () => { if (!await notify.admins()) return;
    if (lock === 'now' && !(await q("INSERT INTO st_tries (key, n, until) VALUES ($1, 1, now() + interval '12 hours') ON CONFLICT (key) DO UPDATE SET until = now() + interval '12 hours' WHERE st_tries.until < now() RETURNING 1", [lnKey(u.code)])).length) return; await notify.locked(u.id, lock === 'day'); }); };
  const clearTries = code => q('DELETE FROM st_tries WHERE key = ANY($1) OR until < now() - interval \'1 day\'', [[...uKeys(code), lnKey(code)]]);
  // فُتح الحساب قبل أن يخرج إشعاره: لا داعي له
  const opened = async (id, code) => { await clearTries(code); await q("DELETE FROM st_marks WHERE kind = 'locked' AND user_id = $1", [id]); };
  async function login({ code, pin }, ctx) {
    const k = codeKey(code), p = latin(pin).replace(/[\s-]/g, ''), ipKey = 'ip:' + sha(ctx.ip || '-').slice(0, 24);
    await attempt(ipKey, IP_TRIES, LOCK); const lock = await tryUser(k);
    const [u] = await q("SELECT * FROM st_users WHERE replace(code, '-', '') = $1", [k]);
    const ok = same(await hashCode(p, u ? u.salt : 'x'.repeat(32)), u ? u.hash : 'y'.repeat(64));
    if (!u || !ok || !u.active) { tellLock(ctx, u, lock); throw new Refuse(401, 'code', 'رمز المستخدم أو الرقم السري غير صحيح.'); }
    const token = randomBytes(32).toString('base64url');
    await clearTries(k); await q('UPDATE st_users SET last_in = now() WHERE id = $1', [u.id]); await q('UPDATE st_tries SET n = greatest(n - 1, 0) WHERE key = $1', [ipKey]);
    await q('DELETE FROM st_sessions WHERE expires_at < now()'); await q(`INSERT INTO st_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 day')`, [sha(token), u.id, DAYS]);
    return Object.assign(await me({ ...u, fresh: true, until: new Date(Date.now() + DAYS * 864e5) }), { _cookie: token });
  }
  // تغيير الرقم السري: أول دخول بلا الرقم القديم لأنه دخل به الآن، وبعده لا بد منه
  async function secret({ old, pin }, ctx) { const { user: u, token } = ctx;
    if (!u) throw new Refuse(401, 'signin', 'انتهت مدة الدخول. ادخل من جديد.');
    if (!u.must) { const lock = await tryUser(u.code); if (!same(await hashCode(latin(old), u.salt), u.hash)) { tellLock(ctx, u, lock); throw new Refuse(422, 'old', 'الرقم السري الحالي غير صحيح.'); } await clearTries(u.code); }
    const p = latin(pin); if (!/^\d{6}$/.test(p)) throw no('الرقم السري 6 أرقام.'); if (easy(p)) throw no('هذا الرقم سهل التخمين. اختر أرقامًا غير متتالية ولا مكررة.');
    if (same(await hashCode(p, u.salt), u.hash)) throw no('اختر رقمًا يختلف عن الرقم الحالي.');
    const s = await newPin(p); await q('UPDATE st_users SET salt = $2, hash = $3, must = false WHERE id = $1', [u.id, s.salt, s.hash]);
    await q('DELETE FROM st_sessions WHERE user_id = $1 AND token_hash <> $2', [u.id, sha(token)]); await q('DELETE FROM st_push WHERE user_id = $1 AND session <> $2', [u.id, sha(token)]); return me({ ...u, must: false });
  }
  async function userOf(token) {
    if (!token || !/^[\w-]{43}$/.test(token)) return null;
    const [u] = await q(`SELECT u.*, s.expires_at AS until, s.seen_at < now() - interval '5 minutes' AS old, s.created_at > now() - $2 * interval '1 hour' AND s.seen_at > now() - $3 * interval '1 hour' AS fresh
      FROM st_sessions s JOIN st_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active`, [sha(token), HOURS, IDLE]);
    return u || null;
  }
  const listRows = (c = pool) => c.query('SELECT list, val, hidden, common FROM st_lists ORDER BY ord').then(r => r.rows);
  const agents = () => q(`SELECT id, name, sec, active FROM st_users WHERE role = 'agent' ORDER BY ord, id`);
  async function me(u) { return { user: { id: u.id, name: u.name, sec: u.sec, role: u.role, code: u.code, must: u.must }, fresh: !!u.fresh, until: +new Date(u.until), agents: u.role === 'agent' ? (await agents()).map(a => ({ id: a.id, name: a.name, active: a.active })) : [], today: today(), trial }; }
  // أول حساب لمدير النظام: لمن معه مفتاح التهيئة الذي وضعه صاحب الموقع في Netlify، ومرة واحدة. بلا مفتاح لا يُنشأ أي حساب
  async function setup({ key, name }, ctx) {
    await attempt('setup:' + sha(ctx.ip || '-').slice(0, 24), TRIES, LOCK);
    if (setupKey.length < 12 || !same(sha(key), sha(setupKey))) throw new Refuse(401, 'code', 'مفتاح التهيئة غير صحيح.');
    const s = await newPin();
    return tx(async c => { await c.query('LOCK TABLE st_users IN EXCLUSIVE MODE'); if ((await c.query('SELECT 1 FROM st_users LIMIT 1')).rowCount) throw new Refuse(409, 'done', 'التهيئة تمت من قبل.');
      await c.query("INSERT INTO st_users (name, role, ord, code, salt, hash) VALUES ($1, 'admin', 0, 'ADM-01', $2, $3)", [name.trim(), s.salt, s.hash]); return { code: 'ADM-01', pin: s.pin }; });
  }
  // الرمز التالي في صفه: PRS-01 ثم PRS-02. ويجوز لمدير النظام أن يكتب رمزًا غيره، كالرمز المستعمل في تتبع الملفات
  const nextCode = async (c, role) => { const p = PREFIX[role], { rows: [x] } = await c.query(`SELECT coalesce(max(substr(code, 5)::int), 0) + 1 AS n FROM st_users WHERE code ~ ('^' || $1 || '-[0-9]{1,4}$')`, [p]); return p + '-' + String(x.n).padStart(2, '0'); };
  const askCode = v => { const k = latin(v).trim().toUpperCase().replace(/\s+/g, '-'); if (!/^[A-Z0-9][A-Z0-9-]{1,11}$/.test(k) || codeKey(k).length < 2) throw no('رمز المستخدم حروف إنجليزية وأرقام، مثل PRS-05.'); return k; };
  const codeTaken = e => { if (e.code === '23505') throw no('رمز المستخدم مستعمل. اختر رمزًا آخر.'); throw e; };

  // ---------- القضايا ----------
  const COLS = 'auto, hasr, police, crime, fam, spans, holder, people, version';
  // ما يراه الوكيل: المراحل التي مرت عليه، وإلى حد خروج القضية من عنده فقط
  function view(r, uid) {
    const spans = [];
    for (const s of r.spans) { const mv = s.moves || [], at = [s.agent, ...mv.map(v => v.to)]; const i = at.lastIndexOf(uid); if (i < 0) continue;
      spans.push(i === at.length - 1 ? s : { ...s, moves: mv.slice(0, i + 1), disp: null, act: '', actOn: '', why: '' }); }
    const mine = r.holder === uid; if (!spans.length) return null;
    return { id: r.auto, hasr: r.hasr, police: r.police, crime: r.crime, fam: r.fam, spans, v: mine ? r.version : 0, mine };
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
  const checkOn = (n, s, on) => { if (on > today()) throw no('التاريخ بعد اليوم.'); if (on < s.arrived || (s.moves || []).some(v => v.on > on)) throw no('التاريخ يسبق ورود القضية أو نقلها: ' + hs(n.hasr)); };
  const mustOpen = (n, s) => { if (s.disp) throw no('القضية ' + hs(n.hasr) + ' متصرف فيها.'); };
  const dispOf = d => { if ((d.kind === CFG.JOIN) !== (d.main !== '')) throw no(d.main ? 'رقم القضية الأصلية للضم فقط.' : 'اكتب رقم حصر القضية الأصلية.'); return { kind: d.kind, on: d.on, main: d.main }; };
  const target = async to => { const [t] = await q(`SELECT id, name FROM st_users WHERE id = $1 AND role = 'agent' AND active`, [to]); if (!t) throw no('اختر وكيلًا من القائمة.'); return t; };
  const subsOf = async (uid, month) => (await q('SELECT month, fig, at FROM st_subs WHERE user_id = $1 AND month = $2', [uid, month]))[0] || null;
  const mineRows = (uid, month) => { const a = month.slice(0, 4) + '-01-01', b = K.range(K.shift(month, -1)).s; return q(`SELECT ${COLS} FROM st_cases WHERE people @> ARRAY[$1]::int[] AND first_on <= $2 AND (is_open OR last_disp >= $3)`, [uid, K.range(month).e, a < b ? a : b]); };

  const DO = {
    setup, login, secret,
    // نسخة المعاينة فقط: مستخدمون وقضايا وهمية برموز عشوائية تظهر مرة واحدة. لا تعمل في الموقع الأصلي، ولا بعد وجود أي مستخدم.
    async demo() { if (!trial) throw new Refuse(403, 'role', 'هذه التهيئة لنسخة المعاينة فقط.'); const d = demo(CFG), us = []; for (const u of d.users) us.push({ ...u, s: await newPin() });
      return tx(async c => { await c.query('LOCK TABLE st_users IN EXCLUSIVE MODE'); if ((await c.query('SELECT 1 FROM st_users LIMIT 1')).rowCount) throw new Refuse(409, 'done', 'التهيئة تمت من قبل.');
        const ids = {}, codes = []; for (const [i, u] of us.entries()) { const code = await nextCode(c, u.role), { rows: [x] } = await c.query('INSERT INTO st_users (name, sec, role, ord, code, salt, hash) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id', [u.name, u.sec, u.role, i, code, u.s.salt, u.s.hash]); ids[u.key] = x.id; codes.push({ name: u.name, role: u.role, code, pin: u.s.pin }); }
        return { codes, n: await insertMany(c, d.cases(ids)) }; }); },
    // المعاينة فقط: 24 وكيلاً ونحو 4300 قضية وهمية في ثلاثة أشهر، لقياس السرعة بحجم النيابة الفعلي
    async bulk(_, { user: u }) { if (!trial) throw new Refuse(403, 'role', 'هذه البيانات لنسخة المعاينة فقط.'); if ((await q("SELECT 1 FROM st_users WHERE name = 'وكيل تجريبي 30'")).length) throw new Refuse(409, 'done', 'أُضيفت من قبل.');
      const s = await newPin(); return tx(async c => { const { rows } = await c.query("INSERT INTO st_users (name, sec, role, ord, code, salt, hash) SELECT 'وكيل تجريبي ' || n, 'أمين سر تجريبي ' || n, 'agent', 100 + n, 'BLK-' || n, $1, $2 FROM generate_series(7, 30) n RETURNING id", [s.salt, s.hash]); return { n: await insertMany(c, bulk(CFG, rows.map(x => x.id))) }; }); },
    async logout(_, ctx) { if (ctx.token) { await q('DELETE FROM st_push WHERE session = $1', [sha(ctx.token)]); await q('DELETE FROM st_sessions WHERE token_hash = $1', [sha(ctx.token)]); } return { _cookie: '' }; },
    async me(_, ctx) { if (!ctx.user) return { user: null, trial, first: !(await q('SELECT 1 FROM st_users LIMIT 1')).length }; return me(ctx.user); },
    async load({ month }, { user: u }) { const [rows, sub, ag, lists] = await Promise.all([mineRows(u.id, month), subsOf(u.id, month), agents(), listRows()]); return { month, lists, cases: rows.map(r => view(r, u.id)).filter(Boolean), sub, agents: ag.map(a => ({ id: a.id, name: a.name, active: a.active })), today: today() }; },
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
          if (!l.disp) { bad('الرقم الآلي مسجل، والقضية عند ' + w + ' (' + hs(x.hasr) + ').'); continue; }
          if (b.type !== 's') { bad('الرقم الآلي مسجل، وتصرف فيها ' + w + ' (' + hs(x.hasr) + '). إن عادت للاستيفاء فاختر «استيفاء».'); continue; }
          if (x.hasr !== r.hasr) { bad('الرقم الآلي مسجل لقضية أخرى رقمها ' + hs(x.hasr) + '. راجع الرقمين.'); continue; }
          if (b.arrived < l.disp.on) { bad('تاريخ الورود يسبق التصرف السابق في ' + l.disp.on.replaceAll('-', '/') + '.'); continue; }
          const spans = [...x.spans, span], up = await c.query(`UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1 RETURNING ${COLS}`, [r.id, JSON.stringify(spans), ...derive(spans), u.id]);
          await log(c, u, 'return', r.id, { spans: x.spans }); cases.push(view(up.rows[0], u.id)); results.push({ id: r.id, st: 'back' }); }
        return { results, cases }; });
    },
    disp: (b, { user: u }) => { const d = dispOf(b); return change(u, b.items, 'disp', (n, s) => { mustOpen(n, s); checkOn(n, s, d.on); if (d.main === n.hasr) throw no('لا تُضم القضية إلى نفسها.'); s.disp = d; }); },
    undisp: (b, { user: u }) => change(u, b.items, 'undisp', (n, s) => { if (!s.disp) throw no('القضية ' + hs(n.hasr) + ' باقية.'); s.disp = null; }),
    async move(b, { user: u }) { await target(b.to); if (b.to === u.id) throw no('القضية عندك.'); return change(u, b.items, 'move', (n, s) => { mustOpen(n, s); checkOn(n, s, b.on); s.moves.push({ from: u.id, to: b.to, on: b.on }); }); },
    // التراجع عن آخر نقل، ما دام المستلم لم يغير شيئاً (رقم النسخة يضمن ذلك)
    unmove: (b, ctx, u = ctx.user) => change(u, b.items, 'unmove', (n, s, r) => { const l = (s.moves || []).at(-1); if (!l || l.from !== u.id || s.disp) throw new Refuse(403, 'notyours', 'لا يمكن التراجع عن هذا النقل.'); (ctx.touch ||= []).push(l.to); s.moves.pop(); }, { left: true }),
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
    async submit({ month }, ctx) { const u = ctx.user; const cs = (await mineRows(u.id, month)).map(r => view(r, u.id)).filter(Boolean), fig = K.figKey(K.items(cs, month), u.id);
      await q('INSERT INTO st_subs (user_id, month, fig) VALUES ($1, $2, $3) ON CONFLICT (user_id, month) DO UPDATE SET fig = $3, at = now(), chg = NULL', [u.id, month, fig]); if (notify) ctx.later(() => notify.approved(u.id, month)); return { sub: await subsOf(u.id, month) }; },
    async unsubmit({ month }, { user: u }) { await q('DELETE FROM st_subs WHERE user_id = $1 AND month = $2', [u.id, month]); return { sub: null }; },
    async office({ month }) {
      const [rows, ag, subs] = await Promise.all([q(`SELECT auto AS id, spans FROM st_cases WHERE first_on <= $1 AND (is_open OR last_disp >= $2)`, [K.range(month).e, K.range(K.shift(month, -2)).s]), agents(), q('SELECT user_id, fig, at FROM st_subs WHERE month = $1', [month])]);
      const r = K.report(rows, month, ag.map(a => a.id)), list = ag.filter(a => a.active || r.rows[a.id].w.G || r.rows[a.id].s.G); return { report: r, agents: list.map(a => ({ id: a.id, name: a.name, active: a.active })), subs }; },

    // إحصائية وكيل كما هي عنده، للمدير: للقراءة فقط. لا أسماء ولا توقيع في الخادم أصلًا
    async agent({ id, month }) {
      const [[a], rows, sub] = await Promise.all([q("SELECT id, name, sec, active FROM st_users WHERE id = $1 AND role = 'agent'", [id]), mineRows(id, month), subsOf(id, month)]); if (!a) throw no('الوكيل غير موجود.');
      return { month, agent: a, sub, cases: rows.map(r => view(r, id)).filter(Boolean).map(({ id, hasr, police, crime, fam, spans }) => ({ id, hasr, police, crime, fam, spans })) }; },
    // صفحة البيان لكل الوكلاء: أرقام فقط. قراءة واحدة عند طلب الملف، لا عند فتح الشاشة
    async bayans({ month }) {
      const a = month.slice(0, 4) + '-01-01', [rows, ag] = await Promise.all([q('SELECT spans FROM st_cases WHERE first_on <= $1 AND (is_open OR last_disp >= $2)', [K.range(month).e, a]), q("SELECT id, name, sec, active FROM st_users WHERE role = 'agent' ORDER BY ord, id")]);
      const r = K.bayans(rows, month, ag.map(x => x.id)); return { month, agents: ag.filter(x => x.active || r[x.id].f.w.G || r[x.id].f.s.G).map(({ id, name, sec }) => ({ id, name, sec, ...r[id] })) }; },

    // ---------- القوائم ----------
    lists: async () => ({ lists: await listRows() }),
    async list_add(b, { user: u }) { const v = latin(b.val).normalize('NFC').trim().replace(/\s+/g, ' '), e = CFG.badItem(b.list, v); if (e) throw no(e);
      return tx(async c => { await c.query('LOCK TABLE st_lists IN SHARE ROW EXCLUSIVE MODE'); const F = CFG.full(await listRows(c))[b.list], was = F.find(x => CFG.key(x.v) === CFG.key(v));
        if (was) throw no(was.hidden ? '«' + was.v + '» موجود ومخفي. أظهره بدل إضافته.' : '«' + was.v + '» موجود في القائمة.'); if (F.filter(x => x.added).length >= 200) throw no('بلغت الإضافات حدها في هذه القائمة.');
        await c.query('INSERT INTO st_lists (list, val, common, by) VALUES ($1, $2, $3, $4)', [b.list, v, b.list === 'crime' ? b.common : null, u.id]); await log(c, u, 'list_add', null, { list: b.list, name: v }); return { lists: await listRows(c), val: v }; }); },
    // إخفاء أو إظهار، ومكان التهمة. البند المخفي يبقى في قضاياه
    async list_set(b, { user: u }) {
      return tx(async c => { await c.query('LOCK TABLE st_lists IN SHARE ROW EXCLUSIVE MODE'); const F = CFG.full(await listRows(c))[b.list], o = F.find(x => x.v === b.val); if (!o) throw no('البند غير موجود.');
        if (b.hidden && CFG.FIXED.includes(b.val)) throw no('هذا البند يعتمد عليه البرنامج، فلا يُخفى.'); if (b.hidden && !F.some(x => x.v !== b.val && !x.hidden)) throw no('لا تُخفى كل بنود القائمة.'); if (b.common && (b.list !== 'crime' || b.val === CFG.OTHER)) throw no('هذا البند لا يُنقل.');
        await c.query('INSERT INTO st_lists (list, val, hidden, common, by) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (list, val) DO UPDATE SET hidden = $3, common = $4, by = $5, at = now()', [b.list, b.val, b.hidden, b.list === 'crime' ? b.common : null, u.id]);
        if (b.hidden !== o.hidden) await log(c, u, b.hidden ? 'list_hide' : 'list_show', null, { list: b.list, name: b.val }); if (b.list === 'crime' && b.common !== o.common) await log(c, u, b.common ? 'list_up' : 'list_down', null, { list: b.list, name: b.val }); return { lists: await listRows(c) }; }); },

    // ---------- الإشعارات ----------
    async notes({ endpoint }, ctx) { const u = ctx.user, [[f], notes, devs, key] = await Promise.all([q('SELECT approved, complete, changed, late, locked FROM st_push_prefs WHERE user_id = $1', [u.id]), q('SELECT kind, month, title, body, at FROM st_notes WHERE kind <> $1 ORDER BY id DESC LIMIT 20', [u.role === 'admin' ? '' : 'locked']), q('SELECT endpoint = $2 AS here, session = $3 AS now FROM st_push WHERE user_id = $1', [u.id, endpoint, sha(ctx.token)]), notify ? notify.pub() : '']);
      return { key, on: devs.some(d => d.here), devices: devs.length, prefs: f || { approved: true, complete: true, changed: true, late: true, locked: true }, notes }; },
    async push_on(b, ctx) { const u = ctx.user; if (!notify) throw no('الإشعارات غير متاحة في هذه النسخة.');
      await q('INSERT INTO st_push (user_id, endpoint, p256dh, auth, device, session) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (endpoint, user_id) DO UPDATE SET p256dh = $3, auth = $4, device = $5, session = $6, at = now()', [u.id, b.endpoint, b.p256dh, b.auth, b.device, sha(ctx.token)]);
      await q('DELETE FROM st_push WHERE user_id = $1 AND id NOT IN (SELECT id FROM st_push WHERE user_id = $1 ORDER BY at DESC LIMIT 6)', [u.id]); return { on: true }; },
    async push_off({ endpoint }, { user: u }) { await q('DELETE FROM st_push WHERE user_id = $1 AND endpoint = $2', [u.id, endpoint]); return { on: false }; },
    async push_test({ endpoint }, { user: u }) { await attempt('pt:' + u.id, 10, 10, 'أُرسلت إشعارات تجريبية كثيرة. انتظر 10 دقائق.'); const [s] = await q('SELECT id, endpoint, p256dh, auth FROM st_push WHERE user_id = $1 AND endpoint = $2', [u.id, endpoint]); if (!s) throw new Refuse(409, 'nopush', 'الإشعارات متوقفة على هذا الجهاز. فعّلها أولًا.');
      const r = await notify.test(s); if (r === 'dead') { await q('DELETE FROM st_push WHERE id = $1', [s.id]); throw new Refuse(409, 'nopush', 'انتهى تسجيل هذا الجهاز. فعّل الإشعارات من جديد.'); } if (r !== 'ok') { console.warn('push test', r); throw new Refuse(502, 'push', 'لم تستلم خدمة الإشعارات الرسالة. أعد المحاولة بعد قليل.'); } return { sent: true }; },
    async push_prefs(b, { user: u }) { await q('INSERT INTO st_push_prefs (user_id, approved, complete, changed, late, locked) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (user_id) DO UPDATE SET approved = $2, complete = $3, changed = $4, late = $5, locked = $6', [u.id, b.approved, b.complete, b.changed, b.late, b.locked]); return { prefs: b }; },

    // ---------- إدارة المستخدمين ----------
    async users() {
      const [us, tr] = await Promise.all([q(`SELECT u.id, u.code, u.must, u.last_in, u.name, u.sec, u.role, u.active, (SELECT count(*)::int FROM st_cases c WHERE c.holder = u.id AND c.is_open) AS open FROM st_users u ORDER BY (role <> 'agent') DESC, ord, id`),
        q("SELECT key FROM st_tries WHERE until > now() AND ((key LIKE 'u:%' AND n >= $1) OR (key LIKE 'd:%' AND n >= $2))", [TRIES, DAY_TRIES])]), L = new Set(tr.map(x => x.key));
      return { users: us.map(u => ({ ...u, locked: uKeys(u.code).some(k => L.has(k)) })) }; },
    async user_add(b, { user: u }) { const s = await newPin(), r = await tx(async c => { await c.query('LOCK TABLE st_users IN SHARE ROW EXCLUSIVE MODE'); const code = b.code.trim() ? askCode(b.code) : await nextCode(c, b.role);
        const { rows: [x] } = await c.query(`INSERT INTO st_users (name, sec, role, ord, code, salt, hash) VALUES ($1, $2, $3, (SELECT coalesce(max(ord), 0) + 1 FROM st_users), $4, $5, $6) RETURNING id, code`, [b.name.trim(), b.sec.trim(), b.role, code, s.salt, s.hash]);
        await log(c, u, 'user_add', null, { id: x.id, code, name: b.name.trim(), role: b.role }); return x; }).catch(codeTaken);
      return { ...(await DO.users()), code: r.code, pin: s.pin, id: r.id }; },
    // كل تعديل على المستخدمين يمر من قفل واحد، فلا يوقف مديران بعضهما في اللحظة نفسها ولا يبقى النظام بلا مدير
    async user_edit(b, { user: u }) { const code = askCode(b.code);
      await tx(async c => { await c.query('LOCK TABLE st_users IN SHARE ROW EXCLUSIVE MODE'); const { rows: [me] } = await c.query("SELECT 1 FROM st_users WHERE id = $1 AND active AND role = 'admin'", [u.id]); if (!me) throw new Refuse(403, 'role', 'هذه الصفحة ليست ضمن صلاحيتك.');
        const { rows: [o] } = await c.query('SELECT id, code, name, sec, role, active FROM st_users WHERE id = $1', [b.id]); if (!o) throw no('المستخدم غير موجود.');
        if (b.id === u.id && (b.role !== 'admin' || !b.active)) throw no('لا توقف حسابك ولا تغير صلاحيتك بنفسك.');
        if (o.role === 'admin' && o.active && (b.role !== 'admin' || !b.active) && !(await c.query("SELECT 1 FROM st_users WHERE role = 'admin' AND active AND id <> $1 LIMIT 1", [b.id])).rowCount) throw no('هذا آخر مدير للنظام، فلا يُوقف ولا تتغير صلاحيته.');
        if (o.role !== b.role && (o.role === 'agent' || b.role === 'agent') && (await c.query('SELECT 1 FROM st_cases WHERE people @> ARRAY[$1]::int[] LIMIT 1', [b.id])).rowCount) throw no('له قضايا مسجلة، فلا تتغير صلاحيته. أوقف حسابه وأضف له حسابًا جديدًا.');
        await c.query('UPDATE st_users SET name = $2, sec = $3, role = $4, active = $5, code = $6 WHERE id = $1', [b.id, b.name.trim(), b.sec.trim(), b.role, b.active, code]);
        if (!b.active || o.role !== b.role) { await c.query('DELETE FROM st_sessions WHERE user_id = $1', [b.id]); await c.query('DELETE FROM st_push WHERE user_id = $1', [b.id]); } await log(c, u, o.active && !b.active ? 'user_stop' : !o.active && b.active ? 'user_start' : 'user_edit', null, o); }).catch(codeTaken);
      return DO.users(); },
    async user_code(b, { user: u }) { const s = await newPin(), r = await tx(async c => { const { rows: [x] } = await c.query('UPDATE st_users SET salt = $2, hash = $3, must = true WHERE id = $1 RETURNING code', [b.id, s.salt, s.hash]); if (!x) throw no('المستخدم غير موجود.'); await c.query('DELETE FROM st_sessions WHERE user_id = $1', [b.id]); await c.query('DELETE FROM st_push WHERE user_id = $1', [b.id]); await log(c, u, 'user_code', null, { id: b.id, code: x.code }); return x; }); await opened(b.id, r.code); return { ...(await DO.users()), code: r.code, pin: s.pin, id: b.id }; },
    async user_unlock(b, { user: u }) { const [x] = await q('SELECT code FROM st_users WHERE id = $1', [b.id]); if (!x) throw no('المستخدم غير موجود.'); await opened(b.id, x.code); await log(pool, u, 'user_unlock', null, { id: b.id, code: x.code }); return DO.users(); },
    async user_order({ ids }, { user: u }) { await tx(async c => { await c.query('UPDATE st_users u SET ord = x.n FROM unnest($1::int[]) WITH ORDINALITY AS x (id, n) WHERE u.id = x.id AND u.role = \'agent\'', [ids]); await log(c, u, 'user_order', null, { ids }); }); return DO.users(); },
    // سجل الإدارة: من غيّر حسابًا ومتى. لا أرقام سرية فيه
    log: async () => ({ log: await q("SELECT l.at, l.action, a.name AS by, coalesce(t.name, l.before->>'name', '') AS who, coalesce(l.before->>'code', '') AS code FROM st_log l LEFT JOIN st_users a ON a.id = l.user_id LEFT JOIN st_users t ON t.id = (l.before->>'id')::int WHERE l.action LIKE 'user\\_%' OR l.action LIKE 'list\\_%' OR l.action = 'admin_handover' ORDER BY l.id DESC LIMIT 60") }),
    async handover(b, { user: u }) { await target(b.to); if (b.to === b.from) throw no('اختر وكيلًا آخر.'); if (b.on > today()) throw no('التاريخ بعد اليوم.');
      const n = await tx(async c => { const { rows } = await c.query(`SELECT ${COLS} FROM st_cases WHERE holder = $1 AND is_open ORDER BY auto FOR UPDATE`, [b.from]);
        for (const r of rows) { const spans = structuredClone(r.spans), s = spans[spans.length - 1]; checkOn(r, s, b.on); s.moves.push({ from: b.from, to: b.to, on: b.on });
          await c.query('UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1', [r.auto, JSON.stringify(spans), ...derive(spans), u.id]); await log(c, u, 'handover', r.auto, { spans: r.spans }); } if (rows.length) await log(c, u, 'admin_handover', null, { id: b.from, to: b.to, n: rows.length }); return rows.length; });
      return { ...(await DO.users()), n }; }
  };

  // نقطة الدخول الوحيدة
  async function run(body, ctx) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.action !== 'string' || !Object.hasOwn(SHAPES, body.action)) throw new Refuse(400, 'bad', 'طلب غير معروف.');
    const { action, ...b } = body, user = ['login', 'setup', 'logout'].includes(action) ? null : await userOf(ctx.token), need = NEEDS[action];
    if (need) {
      if (!user) throw new Refuse(401, 'signin', 'انتهت مدة الدخول. ادخل من جديد.');
      if (user.must) throw new Refuse(403, 'change', 'غيّر الرقم السري المؤقت أولًا.');
      if (!user.fresh) throw new Refuse(401, 'again', 'مضت مدة على دخولك. ادخل من جديد لفتح الإحصائية.');
      if (need === 'office' ? !['manager', 'deputy', 'admin'].includes(user.role) : user.role !== need) throw new Refuse(403, 'role', 'هذه الصفحة ليست ضمن صلاحيتك.');
      if (user.old) await q('UPDATE st_sessions SET seen_at = now() WHERE token_hash = $1', [sha(ctx.token)]);
    }
    if (READS.has(action)) { const rows = await listRows(); ALL = CFG.merge(rows).ALL; }      // لا انتظار بين هذا السطر والفحص
    if (!fits(b, SHAPES[action])) throw new Refuse(400, 'fields', 'في الطلب حقل غير مسموح أو قيمة غير صحيحة.');
    // ما بعد الرد: لا ينتظره المستخدم، ولا يفشل الحفظ بسببه
    const later = f => { const p = Promise.resolve().then(f).catch(e => console.error('later', e.message)); if (ctx.waitUntil) ctx.waitUntil(p); }, c = { ...ctx, user, later }, r = await DO[action](b, c);
    if (notify && MOVES.has(action)) later(() => notify.touched([user.role === 'agent' ? user.id : 0, b.to, b.from, ...(c.touch || [])].filter(Boolean), async (uid, month) => (await mineRows(uid, month)).map(x => view(x, uid)).filter(Boolean)));
    return r;
  }
  return run;
}
