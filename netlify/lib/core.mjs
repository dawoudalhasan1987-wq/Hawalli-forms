// منطق الخادم كله: الدخول، والصلاحيات، والقضايا. يستقبل pool فيُختبر محلياً كما يعمل على الخادم.
// كل طلب: POST بجسم JSON فيه action وحقولها. أي حقل خارج القائمة يُرفض الطلب كله بسببه، ومنه الأسماء.
import { createHash, randomBytes, randomInt, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import K from '../../statistics/calc.js';
import CFG from '../../statistics/config.js';
import { demo, bulk } from './demo.mjs';
import { okEndpoint, okKey } from './push.mjs';
import { LATE, lateNext, lateSet } from './notify.mjs';

const scrypt = promisify(_scrypt);
// الدخول يفتح النماذج 7 أيام، والإحصائية 12 ساعة أو إلى أن تمضي 3 ساعات بلا عمل
const DAYS = 7, HOURS = 12, IDLE = 3;
// 5 محاولات ثم قفل 15 دقيقة، و20 في اليوم ثم قفل يوم كامل: فلا يُخمَّن رقم من 6 أرقام.
// والقفل على الجهاز الذي يجرب: كل جهاز سبق أن دخل منه صاحب الحساب له عدّه وحده، وكل ما سواه عدّ واحد للحساب كله.
// والجهاز الذي يجرب رموزًا كثيرة يقف بعد 15 محاولة، قبل أن يصل إلى حد العنوان المشترك في المكتب
const TRIES = 5, LOCK = 15, DAY_TRIES = 20, DAY = 1440, IP_TRIES = 40, DEV_TRIES = 15, DEVICES = 6;
// الإجراءات الحساسة تطلب الرقم السري مرة ثانية، ويبقى التأكيد 5 دقائق
const SURE = 5;
const PREFIX = { agent: 'PRS', manager: 'MGR', deputy: 'DEP', admin: 'ADM', forms: 'SEC' };
export const COOKIE = 'nnh_in', DEVICE = 'nnh_dv';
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
  id0: v => v === 0 || V.id(v),
  ver: v => Number.isInteger(v) && v > 0 && v < 2 ** 31,
  bool: v => typeof v === 'boolean',
  end: okEndpoint, end0: v => v === '' || okEndpoint(v), p256dh: v => okKey(v, 65), auth: v => okKey(v, 16), device: v => ['iphone', 'android', 'pc'].includes(v),
  auto: v => typeof v === 'string' && /^\d{9}$/.test(v), auto0: v => v === '' || V.auto(v),
  // رقم القضية كما هو في القاعدة: الآلي، أو رقم داخلي لقضية لم يُكتب رقمها الآلي بعد
  cid: v => typeof v === 'string' && /^(\d{9}|N\d{8})$/.test(v),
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
  name0: v => v === '' || V.name(v), crime0: v => v === '' || V.crime(v), date0: v => v === '' || V.date(v), fig: v => Array.isArray(v) && v.length === 4 && v.every(x => Number.isInteger(x) && x >= 0 && x < 1e5) && v[1] <= v[0] && v[3] <= v[2], prs: v => typeof v === 'string' && /^PRS-[1-9]\d{2,3}$/.test(v),
  code: v => typeof v === 'string' && v.length <= 30,
  pin: v => typeof v === 'string' && v.length <= 12,
  key: v => typeof v === 'string' && v.length <= 200,
  q: v => typeof v === 'string' && v.trim().length >= 2 && v.length <= 60,
  group: v => v === 'all' || Object.hasOwn(GROUPS, v), before: v => v === 0 || (Number.isSafeInteger(v) && v > 0), at: v => v === '' || V.date(v), hour: v => Number.isInteger(v) && v >= 0 && v <= 23,
  part: v => ['base', 'cases', 'log', 'closed'].includes(v), after: v => typeof v === 'string' && /^\d{0,18}$/.test(v)
};
// أقسام سجل الإدارة
const HOW = { copy: 'نسخ', all: 'نسخ المعلومات كاملة', share: 'مشاركة' };
const GROUPS = { in: ['in', 'out', 'in_no', 'sure_no', 'recover', 'recover_no'], users: ['user_add', 'user_edit', 'user_stop', 'user_start', 'user_code', 'user_unlock', 'user_order', 'user_can'], month: ['month_close', 'month_open', 'admin_handover', 'case_move', 'fix', 'fix_auto', 'opening', 'reset'], out: ['export', 'print_all', 'case_copy'], set: ['list_add', 'list_hide', 'list_show', 'list_up', 'list_down', 'user_gate_on', 'user_gate_off', 'set_wm', 'set_late'] };
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], mname = m => MON[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
// ما يدخل من القضية في أرقام شهر: إن اختلف بعد التعديل فالتعديل يمس ذلك الشهر
// والشهر الذي أُدخلت أرقامه مجمعة لا تدخله القضايا: المهم ألا يتغير ما بقي منه وعند من، فهو افتتاحي الشهر الذي بعده
const inMonth = (spans, m, fx) => JSON.stringify(spans ? K.items([{ spans }], m).map(x => fx ? [x.i, x.type, x.who, x.done] : [x.i, x.type, x.who, x.old, x.oldMine, x.sp.arrived, x.done ? [x.sp.disp.kind, x.sp.disp.on, x.sp.disp.main] : 0]) : []);
const shut = (months, before, after, hasr) => { const fx = m => !!months.fixed && months.fixed.has(m), m = months.find(m => inMonth(before, m, fx(m)) !== inMonth(after, m, fx(m))); if (m && fx(m)) throw new Refuse(422, 'closed', 'أرقام شهر ' + mname(m) + ' ثابتة من الكشوف الورقية، وهذا التعديل يغير ما بقي منه' + (hasr ? ' (' + hs(hasr) + ')' : '') + '. راجع التواريخ.'); if (m) throw new Refuse(422, 'closed', 'شهر ' + mname(m) + ' مقفل، وهذا التعديل يغير أرقامه' + (hasr ? ' (' + hs(hasr) + ')' : '') + '. إن كان لازمًا فاطلب من مدير النيابة إعادة فتحه.'); };
const list = (shape, max) => v => Array.isArray(v) && v.length > 0 && v.length <= max && v.every(x => typeof shape === 'function' ? shape(x) : fits(x, shape));
function fits(o, shape) { if (!o || typeof o !== 'object' || Array.isArray(o)) return false; const k = Object.keys(o); return k.length === Object.keys(shape).length && k.every(x => Object.hasOwn(shape, x) && shape[x](o[x])); }
// رقم الحصر في الرسائل كما يُكتب في النيابة: الرقم ثم السنة
const hs = CFG.hz;
const items = list({ id: V.cid, v: V.ver }, 200);
const ROW = { id: V.auto, hasr: V.hasr, police: V.police };      // ومعه تهمة القضية إن اختلفت عن المشتركة
const SHAPES = {
  setup: { key: V.key, name: V.name }, recover: { key: V.key, code: V.code }, login: { code: V.code, pin: V.pin }, secret: { old: V.pin, pin: V.pin }, logout: {}, me: {}, demo: {}, sure: { pin: V.pin },
  settings: {}, settings_set: { wm: V.bool, late: v => fits(v, { on: V.bool, at: V.at, h: V.hour }) }, check: {},
  load: { month: V.month }, submit: { month: V.month }, unsubmit: { month: V.month }, office: { month: V.month }, close: { month: V.month }, reopen: { month: V.month }, find: { q: V.q },
  export: { part: V.part, after: V.after },
  cases: { id: V.id0, month: V.month }, seek: { q: v => v === '' || V.q(v), crime: V.crime0, by: v => v === 'arrived' || v === 'disp', from: V.date0, to: V.date0, agent: V.id0, state: v => ['all', 'open', 'done'].includes(v), off: v => Number.isInteger(v) && v >= 0 && v < 1e6 }, case: { id: V.cid }, user_can: { id: V.id, see: V.bool, fix: V.bool, copy: V.bool, move: V.bool }, case_copy: { id: V.cid, how: v => Object.hasOwn(HOW, v) },
  fix: { id: V.cid, v: V.ver, to: V.cid, hasr: V.main, crime: V.crime, police: V.police, fam: V.bool, spans: list({ type: V.type, src: V.src, arrived: V.date, moves: v => Array.isArray(v) && v.length <= 60 && v.every(V.date), disp: v => v === null || fits(v, { kind: V.kind, on: V.date, main: V.main }), act: v => v === '' || V.act(v), actOn: v => v === '' || V.date(v), why: v => v === '' || V.why(v) }, 30) },
  add: { type: V.type, crime: V.crime, fam: V.bool, src: V.src, arrived: V.date, disp: v => v === null || fits(v, { kind: V.kind, on: V.date, main: V.main }), rows: list(r => fits(r, ROW) || fits(r, { ...ROW, crime: V.crime }), 200) },
  disp: { items, kind: V.kind, on: V.date, main: V.main }, undisp: { items },
  move: { items, to: V.id, on: V.date }, unmove: { items },
  why: { items, act: V.act, actOn: V.date, why: V.why },
  edit: { id: V.cid, v: V.ver, hasr: V.main, crime: V.crime, police: V.police, fam: V.bool, arrived: V.date },
  remove: { id: V.cid, v: V.ver }, fill: { id: V.cid, v: V.ver, to: V.auto0, hasr: V.main, crime: V.crime0, arrived: V.date0 },
  reset_info: {}, reset: { agents: v => Number.isInteger(v) && v >= 0, cases: v => Number.isInteger(v) && v >= 0 }, opening: { month: V.month, agents: list({ code: V.prs, w: V.fig, s: V.fig }, 100), cases: v => Array.isArray(v) && v.length <= 400 && v.every(x => fits(x, { code: V.prs, type: V.type, hasr: V.main, crime: V.crime0, fam: V.bool, arrived: V.date0 })) },
  notes: { endpoint: V.end0 }, push_on: { endpoint: V.end, p256dh: V.p256dh, auth: V.auth, device: V.device }, push_off: { endpoint: V.end }, push_test: { endpoint: V.end }, push_prefs: { approved: V.bool, complete: V.bool, changed: V.bool, late: V.bool, locked: V.bool },
  users: {}, bulk: {}, user_add: { name: V.name0, sec: V.sec, role: V.role, code: V.code }, user_edit: { id: V.id, code: V.code, name: V.name0, sec: V.sec, role: V.role, active: V.bool },
  agent: { id: V.id, month: V.month }, bayans: { month: V.month },
  lists: {}, list_add: { list: V.list, val: V.item, common: V.bool }, list_set: { list: V.list, val: V.item, hidden: V.bool, common: V.bool },
  user_code: { id: V.id }, user_unlock: { id: V.id }, log: { group: V.group, before: V.before }, user_order: { ids: list(V.id, 300) }, case_move: { id: V.cid, v: V.ver, to: V.id, on: V.date }
};
const WM = new Set(['load', 'office', 'users', 'lists', 'agent', 'cases']);
const READS = new Set(['seek', 'add', 'disp', 'why', 'edit', 'fix', 'fill', 'opening']);
// see وfix وcopy وmove: صلاحيات على الحساب نفسه، وليست تابعة للدور
const NEEDS = { sure: 'sure', cases: 'see', seek: 'see', case: 'see', fix: 'fix', case_copy: 'copy', user_can: 'admin', settings: 'admin', settings_set: 'admin', check: 'admin', load: 'agent', find: 'agent', close: 'office', reopen: 'office', export: 'admin', submit: 'agent', unsubmit: 'agent', add: 'agent', disp: 'agent', undisp: 'agent', move: 'agent', unmove: 'agent', why: 'agent', edit: 'agent', remove: 'agent', fill: 'agent', reset_info: 'admin', reset: 'admin', opening: 'admin',
  notes: 'office', push_on: 'office', push_off: 'office', push_test: 'office', push_prefs: 'office',
  office: 'office', agent: 'office', bayans: 'office', lists: 'admin', list_add: 'admin', list_set: 'admin', users: 'admin', bulk: 'admin', user_add: 'admin', user_edit: 'admin', user_code: 'admin', user_unlock: 'admin', log: 'admin', user_order: 'admin', case_move: 'move' };

// ما يغير أرقام وكيل، فقد تختلف عما اعتمده
const MOVES = new Set(['add', 'disp', 'undisp', 'move', 'unmove', 'edit', 'remove', 'case_move', 'fix', 'fill']);

// قفل واحد بين الكتابة وإقفال الشهر: الكتابات معًا، والإقفال وحده، فلا تدخل قضية بين حساب الأرقام وحفظها
const GATE = 20270102;

export function makeCore({ pool, setupKey = '', recoverKey = '', trial = false, notify = null, anchor = null }) {
  const q = (sql, a) => pool.query(sql, a).then(r => r.rows);
  async function tx(f) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await f(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }

  // الأشهر المقفلة الآن، لمن يكتب. تُقرأ بعد القفل لا قبله
  const closedNow = async c => { await c.query('SELECT pg_advisory_xact_lock_shared($1)', [GATE]); const { rows } = await c.query("SELECT month, office ? 'fixed' AS fx FROM st_closed WHERE opened_at IS NULL ORDER BY month"); return Object.assign(rows.map(r => r.month), { fixed: new Set(rows.filter(r => r.fx).map(r => r.month)) }); };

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
  const cKey = code => sha('c:' + codeKey(code)).slice(0, 24), lnKey = code => 'ln:' + cKey(code);
  // القفل على رمز المستخدم نفسه، موجودًا كان أو لا، فلا يكشف القفل أي الرموز صحيح. who: جهاز معروف لصاحبه، أو عنوان جهاز غيره
  async function tryUser(code, who, known, msg) { const k = cKey(code), a = await attempt('u:' + k + ':' + who, TRIES, LOCK, msg && msg[0]),
    b = await attempt('d:' + k + (known ? ':' + who : ''), DAY_TRIES, DAY, msg ? msg[1] : known ? 'محاولات كثيرة من هذا الجهاز، فأُوقف يومًا. اطلب من مدير النظام رقمًا سريًا جديدًا.' : 'محاولات كثيرة على هذا الرمز، فأُوقف الدخول به من الأجهزة الجديدة يومًا. ادخل من جهازك المعتاد، أو اطلب من مدير النظام رقمًا سريًا جديدًا.'); return b === DAY_TRIES ? 'day' : a === TRIES ? 'now' : ''; }
  // آخر محاولة مسموحة وكانت خاطئة: يُخبَر مدير النظام. ولا يتكرر لحساب واحد خلال 12 ساعة ولو استمرت المحاولات، إلا إذا زاد القفل إلى يوم
  const tellLock = (ctx, u, lock) => { if (notify && lock && u && u.active) ctx.later(async () => { if (!await notify.admins()) return;
    if (lock === 'now' && !(await q("INSERT INTO st_tries (key, n, until) VALUES ($1, 1, now() + interval '12 hours') ON CONFLICT (key) DO UPDATE SET until = now() + interval '12 hours' WHERE st_tries.until < now() RETURNING 1", [lnKey(u.code)])).length) return; await notify.locked(u.id, lock === 'day'); }); };
  const purge = () => q("DELETE FROM st_tries WHERE until < now() - interval '1 day'");
  const clearTries = code => q("DELETE FROM st_tries WHERE key LIKE 'u:' || $1 || '%' OR key LIKE 'd:' || $1 || '%' OR key = 'ln:' || $1", [cKey(code)]);
  // فُتح الحساب قبل أن يخرج إشعاره: لا داعي له
  const opened = async (id, code) => { await clearTries(code); await q("DELETE FROM st_marks WHERE kind = 'locked' AND user_id = $1", [id]); };
  // المحاولات الخاطئة في السجل، بعدد لا يملأ القاعدة مهما كثرت: الأولى في اليوم، ثم عند كل حد. ولا يُكتب الرقم السري، ولا ما كُتب مكان الرمز إن خلا من الحروف
  const STEPS = [1, TRIES, 20, 50, 100, 500, 2000], tally = async key => (await q("INSERT INTO st_tries (key, n, until) VALUES ($1, 1, now() + interval '1 day') ON CONFLICT (key) DO UPDATE SET n = CASE WHEN st_tries.until < now() THEN 1 ELSE st_tries.n + 1 END, until = CASE WHEN st_tries.until < now() THEN now() + interval '1 day' ELSE st_tries.until END RETURNING n", [key]))[0].n;
  async function logBad(action, u, code, more) { const n = await tally(u ? 'lf:' + action + u.id : 'lx:' + action); if (!STEPS.includes(n) && (u ? !(more && more.lock) : n > 30)) return;
    const c = codeKey(code || ''); await log(pool, { id: 0 }, action, null, { ...(u ? { id: u.id, code: u.code } : { code: /[A-Z]/.test(c) ? c.slice(0, 12) : '' }), n, ...more }); }
  const devOf = ctx => /^[\w-]{43}$/.test(ctx.dev || '') ? sha('dv:' + ctx.dev).slice(0, 32) : '';
  const knows = async (uid, dev) => !!dev && (await q('SELECT 1 FROM st_devices WHERE user_id = $1 AND dev = $2', [uid, dev])).length > 0;
  // يُعرف هذا الجهاز لصاحب الحساب. آخر 6 أجهزة فقط، فيبقى مجموع المحاولات في اليوم محدودًا
  async function remember(uid, ctx) { const t = devOf(ctx) ? ctx.dev : randomBytes(32).toString('base64url'); await q('INSERT INTO st_devices (user_id, dev) VALUES ($1, $2) ON CONFLICT (user_id, dev) DO UPDATE SET seen_at = now()', [uid, devOf({ dev: t })]);
    await q('DELETE FROM st_devices WHERE user_id = $1 AND dev NOT IN (SELECT dev FROM st_devices WHERE user_id = $1 ORDER BY seen_at DESC, at DESC LIMIT $2)', [uid, DEVICES]); return t; }
  async function login({ code, pin }, ctx) {
    const k = codeKey(code), p = latin(pin).replace(/[\s-]/g, ''), ip = sha(ctx.ip || '-').slice(0, 24), dev = devOf(ctx), shared = ['ip:' + ip, ...(dev ? ['dv:' + dev] : [])];
    const [u] = await q("SELECT * FROM st_users WHERE replace(code, '-', '') = $1", [k]), known = !!u && await knows(u.id, dev);
    if (!known) { if (dev) await attempt(shared[1], DEV_TRIES, LOCK); await attempt(shared[0], IP_TRIES, LOCK); } const lock = await tryUser(k, known ? dev : ip, known);
    const ok = same(await hashCode(p, u ? u.salt : 'x'.repeat(32)), u ? u.hash : 'y'.repeat(64));
    if (!u || !ok || !u.active) { tellLock(ctx, u, lock); await logBad('in_no', u, code, { old: known, lock }); throw new Refuse(401, 'code', 'رمز المستخدم أو الرقم السري غير صحيح.'); }
    const token = randomBytes(32).toString('base64url');
    // نجاح هذا الجهاز يمسح عدّه وحده، فلا يعطي غيره محاولات جديدة
    await q('DELETE FROM st_tries WHERE key = ANY($1)', [known ? ['u:' + cKey(k) + ':' + dev, 'd:' + cKey(k) + ':' + dev] : ['u:' + cKey(k) + ':' + ip, 'd:' + cKey(k)]]); await purge();
    await q('UPDATE st_users SET last_in = now() WHERE id = $1', [u.id]); if (!known) await q('UPDATE st_tries SET n = greatest(n - 1, 0) WHERE key = ANY($1)', [shared]);
    await q('DELETE FROM st_sessions WHERE expires_at < now()'); await q(`INSERT INTO st_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 day')`, [sha(token), u.id, DAYS]);
    const _dev = await remember(u.id, ctx); await log(pool, u, 'in', null, { id: u.id, code: u.code, old: known });
    return Object.assign(await me({ ...u, fresh: true, until: new Date(Date.now() + DAYS * 864e5) }), { _cookie: token, _dev });
  }
  // رقم صاحب الجلسة نفسه، بعدّ مستقل عن الدخول
  async function ownPin(ctx, pin, code, msg) { const u = ctx.user, lock = await tryUser(u.code, 's', true, ['محاولات كثيرة. انتظر ' + LOCK + ' دقيقة ثم أعد المحاولة.', 'محاولات كثيرة اليوم. أعد المحاولة غدًا، أو اطلب رقمًا سريًا جديدًا.']);
    if (!same(await hashCode(latin(pin).replace(/[\s-]/g, ''), u.salt), u.hash)) { tellLock(ctx, u, lock); await logBad('sure_no', u, u.code, { lock }); throw new Refuse(422, code, msg); } const k = cKey(u.code); await q('DELETE FROM st_tries WHERE key = ANY($1)', [['u:' + k + ':s', 'd:' + k + ':s']]); }
  const needSure = ctx => { if (!ctx.user.sure) throw new Refuse(403, 'sure', 'اكتب رقمك السري لتأكيد هذا الإجراء.'); };
  // تغيير الرقم السري: أول دخول بلا الرقم القديم لأنه دخل به الآن، وبعده لا بد منه
  async function secret({ old, pin }, ctx) { const { user: u, token } = ctx;
    if (!u) throw new Refuse(401, 'signin', 'انتهت مدة الدخول. ادخل من جديد.');
    if (!u.must) await ownPin(ctx, old, 'old', 'الرقم السري الحالي غير صحيح.');
    const p = latin(pin); if (!/^\d{6}$/.test(p)) throw no('الرقم السري 6 أرقام.'); if (easy(p)) throw no('هذا الرقم سهل التخمين. اختر أرقامًا غير متتالية ولا مكررة.');
    if (same(await hashCode(p, u.salt), u.hash)) throw no('اختر رقمًا يختلف عن الرقم الحالي.');
    const s = await newPin(p); await q('UPDATE st_users SET salt = $2, hash = $3, must = false WHERE id = $1', [u.id, s.salt, s.hash]);
    await q('DELETE FROM st_sessions WHERE user_id = $1 AND token_hash <> $2', [u.id, sha(token)]); await q('DELETE FROM st_push WHERE user_id = $1 AND session <> $2', [u.id, sha(token)]); return me({ ...u, must: false });
  }
  async function userOf(token) {
    if (!token || !/^[\w-]{43}$/.test(token)) return null;
    const [u] = await q(`SELECT u.*, s.expires_at AS until, s.seen_at < now() - interval '5 minutes' AS old, s.created_at > now() - $2 * interval '1 hour' AND s.seen_at > now() - $3 * interval '1 hour' AS fresh, coalesce(s.sure_at > now() - $4 * interval '1 minute', false) AS sure
      FROM st_sessions s JOIN st_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active`, [sha(token), HOURS, IDLE, SURE]);
    return u || null;
  }
  // العلامة المائية: تُقرأ مع بيانات الشاشة، وتُحفظ في الذاكرة دقيقة
  let wmAt = 0, wmV = true; const wmOn = async () => { if (Date.now() - wmAt > 6e4) { wmV = (await q("SELECT val FROM st_settings WHERE key = 'wm'"))[0]?.val !== '0'; wmAt = Date.now(); } return wmV; };
  const settings = async () => { const L = new Map((await q("SELECT key, val FROM st_settings WHERE key IN ('wm', 'late')")).map(x => [x.key, x.val])), late = L.has('late') ? { at: '', ...JSON.parse(L.get('late')) } : LATE; return { wm: L.get('wm') !== '0', late, next: late.on ? lateNext(late, Date.now()) : null }; };
  const panel = async () => { const [o, shut] = await Promise.all([settings(), q("SELECT c.month, c.at, b.name AS by, c.office ? 'fixed' AS fixed FROM st_closed c JOIN st_users b ON b.id = c.by WHERE c.opened_at IS NULL ORDER BY c.month DESC LIMIT 12")]); return { ...o, shut }; };
  const listRows = (c = pool) => c.query('SELECT list, val, hidden, common FROM st_lists ORDER BY ord').then(r => r.rows);
  const agents = () => q(`SELECT id, name, sec, active FROM st_users WHERE role = 'agent' ORDER BY ord, id`);
  const canSee = u => !!u.can_see && u.role !== 'forms', canFix = u => canSee(u) && !!u.can_fix, canCopy = u => canSee(u) && !!u.can_copy, canMove = u => canSee(u) && !!u.can_move;
  async function me(u) { return { user: { id: u.id, name: u.name, sec: u.sec, role: u.role, code: u.code, must: u.must, see: canSee(u), fix: canFix(u), copy: canCopy(u), move: canMove(u) }, fresh: !!u.fresh, until: +new Date(u.until), agents: u.role === 'agent' ? (await agents()).map(a => ({ id: a.id, name: a.name, active: a.active })) : [], today: today(), trial, wm: await wmOn() }; }
  // أول حساب لمدير النظام: لمن معه مفتاح التهيئة الذي وضعه صاحب الموقع في Netlify، ومرة واحدة. بلا مفتاح لا يُنشأ أي حساب
  async function setup({ key, name }, ctx) {
    await attempt('setup:' + sha(ctx.ip || '-').slice(0, 24), TRIES, LOCK);
    if (setupKey.length < 12 || !same(sha(key), sha(setupKey))) throw new Refuse(401, 'code', 'مفتاح التهيئة غير صحيح.');
    const s = await newPin();
    return tx(async c => { await c.query('LOCK TABLE st_users IN EXCLUSIVE MODE'); if ((await c.query('SELECT 1 FROM st_users LIMIT 1')).rowCount) throw new Refuse(409, 'done', 'التهيئة تمت من قبل.');
      await c.query("INSERT INTO st_users (name, role, ord, code, salt, hash) VALUES ($1, 'admin', 0, 'ADM-01', $2, $3)", [name.trim(), s.salt, s.hash]); return { code: 'ADM-01', pin: s.pin }; });
  }
  // رجوع مدير النظام إلى حسابه إن قُفل أو نسي رقمه: بمفتاح يضعه صاحب الموقع في Netlify. بلا مفتاح من 32 خانة فالطريق مغلق
  const canRecover = recoverKey.length >= 32;
  async function recover({ key, code }, ctx) {
    if (!canRecover) throw new Refuse(403, 'off', 'هذا الطريق غير مفعّل.');
    await attempt('rec:' + sha(ctx.ip || '-').slice(0, 24), TRIES, LOCK);
    const k = codeKey(code), [u] = same(sha(key), sha(recoverKey)) ? await q("SELECT id, code FROM st_users WHERE role = 'admin' AND active AND replace(code, '-', '') = $1", [k]) : [];
    if (!u) { await logBad('recover_no', null, code); throw new Refuse(401, 'code', 'المفتاح أو الرمز غير صحيح.'); }
    const s = await newPin(); await tx(async c => { await c.query('UPDATE st_users SET salt = $2, hash = $3, must = true WHERE id = $1', [u.id, s.salt, s.hash]); await c.query('DELETE FROM st_sessions WHERE user_id = $1', [u.id]); await c.query('DELETE FROM st_push WHERE user_id = $1', [u.id]); await c.query('DELETE FROM st_devices WHERE user_id = $1', [u.id]); await log(c, u, 'recover', null, { id: u.id, code: u.code }); });
    await opened(u.id, u.code); return { code: u.code, pin: s.pin };
  }
  // الرمز التالي في صفه. الوكلاء من PRS-101، ورمز الوكيل لا يتغير ولا يُعاد لغيره، فلا يُكتب باليد. وغيرهم يجوز لمدير النظام أن يكتب رمزه
  const nextCode = async (c, role) => { const p = PREFIX[role], { rows: [x] } = await c.query(`SELECT greatest(coalesce(max(substr(code, 5)::int), 0), $2) + 1 AS n FROM st_users WHERE code ~ ('^' || $1 || '-[0-9]{1,4}$')`, [p, role === 'agent' ? 100 : 0]); return p + '-' + String(x.n).padStart(2, '0'); };
  const askCode = v => { const k = latin(v).trim().toUpperCase().replace(/\s+/g, '-'); if (!/^[A-Z0-9][A-Z0-9-]{1,11}$/.test(k) || codeKey(k).length < 2) throw no('رمز المستخدم حروف إنجليزية وأرقام، مثل SEC-05.'); return k; };
  const codeTaken = e => { if (e.code === '23505') throw no('رمز المستخدم مستعمل. اختر رمزًا آخر.'); throw e; };

  // ---------- القضايا ----------
  const COLS = "auto, coalesce(hasr, '') AS hasr, police, crime, fam, spans, holder, people, version";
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
    await c.query(`INSERT INTO st_cases (auto, hasr, police, crime, fam, spans, holder, people, is_open, first_on, last_disp, updated_by) SELECT auto, nullif(hasr, ''), police, crime, fam, spans, holder, ARRAY(SELECT jsonb_array_elements_text(people)::int), is_open, first_on, last_disp, holder FROM jsonb_to_recordset($1::jsonb) AS x (auto text, hasr text, police text, crime text, fam boolean, spans jsonb, holder int, people jsonb, is_open boolean, first_on date, last_disp date)`, [JSON.stringify(rows)]); return rows.length; };
  // سلامة السجل: تُعاد كل بصمة من أولها. وآخر بصمة تُحفظ خارج القاعدة أيضًا، فيظهر حذف آخر السجل
  const lastLink = async () => (await q('SELECT seq::int AS seq, h FROM st_chain ORDER BY seq DESC LIMIT 1'))[0] || null;
  const pin1 = async () => { if (!anchor) return; const l = await lastLink(); if (l) await anchor.set(l); };
  async function check() { const was = anchor ? await anchor.get() : null;
    const [r] = await q(`WITH x AS (SELECT c.seq, c.h, l.id, l.at, lag(c.seq, 1, 0::bigint) OVER w AS ps, CASE WHEN l.id IS NOT NULL THEN st_link(lag(c.h, 1, '') OVER w, l) END AS w FROM st_chain c LEFT JOIN st_log l ON l.id = c.log_id WINDOW w AS (ORDER BY c.seq)),
      b AS (SELECT seq, at FROM x WHERE id IS NULL OR seq <> ps + 1 OR h <> w ORDER BY seq LIMIT 1)
      SELECT (SELECT count(*)::int FROM x) AS n, (SELECT max(seq)::int FROM x) AS top, (SELECT seq::int FROM b) AS bad, coalesce((SELECT at FROM b), (SELECT max(at) FROM x WHERE seq < (SELECT seq FROM b))) AS near, (SELECT count(*)::int FROM st_log l WHERE NOT EXISTS (SELECT 1 FROM st_chain c WHERE c.log_id = l.id)) AS extra, (SELECT h FROM x WHERE seq = $1) AS h`, [was ? was.seq : 0]);
    const cut = !!was && r.h !== was.h, ok = !r.bad && !r.extra && !cut; if (ok) await pin1(); return { ok, n: r.n, near: ok ? null : r.near || null }; }
  const nameOf = async (id, c = pool) => (await c.query('SELECT name FROM st_users WHERE id = $1', [id])).rows[0]?.name || '';
  const log = (c, u, action, auto, before) => c.query('INSERT INTO st_log (user_id, action, auto, before) VALUES ($1, $2, $3, $4)', [u.id, action, auto, before ? JSON.stringify(before) : null]);
  // تعديل مجموعة قضايا: تُقفل الصفوف، ويُتحقق من الحائز ومن رقم النسخة، ثم يُحفظ الكل أو لا شيء
  async function change(u, its, action, f, { left = false } = {}) {
    if (new Set(its.map(x => x.id)).size !== its.length) throw no('قضية مكررة في الطلب.');
    return tx(async c => {
      const months = await closedNow(c), { rows } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = ANY($1) ORDER BY auto FOR UPDATE`, [its.map(x => x.id)]), by = new Map(rows.map(r => [r.auto, r]));
      const owns = r => left ? r.people.includes(u.id) : r.holder === u.id;
      if (its.some(x => !by.has(x.id) || !owns(by.get(x.id)))) throw new Refuse(403, 'notyours', 'قضية من المحددة ليست عندك.');
      if (its.some(x => by.get(x.id).version !== x.v)) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر، وحُدّثت بياناتها الآن. راجعها ثم أعد المحاولة.', { cases: rows.map(r => view(r, u.id)).filter(Boolean) });
      const out = [], vs = {};
      for (const r of rows) { const before = { hasr: r.hasr, police: r.police, crime: r.crime, fam: r.fam, spans: r.spans }, n = structuredClone(before); await f(n, n.spans[n.spans.length - 1], r); shut(months, r.spans, n.spans, r.hasr);
        // قضية انتهت في شهر مقفل: بياناتها من سجله، فلا تُعدّل. والباقية تُصحح، وكشف الشهر المقفل محفوظ كما طُبع
        const d = action === 'edit' && r.spans.at(-1).disp; if (d && months.includes(d.on.slice(0, 7))) throw new Refuse(422, 'closed', 'القضية متصرف فيها في شهر ' + mname(d.on.slice(0, 7)) + '، وهو مقفل. إن كان التعديل لازمًا فاطلب من مدير النيابة إعادة فتحه.');
        const res = await c.query(`UPDATE st_cases SET hasr = nullif($2, ''), police = $3, crime = $4, fam = $5, spans = $6, holder = $7, people = $8, is_open = $9, first_on = $10, last_disp = $11, version = version + 1, updated_at = now(), updated_by = $12 WHERE auto = $1 RETURNING ${COLS}`,
          [r.auto, n.hasr, n.police, n.crime, n.fam, JSON.stringify(n.spans), ...derive(n.spans), u.id]);
        await log(c, u, action, r.auto, before); out.push(view(res.rows[0], u.id) || { id: r.auto, gone: true }); vs[r.auto] = res.rows[0].version; }
      return { cases: out, vs };
    }).catch(e => { if (e.code === '23505') throw no('رقم الحصر مسجل لقضية أخرى.'); throw e; });
  }
  const checkOn = (n, s, on) => { if (on > today()) throw no('التاريخ بعد اليوم.'); if (on < s.arrived || (s.moves || []).some(v => v.on > on)) throw no('التاريخ يسبق ورود القضية أو إحالتها: ' + hs(n.hasr)); };
  const mustOpen = (n, s) => { if (s.disp) throw no('القضية ' + hs(n.hasr) + ' متصرف فيها.'); };
  const dispOf = d => { if ((d.kind === CFG.JOIN) !== (d.main !== '')) throw no(d.main ? 'رقم القضية الأصلية للضم فقط.' : 'اكتب رقم حصر القضية الأصلية.'); return { kind: d.kind, on: d.on, main: d.main }; };
  const target = async to => { const [t] = await q(`SELECT id, name FROM st_users WHERE id = $1 AND role = 'agent' AND active`, [to]); if (!t) throw no('اختر وكيلًا من القائمة.'); return t; };
  const subsOf = async (uid, month) => (await q('SELECT month, fig, at FROM st_subs WHERE user_id = $1 AND month = $2', [uid, month]))[0] || null;
  const mineRows = (uid, month) => { const a = month.slice(0, 4) + '-01-01', b = K.range(K.shift(month, -1)).s; return q(`SELECT ${COLS} FROM st_cases WHERE people @> ARRAY[$1]::int[] AND first_on <= $2 AND (is_open OR last_disp >= $3)`, [uid, K.range(month).e, a < b ? a : b]); };

  const bare = ({ id, hasr, police, crime, fam, spans }) => ({ id, hasr, police, crime, fam, spans });
  const openMonth = async (c, month) => { if ((await closedNow(c)).includes(month)) throw new Refuse(422, 'closed', 'شهر ' + mname(month) + ' مقفل. إن لزم تعديله فاطلب من مدير النيابة إعادة فتحه.'); };
  // أرقام صُححت في قضايا مرت على الوكيل: [رقم السطر، الخطأ، الصحيح]
  const fixes = async uid => (await q("SELECT id, before->>'from' AS f, auto AS t FROM st_log WHERE action = 'fix_auto' AND before->'people' @> to_jsonb($1::int) ORDER BY id", [uid])).map(x => [+x.id, x.f, x.t]);
  // أرقام الوكيل في الشهر السابق إن كان قد أُدخل مجمعًا
  const prevOf = async (uid, month) => (await q("SELECT a.data->'f' AS f FROM st_closed c JOIN st_closed_agents a ON a.closed_id = c.id WHERE c.month = $1 AND a.user_id = $2 AND c.opened_at IS NULL AND c.office ? 'fixed'", [K.shift(month, -1), uid]))[0]?.f || null;
  const yearRows = (Q, month) => { const a = month.slice(0, 4) + '-01-01', b = K.range(K.shift(month, -1)).s; return Q(`SELECT ${COLS} FROM st_cases WHERE first_on <= $1 AND (is_open OR last_disp >= $2)`, [K.range(month).e, a < b ? a : b]); };
  async function officeOf(Q, month) {
    const rows = await Q('SELECT auto AS id, spans FROM st_cases WHERE first_on <= $1 AND (is_open OR last_disp >= $2)', [K.range(month).e, K.range(K.shift(month, -2)).s]), ag = await Q("SELECT id, name, sec, active FROM st_users WHERE role = 'agent' ORDER BY ord, id"), subs = await Q('SELECT user_id, fig, at FROM st_subs WHERE month = $1', [month]);
    const r = K.report(rows, month, ag.map(a => a.id)), old = await Q("SELECT month, office->'report'->'total' AS t, office ? 'fixed' AS fx FROM st_closed WHERE opened_at IS NULL AND office ? 'fixed'", []), list = ag.filter(a => a.active || r.rows[a.id].w.G || r.rows[a.id].s.G); 
    // شهر أُدخل مجمعًا: أرقامه كما أُدخلت. وما قبله لا بيانات له في التطبيق، فلا يظهر صفرًا
    for (const t of ['w', 's']) r.total[t] = r.total[t].map((f, i) => { const o = i && old.find(x => x.month === f.m); return o ? o.t[t][0] : i && old.some(x => x.month > f.m) ? { ...f, none: true } : f; });
    return { report: r, agents: list.map(a => ({ id: a.id, name: a.name, active: a.active })), subs }; }

  const people1 = ag => ag.map(a => ({ id: a.id, name: a.name, active: a.active })), full = r => ({ ...bare({ ...r, id: r.auto }), v: r.version });
  // ما تغير بين حالتين، بأسماء الحقول كما تظهر على الشاشة. i رقم المرحلة، و-1 لبيانات القضية نفسها
  const dt = d => d ? d.replaceAll('-', '/') : 'فارغ', tx0 = v => v || 'فارغ';
  function diffOf(o, n, nm) { const D = [], put = (i, f, a, b) => { if (a !== b) D.push({ i, f, a, b }); }, many = n.spans.length > 1;
    put(-1, 'رقم الحصر', hs(o.hasr), hs(n.hasr)); put(-1, 'التهمة', o.crime, n.crime); put(-1, 'رقم القيد', tx0(o.police), tx0(n.police)); put(-1, 'عنف أسري', o.fam ? 'نعم' : 'لا', n.fam ? 'نعم' : 'لا');
    n.spans.forEach((s, i) => { const p = o.spans[i]; if (!p) return; const at = many ? ' (الورود ' + (i + 1) + ')' : '', F = (f, a, b) => put(i, f + at, a, b), d = p.disp, e = s.disp;
      F('النوع', CFG.types[p.type], CFG.types[s.type]); F('المصدر', CFG.sources[p.src], CFG.sources[s.src]); F('تاريخ الورود', dt(p.arrived), dt(s.arrived)); s.moves.forEach((v, k) => { const w = (p.moves || [])[k]; if (w) F('تاريخ الإحالة إلى ' + nm(v.to), dt(w.on), dt(v.on)); });
      F('التصرف', d ? d.kind : 'باقية', e ? e.kind : 'باقية'); if (d || e) { F('تاريخ التصرف', dt(d && d.on), dt(e && e.on)); F('القضية الأصلية', d && d.main ? hs(d.main) : 'فارغ', e && e.main ? hs(e.main) : 'فارغ'); }
      F('آخر إجراء', tx0(p.act), tx0(s.act)); F('تاريخ آخر إجراء', dt(p.actOn), dt(s.actOn)); F('سبب البقاء', tx0(p.why), tx0(s.why)); }); return D; }
  // القضية وما سُجل عليها من تعديل. الرقم الآلي قد يكون صُحح، فيُتبع السجل إلى رقمه السابق، ولا يُخلط بقضية حُذفت وكان لها الرقم نفسه
  async function fileOf(id) { const [[r], ag] = await Promise.all([q(`SELECT ${COLS} FROM st_cases WHERE auto = $1`, [id]), agents()]); if (!r) throw new Refuse(404, 'gone', 'لم تعد القضية موجودة بهذا الرقم الآلي.');
    const lists = await listRows(), H = []; let no1 = id, top = '9223372036854775807'; for (let k = 0; k < 20 && no1; k++) { const L = await q("SELECT l.id, l.at, l.action, l.before, a.name AS by FROM st_log l LEFT JOIN st_users a ON a.id = l.user_id WHERE l.auto = $1 AND l.id < $2 AND l.action <> 'case_copy' ORDER BY l.id DESC LIMIT 400", [no1, top]); no1 = '';
      for (const x of L) { if (x.action === 'remove' && x.before && x.before.spans.length === 1) break; H.push(x); if (x.action === 'add') break; if (x.action === 'fix_auto') { no1 = x.before.from; top = x.id; break; } } }
    // السجل يحفظ ما قبل كل تعديل، فما بعده هو ما قبل الذي يليه، أو القضية كما هي الآن
    const now = { hasr: r.hasr, police: r.police, crime: r.crime, fam: r.fam, spans: r.spans }, edits = [], who = {}, nm = i => (ag.find(a => a.id === i) || {}).name || '', add = (x, diff, t) => edits.push({ at: x.at, by: x.by || '', diff, ...(t ? { t } : {}) });
    for (const x of H) { const o = x.before || {}, was = { ...now, ...Object.fromEntries(['hasr', 'police', 'crime', 'fam', 'spans'].filter(k => Object.hasOwn(o, k)).map(k => [k, o[k]])) };
      if (x.action === 'fix') add(x, o.diff); else if (x.action === 'fix_auto') add(x, [['الرقم الآلي', o.from[0] === 'N' ? 'فارغ' : o.from, o.name.split(' ').at(-1)]]);
      else if (x.action === 'edit') { const d = diffOf(was, now, nm); if (d.length) add(x, d.map(y => [y.f, y.a, y.b])); }
      else if (x.action === 'undisp') { const d = was.spans.at(-1).disp; if (d) add(x, [], 'إلغاء التصرف: ' + d.kind + ' ' + dt(d.on)); }
      else if (x.action === 'unmove') { const v = (was.spans.at(-1).moves || []).at(-1); if (v) add(x, [], 'إلغاء الإحالة إلى ' + nm(v.to)); }
      else if (x.action === 'remove') add(x, [], 'حذف ورود: ' + CFG.types[was.spans.at(-1).type] + ' ' + dt(was.spans.at(-1).arrived));
      // من أحالها: لكل إحالة باقية في القضية آخر من سجله (رقم الورود، ورقم الإحالة فيه)
      else if (['move', 'handover', 'case_move'].includes(x.action)) who[(was.spans.length - 1) + '.' + (was.spans.at(-1).moves || []).length] ||= x.by || '';
      Object.assign(now, was); }
    return { case: full(r), agents: people1(ag), edits, who, lists, today: today() }; }

  const DO = {
    setup, recover, login, secret,
    // نسخة المعاينة فقط: مستخدمون وقضايا وهمية برموز عشوائية تظهر مرة واحدة. لا تعمل في الموقع الأصلي، ولا بعد وجود أي مستخدم.
    async demo() { if (!trial) throw new Refuse(403, 'role', 'هذه التهيئة لنسخة المعاينة فقط.'); const d = demo(CFG), us = []; for (const u of d.users) us.push({ ...u, s: await newPin() });
      return tx(async c => { await c.query('LOCK TABLE st_users IN EXCLUSIVE MODE'); if ((await c.query('SELECT 1 FROM st_users LIMIT 1')).rowCount) throw new Refuse(409, 'done', 'التهيئة تمت من قبل.');
        const ids = {}, codes = []; for (const [i, u] of us.entries()) { const code = await nextCode(c, u.role), { rows: [x] } = await c.query('INSERT INTO st_users (name, sec, role, ord, code, salt, hash) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id', [u.role === 'agent' ? code : u.name, u.role === 'agent' ? '' : u.sec, u.role, i, code, u.s.salt, u.s.hash]); ids[u.key] = x.id; codes.push({ name: u.name, role: u.role, code, pin: u.s.pin }); }
        return { codes, n: await insertMany(c, d.cases(ids)) }; }); },
    // المعاينة فقط: 24 وكيلاً ونحو 4300 قضية وهمية في ثلاثة أشهر، لقياس السرعة بحجم النيابة الفعلي
    async bulk(_, { user: u }) { if (!trial) throw new Refuse(403, 'role', 'هذه البيانات لنسخة المعاينة فقط.'); if ((await q("SELECT 1 FROM st_users WHERE code = 'PRS-930'")).length) throw new Refuse(409, 'done', 'أُضيفت من قبل.');
      const s = await newPin(); return tx(async c => { const { rows } = await c.query("INSERT INTO st_users (name, sec, role, ord, code, salt, hash) SELECT 'PRS-' || n, '', 'agent', n, 'PRS-' || n, $1, $2 FROM generate_series(907, 930) n RETURNING id", [s.salt, s.hash]); return { n: await insertMany(c, bulk(CFG, rows.map(x => x.id))) }; }); },
    async logout(_, ctx) { const x = ctx.token && await userOf(ctx.token); if (x) await log(pool, x, 'out', null, { id: x.id, code: x.code }); if (ctx.token) { await q('DELETE FROM st_push WHERE session = $1', [sha(ctx.token)]); await q('DELETE FROM st_sessions WHERE token_hash = $1', [sha(ctx.token)]); } return { _cookie: '' }; },
    async me(_, ctx) { if (!ctx.user) return { user: null, trial, rec: canRecover, first: !(await q('SELECT 1 FROM st_users LIMIT 1')).length }; const r = await me(ctx.user); if (!ctx.user.must && !await knows(ctx.user.id, devOf(ctx))) r._dev = await remember(ctx.user.id, ctx); return r; },
    async sure({ pin }, ctx) { await ownPin(ctx, pin, 'pin', 'الرقم السري غير صحيح.'); await q('UPDATE st_sessions SET sure_at = now() WHERE token_hash = $1', [sha(ctx.token)]); return { sure: SURE }; },
    async load({ month }, { user: u }) { const [rows, sub, ag, lists, [cl], ren, prev] = await Promise.all([mineRows(u.id, month), subsOf(u.id, month), agents(), listRows(), q('SELECT c.at, b.name AS by, a.data FROM st_closed c JOIN st_users b ON b.id = c.by LEFT JOIN st_closed_agents a ON a.closed_id = c.id AND a.user_id = $1 WHERE c.month = $2 AND c.opened_at IS NULL', [u.id, month]), fixes(u.id), prevOf(u.id, month)]);
      return { month, lists, closed: cl || null, ren, prev, cases: rows.map(r => view(r, u.id)).filter(Boolean), sub, agents: ag.map(a => ({ id: a.id, name: a.name, active: a.active })), today: today() }; },
    async add(b, { user: u }) {
      if (b.arrived > today()) throw no('تاريخ الورود بعد اليوم.'); const disp = b.disp ? dispOf(b.disp) : null; if (disp && (disp.on < b.arrived || disp.on > today())) throw no('راجع تاريخ التصرف: لا يسبق الورود ولا يتجاوز اليوم.');
      if (new Set(b.rows.map(r => r.id)).size !== b.rows.length || new Set(b.rows.map(r => r.hasr)).size !== b.rows.length) throw no('رقم مكرر في القائمة.');
      const span = { type: b.type, agent: u.id, src: b.src, arrived: b.arrived, moves: [], disp, act: '', actOn: '', why: '' };
      return tx(async c => { const results = [], cases = []; shut(await closedNow(c), null, [span]);
        for (const r of [...b.rows].sort((x, y) => x.id < y.id ? -1 : 1)) {
          const ins = await c.query(`INSERT INTO st_cases (auto, hasr, police, crime, fam, spans, holder, people, is_open, first_on, last_disp, updated_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING RETURNING ${COLS}`,
            [r.id, r.hasr, r.police.trim(), r.crime || b.crime, b.fam, JSON.stringify([span]), ...derive([span]), u.id]);
          if (ins.rowCount) { await log(c, u, 'add', r.id); cases.push(view(ins.rows[0], u.id)); results.push({ id: r.id, st: 'ok' }); continue; }
          const { rows: [x] } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = $1 FOR UPDATE`, [r.id]), bad = msg => results.push({ id: r.id, st: 'no', msg });
          if (!x) { const { rows: [t] } = await c.query('SELECT holder FROM st_cases WHERE hasr = $1', [r.hasr]); bad('رقم الحصر مسجل لقضية أخرى' + (t ? ' عند ' + await nameOf(t.holder, c) : '') + '.'); continue; }
          const l = x.spans[x.spans.length - 1], w = await nameOf(x.holder, c);
          // حُفظت قبل قليل وانقطع الرد: الطلب نفسه يعود بالنتيجة نفسها، لا برفض
          if (x.holder === u.id && x.hasr === r.hasr && x.crime === (r.crime || b.crime) && x.police === r.police.trim() && x.fam === b.fam && !l.moves.length && ['type', 'agent', 'src', 'arrived'].every(k => l[k] === span[k]) && JSON.stringify(l.disp && dispOf(l.disp)) === JSON.stringify(disp)) { cases.push(view(x, u.id)); results.push({ id: r.id, st: 'ok' }); continue; }
          if (!l.disp) { bad('الرقم الآلي مسجل، والقضية عند ' + w + ' (' + hs(x.hasr) + ').'); continue; }
          if (b.type !== 's') { bad('الرقم الآلي مسجل، وتصرف فيها ' + w + ' (' + hs(x.hasr) + '). إن عادت للاستيفاء فاختر «استيفاء».'); continue; }
          if (x.hasr !== r.hasr) { bad('الرقم الآلي مسجل لقضية أخرى رقمها ' + hs(x.hasr) + '. راجع الرقمين.'); continue; }
          if (b.arrived < l.disp.on) { bad('تاريخ الورود يسبق التصرف السابق في ' + l.disp.on.replaceAll('-', '/') + '.'); continue; }
          const spans = [...x.spans, span], up = await c.query(`UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1 RETURNING ${COLS}`, [r.id, JSON.stringify(spans), ...derive(spans), u.id]);
          await log(c, u, 'return', r.id, { spans: x.spans }); cases.push(view(up.rows[0], u.id)); results.push({ id: r.id, st: 'back' }); }
        return { results, cases }; });
    },
    disp: (b, { user: u }) => { const d = dispOf(b); return change(u, b.items, 'disp', (n, s) => { mustOpen(n, s); checkOn(n, s, d.on); if (!n.hasr) throw no('أكمل رقم الحصر قبل التصرف.'); if (d.main === n.hasr) throw no('لا تُضم القضية إلى نفسها.'); s.disp = d; }); },
    undisp: (b, { user: u }) => change(u, b.items, 'undisp', (n, s) => { if (!s.disp) throw no('القضية ' + hs(n.hasr) + ' باقية.'); s.disp = null; }),
    async move(b, { user: u }) { await target(b.to); if (b.to === u.id) throw no('القضية عندك.'); return change(u, b.items, 'move', (n, s) => { mustOpen(n, s); checkOn(n, s, b.on); s.moves.push({ from: u.id, to: b.to, on: b.on }); }); },
    // التراجع عن آخر إحالة، ما دام المستلم لم يغير شيئاً (رقم النسخة يضمن ذلك)
    async unmove(b, ctx, u = ctx.user) { const L = await q('SELECT DISTINCT ON (auto) auto, action FROM st_log WHERE auto = ANY($1) ORDER BY auto, id DESC', [b.items.map(x => x.id)]); if (L.some(x => x.action === 'case_move')) throw new Refuse(403, 'notyours', 'أحالت الإدارة هذه القضية، فلا يُتراجع عن إحالتها من هنا.'); return change(u, b.items, 'unmove', (n, s, r) => { const l = (s.moves || []).at(-1); if (!l || l.from !== u.id || s.disp) throw new Refuse(403, 'notyours', 'لا يمكن التراجع عن هذه الإحالة.'); (ctx.touch ||= []).push(l.to); s.moves.pop(); }, { left: true }); },
    why: (b, { user: u }) => change(u, b.items, 'why', (n, s) => { mustOpen(n, s); if (b.actOn > today() || b.actOn < s.arrived) throw no('راجع تاريخ آخر إجراء: لا يسبق الورود ولا يتجاوز اليوم.'); Object.assign(s, { act: b.act, actOn: b.actOn, why: b.why }); }),
    edit: (b, { user: u }) => change(u, [{ id: b.id, v: b.v }], 'edit', (n, s) => { if (!b.hasr && n.hasr) throw no('اكتب رقم الحصر.'); const p = n.spans[n.spans.length - 2];
      if (b.arrived !== s.arrived && (b.arrived > today() || (s.disp && s.disp.on < b.arrived) || (s.moves || []).some(v => v.on < b.arrived) || (s.actOn && s.actOn < b.arrived) || (p && p.disp.on > b.arrived) || s.agent !== u.id)) throw no('راجع تاريخ الورود: لا يتجاوز اليوم ولا تاريخ التصرف أو الإحالة، ويعدله من وردت إليه.');
      Object.assign(n, { hasr: b.hasr, crime: b.crime, police: b.police.trim(), fam: b.fam }); s.arrived = b.arrived; }),
    // إكمال قضية من الرصيد الافتتاحي: الرقم الآلي، ورقم الحصر ومعه التهمة وتاريخ الورود إن لم تكن معروفة. رقم كُتب من قبل لا يتغير من هنا
    async fill(b, { user: u }) { const id = b.to || b.id; await tx(async c => { const months = await closedNow(c), { rows: [r] } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = $1 FOR UPDATE`, [b.id]); if (!r || r.holder !== u.id) throw new Refuse(403, 'notyours', 'القضية ليست عندك.');
        if (r.version !== b.v) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر، وحُدّثت بياناتها الآن. راجعها ثم أعد المحاولة.', { cases: [view(r, u.id)] });
        if (b.to && r.auto[0] !== 'N') throw no('الرقم الآلي مكتوب من قبل. لتصحيحه راجع من له صلاحية التعديل.'); if (r.hasr && (b.hasr || b.crime || b.arrived)) throw no('رقم الحصر مكتوب من قبل. عدّله من «تعديل بيانات القضية».'); if (!b.to && !b.hasr) throw no('اكتب الرقم الآلي.');
        const old = { hasr: r.hasr, police: r.police, crime: r.crime, fam: r.fam, spans: r.spans }, spans = structuredClone(r.spans), s = spans.at(-1); if (b.arrived && b.arrived !== s.arrived) { if (spans.length > 1 || s.agent !== u.id || b.arrived > today() || s.moves.some(v => v.on < b.arrived) || (s.actOn && s.actOn < b.arrived)) throw no('راجع تاريخ الورود: لا يتجاوز اليوم ولا تاريخ آخر إجراء أو الإحالة.'); s.arrived = b.arrived; } shut(months, r.spans, spans, b.hasr || r.hasr);
        await c.query("UPDATE st_cases SET auto = $2, hasr = nullif($3, ''), crime = $4, spans = $5, first_on = $6, version = version + 1, updated_at = now(), updated_by = $7 WHERE auto = $1", [b.id, id, b.hasr || r.hasr, b.crime || r.crime, JSON.stringify(spans), derive(spans)[3], u.id]);
        if (b.to) await log(c, u, 'fix_auto', id, { from: b.id, people: r.people, name: id }); if (b.hasr) await log(c, u, 'edit', id, old); }).catch(e => { if (e.code === '23505') throw no(/hasr/.test(e.constraint || '') ? 'رقم الحصر مسجل لقضية أخرى.' : 'الرقم الآلي مسجل لقضية أخرى.'); throw e; });
      const [r] = await q(`SELECT ${COLS} FROM st_cases WHERE auto = $1`, [id]); return { id, cases: [...(id === b.id ? [] : [{ id: b.id, gone: true }]), view(r, u.id)], ren: await fixes(u.id) }; },
    async remove(b, { user: u }) { return tx(async c => { const months = await closedNow(c), { rows: [r] } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = $1 FOR UPDATE`, [b.id]); if (!r || r.holder !== u.id) throw new Refuse(403, 'notyours', 'القضية ليست عندك.');
      if (r.version !== b.v) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر، وحُدّثت بياناتها الآن.', { cases: [view(r, u.id)] });
      const l = r.spans[r.spans.length - 1]; if (l.agent !== u.id || l.moves.length) throw no('القضية محالة إليك، فلا تُحذف. أحِلها إلى وكيلها السابق أو راجع مدير النظام.'); shut(months, r.spans, r.spans.slice(0, -1), r.hasr); await log(c, u, 'remove', r.auto, r);
      if (r.spans.length === 1) { await c.query('DELETE FROM st_cases WHERE auto = $1', [r.auto]); return { cases: [{ id: r.auto, gone: true }] }; }
      const spans = r.spans.slice(0, -1), up = await c.query(`UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1 RETURNING ${COLS}`, [r.auto, JSON.stringify(spans), ...derive(spans), u.id]);
      return { cases: [view(up.rows[0], u.id) || { id: r.auto, gone: true }] }; }); },
    async submit({ month }, ctx) { const u = ctx.user; const cs = (await mineRows(u.id, month)).map(r => view(r, u.id)).filter(Boolean), fig = K.figKey(K.items(cs, month), u.id);
      await tx(async c => { await openMonth(c, month); await c.query('INSERT INTO st_subs (user_id, month, fig) VALUES ($1, $2, $3) ON CONFLICT (user_id, month) DO UPDATE SET fig = $3, at = now(), chg = NULL', [u.id, month, fig]); }); if (notify) ctx.later(() => notify.approved(u.id, month)); return { sub: await subsOf(u.id, month) }; },
    async unsubmit({ month }, { user: u }) { await tx(async c => { await openMonth(c, month); await c.query('DELETE FROM st_subs WHERE user_id = $1 AND month = $2', [u.id, month]); }); return { sub: null }; },
    async office({ month }) {
      const L = await q('SELECT c.at, b.name AS by, c.opened_at, o.name AS opened_by, CASE WHEN c.opened_at IS NULL THEN c.office END AS office FROM st_closed c JOIN st_users b ON b.id = c.by LEFT JOIN st_users o ON o.id = c.opened_by WHERE c.month = $1 ORDER BY c.opened_at IS NULL DESC, c.id DESC LIMIT 1', [month]), x = L[0];
      if (x && x.office) return { ...x.office, closed: { at: x.at, by: x.by }, reopened: null };
      return { ...await officeOf(q, month), closed: null, reopened: x ? { at: x.opened_at, by: x.opened_by } : null }; },
    // إقفال الشهر: تُحفظ كشوفه كما هي الآن، وبعده لا يتغير فيه شيء إلا بإعادة فتحه
    async close({ month }, { user: u, later }) { if (month > today().slice(0, 7)) throw no('لا يُقفل شهر لم يبدأ.');
      await tx(async c => { await c.query('SELECT pg_advisory_xact_lock($1)', [GATE]); const Q = (s, a) => c.query(s, a).then(r => r.rows); if ((await Q('SELECT 1 FROM st_closed WHERE month = $1 AND opened_at IS NULL', [month])).length) throw new Refuse(409, 'done', 'الشهر مقفل من قبل.');
        const office = await officeOf(Q, month), rows = await yearRows(Q, month), ag = await Q("SELECT id, name, sec, active FROM st_users WHERE role = 'agent' ORDER BY ord, id"), by = K.bayans(rows, month, ag.map(a => a.id)), of = new Map(ag.map(a => [a.id, new Map()])), at = new Map(rows.map(r => [r.auto, r]));
        for (const x of K.items(rows, month)) if (of.has(x.who)) of.get(x.who).set(x.c.auto, at.get(x.c.auto));
        const [{ id }] = await Q('INSERT INTO st_closed (month, by, office) VALUES ($1, $2, $3) RETURNING id', [month, u.id, JSON.stringify(office)]);
        const data = ag.filter(a => a.active || of.get(a.id).size).map((a, n) => ({ user_id: a.id, data: { n, name: a.name, sec: a.sec, active: a.active, ...by[a.id], cases: [...of.get(a.id).values()].map(r => view(r, a.id)).filter(Boolean).map(bare) } }));
        await c.query('INSERT INTO st_closed_agents (closed_id, user_id, data) SELECT $1, user_id, data FROM jsonb_to_recordset($2::jsonb) AS x (user_id int, data jsonb)', [id, JSON.stringify(data)]); await log(c, u, 'month_close', null, { name: mname(month), month }); }); later(pin1);
      return DO.office({ month }); },
    async reopen({ month }, ctx) { needSure(ctx); const u = ctx.user; await tx(async c => { await c.query('SELECT pg_advisory_xact_lock($1)', [GATE]); if ((await c.query("SELECT 1 FROM st_closed WHERE month = $1 AND opened_at IS NULL AND office ? 'fixed'", [month])).rowCount) throw no('أرقام ' + mname(month) + ' أُدخلت مجمعة من الكشوف الورقية، فلا يُعاد فتحه.'); const r = await c.query('UPDATE st_closed SET opened_at = now(), opened_by = $2 WHERE month = $1 AND opened_at IS NULL', [month, u.id]); if (!r.rowCount) throw new Refuse(409, 'done', 'الشهر مفتوح.'); await log(c, u, 'month_open', null, { name: mname(month), month }); }); return DO.office({ month }); },
    // بحث الوكيل في كل قضاياه، في أي شهر كانت
    async find({ q: t }, { user: u }) { const v = latin(t).trim(), x = /^(\d{1,6})\/((?:19|20)\d\d)$/.exec(v), d = /^\d+$/.test(v);
      const rows = await q(`SELECT ${COLS} FROM st_cases WHERE people @> ARRAY[$1]::int[] AND ${x ? 'hasr = $2' : d ? "((auto ~ '^[0-9]' AND strpos(auto, $2) > 0) OR split_part(hasr, '/', 2) LIKE $2 || '%')" : 'strpos(crime, $2) > 0'} ORDER BY is_open DESC, first_on DESC, auto LIMIT 31`, [u.id, x ? x[2] + '/' + +x[1] : v]);
      return { more: rows.length > 30, cases: rows.slice(0, 30).map(r => view(r, u.id)).filter(Boolean) }; },

    // إحصائية وكيل كما هي عنده، للمدير: للقراءة فقط. لا أسماء ولا توقيع في الخادم أصلًا
    async agent({ id, month }) {
      const [cl] = await q('SELECT c.at, b.name AS by, a.data, c.office->\'subs\' AS subs FROM st_closed c JOIN st_users b ON b.id = c.by JOIN st_closed_agents a ON a.closed_id = c.id WHERE c.month = $1 AND a.user_id = $2 AND c.opened_at IS NULL', [month, id]);
      if (cl) { const { name, sec, active, cases, y, f, fixed } = cl.data; return { month, agent: { id, name, sec, active }, sub: cl.subs.find(s => s.user_id === id) || null, cases, y, closed: { at: cl.at, by: cl.by }, prev: await prevOf(id, month), ...(fixed ? { f, fixed } : {}) }; }
      const [[a], rows, sub, prev] = await Promise.all([q("SELECT id, name, sec, active FROM st_users WHERE id = $1 AND role = 'agent'", [id]), mineRows(id, month), subsOf(id, month), prevOf(id, month)]); if (!a) throw no('الوكيل غير موجود.');
      return { month, agent: a, sub, cases: rows.map(r => view(r, id)).filter(Boolean).map(bare), closed: null, prev }; },
    // صفحة البيان لكل الوكلاء: أرقام فقط. قراءة واحدة عند طلب الملف، لا عند فتح الشاشة
    async bayans({ month }, { user: u }) { await log(pool, u, 'print_all', null, { name: mname(month), month });
      const cl = await q("SELECT a.user_id AS id, a.data->>'name' AS name, a.data->>'sec' AS sec, a.data->'f' AS f, a.data->'y' AS y FROM st_closed c JOIN st_closed_agents a ON a.closed_id = c.id WHERE c.month = $1 AND c.opened_at IS NULL ORDER BY (a.data->>'n')::int", [month]); if (cl.length) return { month, agents: cl };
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

    // ---------- نسخة البيانات، وتصحيح الرقم الآلي ----------
    // كل ما في القاعدة عدا الأرقام السرية وأجهزة الدخول، على أجزاء لأن للرد حدًا. after آخر ما وصل من الجزء
    async export({ part, after }, ctx) { needSure(ctx); const u = ctx.user, N = 2500, T = (n, key) => r => ({ part, rows: r, next: r.length === n ? String(r.at(-1)[key]) : '' });
      if (part === 'cases') return T(N, 'auto')(await q(`SELECT auto, coalesce(hasr, '') AS hasr, police, crime, fam, spans, holder, people, is_open, first_on::text, last_disp::text, version, created_at, updated_at, updated_by FROM st_cases WHERE auto > $1 ORDER BY auto LIMIT ${N}`, [after]));
      if (part === 'log') return T(N, 'id')(await q(`SELECT id, at, user_id, action, auto, before FROM st_log WHERE id > $1 ORDER BY id LIMIT ${N}`, [after || 0]));
      if (part === 'closed') { const r = await q('SELECT * FROM st_closed WHERE id > $1 ORDER BY id LIMIT 1', [+after || 0]); if (r[0]) r[0].agents = await q('SELECT user_id, data FROM st_closed_agents WHERE closed_id = $1 ORDER BY user_id', [r[0].id]); return T(1, 'id')(r); }
      const [users, subs, lists] = await Promise.all([q('SELECT id, code, name, sec, role, ord, active, can_see, can_fix, can_copy, can_move, created_at, last_in FROM st_users ORDER BY id'), q('SELECT user_id, month, fig, at, chg FROM st_subs ORDER BY user_id, month'), q('SELECT list, val, hidden, common, ord, at, by FROM st_lists ORDER BY ord')]);
      await log(pool, u, 'export', null, {}); ctx.later(pin1); return { part, at: new Date().toISOString(), users, subs, lists }; },
    // ---------- قضايا الوكلاء لمن مُنح الاطلاع أو التعديل ----------
    // القضية كاملة بكل مراحلها. لا أسماء أطراف، لأنها لا تصل إلى الخادم
    async cases({ id, month }) { const ag = await agents(), a = id ? ag.find(x => x.id === id) : ag.find(x => x.active) || ag[0]; if (id && !a) throw no('الوكيل غير موجود.');
      return { month, id: a ? a.id : 0, agents: people1(ag), lists: await listRows(), cases: a ? (await mineRows(a.id, month)).map(full) : [] }; },
    // البحث في كل القضايا. الشروط تجتمع، وما تُرك فارغًا لا يقيّد. والوكيل هو من عنده القضية، أو من تصرف فيها
    async seek({ q: t, crime, by, from, to, agent, state, off }) { if (from && to && from > to) throw no('تاريخ البداية بعد تاريخ النهاية.');
      const v = latin(t).trim(), x = /^(\d{1,6})\/((?:19|20)\d\d)$/.exec(v), W = [], P = [], p = a => '$' + P.push(a), N = 50;
      if (x) W.push('hasr = ' + p(x[2] + '/' + +x[1])); else if (/^\d+$/.test(v)) { const k = p(v); W.push(`((auto ~ '^[0-9]' AND strpos(auto, ${k}) > 0) OR split_part(hasr, '/', 2) LIKE ${k} || '%')`); } else if (v) W.push(`strpos(crime, ${p(v)}) > 0`);
      if (crime) W.push('crime = ' + p(crime)); if (agent) W.push('holder = ' + p(agent)); if (state !== 'all') W.push(state === 'open' ? 'is_open' : 'NOT is_open');
      if (from || to) { const d = by === 'disp' ? "s->'disp'->>'on'" : "s->>'arrived'"; W.push(`EXISTS (SELECT 1 FROM jsonb_array_elements(spans) s WHERE ${d} >= ${p(from || '0000-00-00')} AND ${d} <= ${p(to || '9999-12-31')})`); }
      const rows = await q(`SELECT ${COLS}, count(*) OVER ()::int AS total FROM st_cases ${W.length ? 'WHERE ' + W.join(' AND ') : ''} ORDER BY is_open DESC, first_on DESC, auto LIMIT ${N} OFFSET ${p(off)}`, P);
      return { total: rows[0] ? rows[0].total : 0, more: !!rows[0] && off + rows.length < rows[0].total, cases: rows.map(full) }; },
    case: ({ id }) => fileOf(id),
    // من نسخ قضية أو شاركها: يُكتب في سجل الإدارة
    async case_copy({ id, how }, { user: u }) { const [r] = await q('SELECT hasr FROM st_cases WHERE auto = $1', [id]); if (!r) throw new Refuse(404, 'gone', 'لم تعد القضية موجودة بهذا الرقم الآلي.'); await log(pool, u, 'case_copy', id, { name: hs(r.hasr), lvl: HOW[how] }); return {}; },
    // تعديل كل بيانات القضية ومراحلها. الوكلاء الذين مرت عليهم لا يتغيرون هنا. ويُسجل من عدّل، وما كان وما صار
    async fix(b, ctx) { needSure(ctx); const u = ctx.user, T = today();
      await tx(async c => { const months = await closedNow(c), { rows } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = ANY($1) ORDER BY auto FOR UPDATE`, [[...new Set([b.id, b.to])]]), r = rows.find(x => x.auto === b.id), t = b.to !== b.id && rows.find(x => x.auto === b.to);
        if (!r) throw new Refuse(404, 'gone', 'لم تعد القضية موجودة بهذا الرقم الآلي.'); if (r.version !== b.v) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر. راجعها كما هي الآن ثم أعد التعديل.');
        if (b.to !== b.id && !V.auto(b.to)) throw no('الرقم الآلي 9 أرقام.'); if (!b.hasr && r.hasr) throw no('اكتب رقم الحصر.'); if (!b.hasr && b.spans.at(-1).disp) throw no('اكتب رقم الحصر قبل التصرف.');
        if (t) throw no('الرقم الآلي ' + b.to + ' مسجل لقضية أخرى: ' + hs(t.hasr) + '.'); if (b.spans.length !== r.spans.length || b.spans.some((s, i) => s.moves.length !== (r.spans[i].moves || []).length)) throw no('تغيرت مراحل القضية. أعد فتحها.');
        const spans = r.spans.map((o, i) => { const s = b.spans[i]; return { ...o, type: s.type, src: s.src, arrived: s.arrived, moves: (o.moves || []).map((v, k) => ({ ...v, on: s.moves[k] })), disp: s.disp && dispOf(s.disp), act: s.act, actOn: s.actOn, why: s.why }; });
        spans.forEach((s, i) => { const P = spans[i - 1], end = s.disp ? s.disp.on : T, at = spans.length > 1 ? ' (الورود ' + (i + 1) + ')' : '';
          if (s.arrived > T || (P && s.arrived < P.disp.on)) throw no('راجع تاريخ الورود' + at + ': لا يتجاوز اليوم، ولا يسبق التصرف الذي قبله.');
          if (i && s.type !== 's') throw no('العودة الثانية للقضية نوعها استيفاء دائمًا.'); let d = s.arrived; for (const v of s.moves) { if (v.on < d || v.on > end) throw no('راجع تاريخ الإحالة' + at + ': بعد الورود والإحالة التي قبله، وقبل التصرف.'); d = v.on; }
          if (!s.disp && i < spans.length - 1) throw no('عادت القضية للاستيفاء بعد هذا التصرف، فلا يُلغى.'); if (s.disp && (s.disp.on > T || s.disp.on < d)) throw no('راجع تاريخ التصرف' + at + ': لا يسبق الورود ولا الإحالة، ولا يتجاوز اليوم.');
          if (s.disp && s.disp.main && s.disp.main === b.hasr) throw no('لا تُضم القضية إلى نفسها.'); const n = [s.act, s.actOn, s.why].filter(Boolean).length; if (n % 3) throw no('آخر إجراء' + at + ': اكتب الإجراء وتاريخه وسبب البقاء معًا، أو اتركها كلها فارغة.');
          if (n && (s.actOn < s.arrived || s.actOn > T)) throw no('راجع تاريخ آخر إجراء' + at + ': لا يسبق الورود ولا يتجاوز اليوم.'); });
        const old = { hasr: r.hasr, police: r.police, crime: r.crime, fam: r.fam, spans: r.spans }, n = { hasr: b.hasr, police: b.police.trim(), crime: b.crime, fam: b.fam, spans }, names = new Map((await c.query('SELECT id, name FROM st_users WHERE id = ANY($1)', [r.people])).rows.map(x => [x.id, x.name])), diff = diffOf(old, n, id => names.get(id) || '');
        if (!diff.length && b.to === b.id) throw no('لم يتغير شيء.');
        // شهر مقفل: لا تتغير أرقامه، ولا بيانات مرحلة انتهت فيه. والباقية فيه تُصحح، وكشفه محفوظ كما طُبع
        shut(months, r.spans, spans, r.hasr); const top = diff.some(x => x.i === -1) || b.to !== b.id, bad = r.spans.find((s, i) => s.disp && months.includes(s.disp.on.slice(0, 7)) && (diff.some(x => x.i === i) || (top && i === r.spans.length - 1)));
        if (bad) throw new Refuse(422, 'closed', 'القضية متصرف فيها في شهر ' + mname(bad.disp.on.slice(0, 7)) + '، وهو مقفل. إن كان التعديل لازمًا فاطلب من مدير النيابة إعادة فتحه.');
        await c.query("UPDATE st_cases SET auto = $13, hasr = nullif($2, ''), police = $3, crime = $4, fam = $5, spans = $6, holder = $7, people = $8, is_open = $9, first_on = $10, last_disp = $11, version = version + 1, updated_at = now(), updated_by = $12 WHERE auto = $1", [b.id, n.hasr, n.police, n.crime, n.fam, JSON.stringify(spans), ...derive(spans), u.id, b.to]);
        // تغيير الرقم الآلي سطر مستقل: يقرؤه جهاز الوكيل لينقل الأسماء المحفوظة عليه إلى الرقم الصحيح
        if (b.to !== b.id) await log(c, u, 'fix_auto', b.to, { from: b.id, people: r.people, name: (b.id[0] === 'N' ? '' : b.id + ' إلى ') + b.to });
        if (diff.length) await log(c, u, 'fix', b.to, { ...old, name: hs(n.hasr), diff: diff.map(x => [x.f, x.a, x.b]) }); (ctx.touch ||= []).push(...r.people);
      }).catch(e => { if (e.code === '23505') throw no('رقم الحصر أو الرقم الآلي مسجل لقضية أخرى.'); throw e; });
      return fileOf(b.to); },

    // ---------- البداية ----------
    // ما أُضيف للتجربة: يُعرض قبل المسح، ولا يُمسح إلا ما عُرض. يبقى مدير النظام والمدير ونوابه ومستخدمو النماذج والقوائم والإعدادات
    async reset_info() { const [ag, [n]] = await Promise.all([q("SELECT u.code, u.active, u.created_at AS at, u.last_in, (SELECT count(*)::int FROM st_cases c WHERE c.people @> ARRAY[u.id]) AS n FROM st_users u WHERE role = 'agent' ORDER BY ord, id"),
        q("SELECT (SELECT count(*)::int FROM st_cases) AS cases, (SELECT count(*)::int FROM st_subs) AS subs, (SELECT count(*)::int FROM st_closed) AS closed, (SELECT count(*)::int FROM st_notes) AS notes, (SELECT count(*)::int FROM st_log) AS log, (SELECT count(*)::int FROM st_lists) AS lists, (SELECT count(*)::int FROM st_closed WHERE office ? 'fixed') AS fixed")]);
      const keep = await q("SELECT code, name, role FROM st_users WHERE role <> 'agent' ORDER BY ord, id"); return { agents: ag, ...n, keep }; },
    async reset(b, ctx) { needSure(ctx); const u = ctx.user;
      await tx(async c => { await c.query('SELECT pg_advisory_xact_lock($1)', [GATE]); await c.query('LOCK TABLE st_users, st_cases IN SHARE ROW EXCLUSIVE MODE'); const { rows: [n] } = await c.query("SELECT (SELECT count(*)::int FROM st_users WHERE role = 'agent') AS a, (SELECT count(*)::int FROM st_cases) AS k, (SELECT count(*)::int FROM st_closed WHERE office ? 'fixed') AS f");
        if (n.f) throw new Refuse(409, 'done', 'بدأ العمل بعد تحميل ملف البداية، فلم يعد المسح متاحًا.'); if (n.a !== b.agents || n.k !== b.cases) throw new Refuse(409, 'stale', 'تغير الموجود منذ عرضه. راجع القائمة من جديد.');
        // سجل الإدارة يبدأ من جديد، لأن الأسماء كانت تُكتب فيه قبل الرموز
        for (const t of ['st_closed_agents', 'st_closed', 'st_subs', 'st_marks', 'st_notes', 'st_cases', 'st_chain', 'st_log']) await c.query('DELETE FROM ' + t);
        await c.query("DELETE FROM st_sessions WHERE user_id IN (SELECT id FROM st_users WHERE role = 'agent')"); await c.query("DELETE FROM st_users WHERE role = 'agent'"); await log(c, u, 'reset', null, { name: n.a + ' حساب وكيل و' + n.k + ' قضية' }); });
      ctx.later(pin1); return DO.users(); },
    // ملف البداية مرة واحدة: رموز الوكلاء بترتيب الأقدمية، وأرقام الشهر السابق مجمعة [باقية، تصرفها، واردة، تصرفها]، وما بقي منه قضيةً قضية. لا أسماء فيه
    async opening(b, ctx) { needSure(ctx); const u = ctx.user, end = K.range(b.month).e, next = K.shift(b.month, 1); if (end >= today()) throw no('شهر الأرقام المجمعة لم ينتهِ بعد.');
      if (new Set(b.agents.map(a => a.code)).size !== b.agents.length) throw no('رمز مكرر في الملف.'); const H = b.cases.map(x => x.hasr).filter(Boolean); if (new Set(H).size !== H.length) throw no('رقم حصر مكرر في الملف.'); if (b.cases.some(x => x.arrived > end)) throw no('في الملف قضية وردت بعد ' + mname(b.month) + '.');
      const figs = new Map(b.agents.map(a => [a.code, Object.fromEntries(['w', 's'].map(t => { const [A, B, D, E] = a[t]; return [t, { ...K.derive(A, B, D, E), joined: 0, moved: 0 }]; }))]));
      for (const a of b.agents) for (const t of ['w', 's']) { const n = b.cases.filter(x => x.code === a.code && x.type === t).length, I = figs.get(a.code)[t].I; if (n !== I) throw no('الباقي عند ' + a.code + ' في ' + CFG.types[t] + ' ' + I + '، وقضاياه في الملف ' + n + '.'); } if (b.cases.some(x => !figs.has(x.code))) throw no('في الملف قضية لرمز غير موجود فيه.');
      const n = await tx(async c => { await c.query('SELECT pg_advisory_xact_lock($1)', [GATE]); await c.query('LOCK TABLE st_users, st_cases IN SHARE ROW EXCLUSIVE MODE'); const has = async s => (await c.query(s + ' LIMIT 1')).rowCount; if (await has("SELECT 1 FROM st_closed WHERE office ? 'fixed'")) throw new Refuse(409, 'done', 'حُمّل ملف البداية من قبل.'); if (await has("SELECT 1 FROM st_users WHERE role = 'agent'") || await has('SELECT 1 FROM st_cases') || await has('SELECT 1 FROM st_closed')) throw no('في التطبيق وكلاء أو قضايا من التجربة. امسحها أولًا.');
        // بلا رقم سري: لا يدخل أحد بالرمز حتى يُصدر له مدير النظام رقمًا مؤقتًا
        const { rows } = await c.query("INSERT INTO st_users (name, role, ord, code, salt, hash) SELECT code, 'agent', n, code, md5(random()::text), '' FROM unnest($1::text[]) WITH ORDINALITY AS x (code, n) RETURNING id, code", [b.agents.map(a => a.code)]), id = new Map(rows.map(x => [x.code, x.id]));
        await insertMany(c, b.cases.map((x, i) => ({ auto: 'N' + String(i + 1).padStart(8, '0'), hasr: x.hasr, police: '', crime: x.crime || CFG.OTHER, fam: x.fam, spans: [{ type: x.type, agent: id.get(x.code), src: 'new', arrived: x.arrived || end, moves: [], disp: null, act: '', actOn: '', why: '' }] })));
        const sum = t => { const S = b.agents.map(a => figs.get(a.code)[t]), g = k => S.reduce((q, f) => q + f[k], 0); return { m: b.month, ...K.derive(g('A'), g('B'), g('D'), g('E')), joined: 0, moved: 0 }; }, total = Object.fromEntries(['w', 's'].map(t => [t, [sum(t), ...[1, 2].map(i => ({ m: K.shift(b.month, -i), ...K.derive(0, 0, 0, 0), joined: 0, moved: 0, none: true }))]]));
        const rowsOf = Object.fromEntries(b.agents.map(a => { const f = figs.get(a.code); return [id.get(a.code), { ...f, entered: f.w.D + f.s.D, fig: ['w', 's'].map(t => [f[t].A, f[t].B, f[t].D, f[t].E].join(',')).join('|') }]; }));
        const office = { fixed: true, report: { m: b.month, rows: rowsOf, total }, agents: b.agents.map(a => ({ id: id.get(a.code), name: a.code, active: true })), subs: [] }, { rows: [x] } = await c.query('INSERT INTO st_closed (month, by, office) VALUES ($1, $2, $3) RETURNING id', [b.month, u.id, JSON.stringify(office)]), y = Array.from({ length: +b.month.slice(5) }, () => ['', '']);
        const data = b.agents.map((a, k) => { const f = figs.get(a.code); return { user_id: id.get(a.code), data: { n: k, name: a.code, sec: '', active: true, fixed: true, f, y: [...y.slice(0, -1), ['w', 's'].map(t => f[t].G ? f[t].rate : '')], cases: [] } }; });
        await c.query('INSERT INTO st_closed_agents (closed_id, user_id, data) SELECT $1, user_id, data FROM jsonb_to_recordset($2::jsonb) AS x (user_id int, data jsonb)', [x.id, JSON.stringify(data)]); await log(c, u, 'opening', null, { name: b.agents.length + ' رمزًا، وأرقام ' + mname(b.month) + '، و' + b.cases.length + ' قضية باقية', month: b.month }); return b.cases.length; });
      ctx.later(pin1); return { ...(await DO.users()), n, next }; },

    // ---------- إدارة المستخدمين ----------
    async users() {
      const [us, tr, [st]] = await Promise.all([q(`SELECT u.id, u.code, u.must, u.last_in, u.name, u.sec, u.role, u.active, u.hash = '' AS nopin, u.can_see AS see, u.can_fix AS fix, u.can_copy AS copy, u.can_move AS move, (SELECT count(*)::int FROM st_cases c WHERE c.holder = u.id AND c.is_open) AS open FROM st_users u ORDER BY (role <> 'agent') DESC, ord, id`),
        q("SELECT DISTINCT substr(key, 3, 24) AS k FROM st_tries WHERE until > now() AND ((key LIKE 'u:%' AND n >= $1) OR (key LIKE 'd:%' AND n >= $2))", [TRIES, DAY_TRIES]), q("SELECT 1 FROM st_closed WHERE office ? 'fixed' LIMIT 1")]), L = new Set(tr.map(x => x.k));
      return { users: us.map(u => ({ ...u, locked: L.has(cKey(u.code)) })), begun: !!st }; },
    async user_add(b, ctx) { const u = ctx.user; if (b.role === 'admin') needSure(ctx); const ag = b.role === 'agent', name = b.name.trim(); if (ag && (name || b.sec || b.code)) throw no('اسم الوكيل يبقى على الجهاز، ولا يُرسل إلى الخادم. ورمزه يُعطى تلقائيًا.'); if (!ag && !name) throw no('اكتب الاسم.'); const s = await newPin(), r = await tx(async c => { await c.query('LOCK TABLE st_users IN SHARE ROW EXCLUSIVE MODE'); const code = b.code.trim() ? askCode(b.code) : await nextCode(c, b.role);
        const { rows: [x] } = await c.query(`INSERT INTO st_users (name, sec, role, ord, code, salt, hash) VALUES ($1, $2, $3, (SELECT coalesce(max(ord), 0) + 1 FROM st_users), $4, $5, $6) RETURNING id, code`, [ag ? code : name, b.sec.trim(), b.role, code, s.salt, s.hash]);
        await log(c, u, 'user_add', null, { id: x.id, code, name: ag ? code : name, role: b.role }); return x; }).catch(codeTaken);
      return { ...(await DO.users()), code: r.code, pin: s.pin, id: r.id }; },
    // كل تعديل على المستخدمين يمر من قفل واحد، فلا يوقف مديران بعضهما في اللحظة نفسها ولا يبقى النظام بلا مدير
    async user_edit(b, ctx) { const u = ctx.user, code = askCode(b.code);
      await tx(async c => { await c.query('LOCK TABLE st_users IN SHARE ROW EXCLUSIVE MODE'); const { rows: [me] } = await c.query("SELECT 1 FROM st_users WHERE id = $1 AND active AND role = 'admin'", [u.id]); if (!me) throw new Refuse(403, 'role', 'هذه الصفحة ليست ضمن صلاحيتك.');
        const { rows: [o] } = await c.query('SELECT id, code, name, sec, role, active FROM st_users WHERE id = $1', [b.id]); if (!o) throw no('المستخدم غير موجود.'); const ag = o.role === 'agent';
        if (ag !== (b.role === 'agent')) throw no('لا ينتقل الحساب من وكيل إلى غيره ولا العكس، لأن الرمز لا يتغير. أوقفه وأضف حسابًا جديدًا.'); if (ag && (b.name || b.sec)) throw no('اسم الوكيل يبقى على الجهاز، ولا يُرسل إلى الخادم.'); if (ag && code !== o.code) throw no('رمز الوكيل ثابت لا يتغير.'); if (!ag && !b.name.trim()) throw no('اكتب الاسم.');
        if (o.code !== code || o.role !== b.role || o.active !== b.active) needSure(ctx);
        if (b.id === u.id && (b.role !== 'admin' || !b.active)) throw no('لا توقف حسابك ولا تغير صلاحيتك بنفسك.');
        if (o.role === 'admin' && o.active && (b.role !== 'admin' || !b.active) && !(await c.query("SELECT 1 FROM st_users WHERE role = 'admin' AND active AND id <> $1 LIMIT 1", [b.id])).rowCount) throw no('هذا آخر مدير للنظام، فلا يُوقف ولا تتغير صلاحيته.');
        await c.query('UPDATE st_users SET name = $2, sec = $3, role = $4, active = $5, code = $6, can_see = can_see AND role = $4, can_fix = can_fix AND role = $4, can_copy = can_copy AND role = $4, can_move = can_move AND role = $4 WHERE id = $1', [b.id, ag ? code : b.name.trim(), b.sec.trim(), b.role, b.active, code]);
        if (!b.active || o.role !== b.role) { await c.query('DELETE FROM st_sessions WHERE user_id = $1', [b.id]); await c.query('DELETE FROM st_push WHERE user_id = $1', [b.id]); } await log(c, u, o.active && !b.active ? 'user_stop' : !o.active && b.active ? 'user_start' : 'user_edit', null, o); }).catch(codeTaken);
      return DO.users(); },
    async user_code(b, ctx) { needSure(ctx); const u = ctx.user, s = await newPin(), r = await tx(async c => { const { rows: [x] } = await c.query('UPDATE st_users SET salt = $2, hash = $3, must = true WHERE id = $1 RETURNING code', [b.id, s.salt, s.hash]); if (!x) throw no('المستخدم غير موجود.'); await c.query('DELETE FROM st_sessions WHERE user_id = $1', [b.id]); await c.query('DELETE FROM st_push WHERE user_id = $1', [b.id]); await c.query('DELETE FROM st_devices WHERE user_id = $1', [b.id]); await log(c, u, 'user_code', null, { id: b.id, code: x.code }); return x; }); await opened(b.id, r.code); return { ...(await DO.users()), code: r.code, pin: s.pin, id: b.id }; },
    // صلاحية الاطلاع والتعديل لكل مستخدم، وتُقرأ مع كل طلب فيسري إيقافها فورًا
    async user_can(b, ctx) { needSure(ctx); const u = ctx.user; if ((b.fix || b.copy || b.move) && !b.see) throw no('التعديل والنسخ والإحالة تشمل الاطلاع.');
      await tx(async c => { const { rows: [o] } = await c.query('SELECT id, name, role, can_see, can_fix, can_copy, can_move FROM st_users WHERE id = $1 FOR UPDATE', [b.id]); if (!o) throw no('المستخدم غير موجود.'); if (b.see && o.role === 'forms') throw no('صلاحية «النماذج فقط» لا تفتح الإحصائية.');
        if (o.can_see === b.see && o.can_fix === b.fix && o.can_copy === b.copy && o.can_move === b.move) return; await c.query('UPDATE st_users SET can_see = $2, can_fix = $3, can_copy = $4, can_move = $5 WHERE id = $1', [b.id, b.see, b.fix, b.copy, b.move]);
        await log(c, u, 'user_can', null, { id: b.id, name: o.name, lvl: [b.see && 'الاطلاع', b.fix && 'التعديل', b.copy && 'النسخ والمشاركة', b.move && 'إحالة القضايا'].filter(Boolean).join('، ') || 'بلا صلاحية', was: [o.can_see, o.can_fix, o.can_copy, o.can_move] }); }); return DO.users(); },
    async user_unlock(b, { user: u }) { const [x] = await q('SELECT code FROM st_users WHERE id = $1', [b.id]); if (!x) throw no('المستخدم غير موجود.'); await opened(b.id, x.code); await log(pool, u, 'user_unlock', null, { id: b.id, code: x.code }); return DO.users(); },
    async user_order({ ids }, { user: u }) { await tx(async c => { await c.query('UPDATE st_users u SET ord = x.n FROM unnest($1::int[]) WITH ORDINALITY AS x (id, n) WHERE u.id = x.id AND u.role = \'agent\'', [ids]); await log(c, u, 'user_order', null, { ids }); }); return DO.users(); },
    // سجل الإدارة: من غيّر حسابًا ومتى. لا أرقام سرية فيه
    async log({ group, before }) { const L = await q(`SELECT l.id::int AS id, l.at, l.action, a.name AS by, coalesce(t.name, l.before->>'name', '') AS who, coalesce(l.before->>'code', '') AS code, (l.before->>'n')::int AS n, l.before->>'lock' AS lock, l.before->>'old' AS old, l.before->>'lvl' AS lvl
        FROM st_log l LEFT JOIN st_users a ON a.id = l.user_id LEFT JOIN st_users t ON t.id = (l.before->>'id')::int WHERE l.action = ANY($1) AND ($2 = 0 OR l.id < $2) ORDER BY l.id DESC LIMIT 61`, [group === 'all' ? Object.values(GROUPS).flat() : GROUPS[group], before]); return { log: L.slice(0, 60), more: L.length > 60 }; },
    check: () => check(),
    // ومعها آخر الشهور المقفلة، لقسم «الاعتماد» في الإدارة
    settings: () => panel(),
    // موعد التذكير يُكتب في مخزن الملفات أيضًا، فيقرؤه المؤقت كل 10 دقائق دون أن يوقظ القاعدة
    async settings_set({ wm, late }, { user: u }) { const o = await settings(), str = x => JSON.stringify({ on: x.on, at: x.at, d: x.d, h: x.h }), nw = { on: late.on, h: late.h, ...(late.at === o.late.at ? { at: o.late.at, d: o.late.d } : lateSet(late.at, o.late)) }, lt = str(nw);
      // التاريخ الذي اختير الآن لا يكون قد مضى. وما حُفظ سابقًا يبقى، لأنه يتكرر
      if (late.on && (late.at !== o.late.at || late.h !== o.late.h)) { const n = Date.now() + 3 * 36e5, day = late.at && late.at !== o.late.at ? late.at : lateNext(o.late, Date.now()).slice(0, 10); if (Date.parse(day + 'T' + String(late.h).padStart(2, '0') + ':00:00Z') <= n) throw no('هذا الموعد مضى. اختر تاريخًا وساعة بعد الآن.'); if (Date.parse(day) > n + 366 * 864e5) throw no('اختر تاريخًا خلال سنة من اليوم.'); }
      if (notify) await notify.setLate(nw);
      await tx(async c => { const set = (k, v) => c.query('INSERT INTO st_settings (key, val) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET val = $2, at = now()', [k, v]);
        if (wm !== o.wm) { await set('wm', wm ? '1' : '0'); await log(c, u, 'set_wm', null, { name: wm ? 'تشغيل' : 'تعطيل' }); } if (lt !== str(o.late)) { await set('late', lt); await log(c, u, 'set_late', null, { name: nw.on ? (nw.at ? 'من ' + nw.at.replace(/-/g, '/') : 'يوم ' + nw.d) + ' الساعة ' + nw.h + ':00، كل شهر' : 'إيقاف' }); } });
      wmAt = 0; return panel(); },
    // إحالة قضية واحدة إلى وكيل آخر، لمن مُنح «إحالة القضايا». لا إحالة جماعية
    async case_move(b, ctx) { needSure(ctx); const u = ctx.user, to = await target(b.to);
      await tx(async c => { const months = await closedNow(c), { rows: [r] } = await c.query(`SELECT ${COLS} FROM st_cases WHERE auto = $1 FOR UPDATE`, [b.id]);
        if (!r) throw new Refuse(404, 'gone', 'لم تعد القضية موجودة بهذا الرقم الآلي.'); if (r.version !== b.v) throw new Refuse(409, 'stale', 'عُدّلت القضية من جهاز آخر. راجعها كما هي الآن ثم أعد الإحالة.');
        const spans = structuredClone(r.spans), s = spans.at(-1), from = r.holder; if (s.disp) throw no('القضية متصرف فيها، فلا تُحال.'); if (from === b.to) throw no('القضية عند هذا الوكيل الآن.'); checkOn(r, s, b.on); (s.moves ||= []).push({ from, to: b.to, on: b.on }); shut(months, r.spans, spans, r.hasr);
        await c.query('UPDATE st_cases SET spans = $2, holder = $3, people = $4, is_open = $5, first_on = $6, last_disp = $7, version = version + 1, updated_at = now(), updated_by = $8 WHERE auto = $1', [r.auto, JSON.stringify(spans), ...derive(spans), u.id]);
        const { rows: [f] } = await c.query('SELECT name FROM st_users WHERE id = $1', [from]); await log(c, u, 'case_move', r.auto, { spans: r.spans, name: r.hasr ? hs(r.hasr) : 'بلا رقم حصر', lvl: 'من ' + f.name + ' إلى ' + to.name }); (ctx.touch ||= []).push(from); });
      return fileOf(b.id); }
  };

  // نقطة الدخول الوحيدة
  async function run(body, ctx) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.action !== 'string' || !Object.hasOwn(SHAPES, body.action)) throw new Refuse(400, 'bad', 'طلب غير معروف.');
    const { action, ...b } = body, user = ['login', 'setup', 'recover', 'logout'].includes(action) ? null : await userOf(ctx.token), need = NEEDS[action];
    if (need) {
      if (!user) throw new Refuse(401, 'signin', 'انتهت مدة الدخول. ادخل من جديد.');
      if (user.must) throw new Refuse(403, 'change', 'غيّر الرقم السري المؤقت أولًا.');
      if (!user.fresh) throw new Refuse(401, 'again', 'مضت مدة على دخولك. ادخل من جديد لفتح الإحصائية.');
      const boss = ['manager', 'deputy', 'admin'].includes(user.role);
      if (!(need === 'office' ? boss : need === 'see' ? canSee(user) : need === 'fix' ? canFix(user) : need === 'copy' ? canCopy(user) : need === 'move' ? canMove(user) : need === 'sure' ? boss || canFix(user) || canMove(user) : user.role === need)) throw new Refuse(403, 'role', 'هذه الصفحة ليست ضمن صلاحيتك.');
      if (user.old) await q('UPDATE st_sessions SET seen_at = now() WHERE token_hash = $1', [sha(ctx.token)]);
    }
    if (READS.has(action)) { const rows = await listRows(); ALL = CFG.merge(rows).ALL; }      // لا انتظار بين هذا السطر والفحص
    if (action === 'log' && !Object.keys(b).length) Object.assign(b, { group: 'all', before: 0 });
    if (!fits(b, SHAPES[action])) throw new Refuse(400, 'fields', 'في الطلب حقل غير مسموح أو قيمة غير صحيحة.');
    // ما بعد الرد: لا ينتظره المستخدم، ولا يفشل الحفظ بسببه
    const later = f => { const p = Promise.resolve().then(f).catch(e => console.error('later', e.message)); if (ctx.waitUntil) ctx.waitUntil(p); }, c = { ...ctx, user, later }, r = await DO[action](b, c); if (WM.has(action)) r.wm = await wmOn();
    if (notify && MOVES.has(action)) later(() => notify.touched([user.role === 'agent' ? user.id : 0, b.to, b.from, ...(c.touch || [])].filter(Boolean), async (uid, month) => (await mineRows(uid, month)).map(x => view(x, uid)).filter(Boolean)));
    return r;
  }
  return run;
}
