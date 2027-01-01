// حساب الإحصائية فقط: لا يعرف من أين تأتي البيانات ولا أين تُحفظ، فيُنقل كما هو إلى أي خادم.
// القضية: { id: الرقم الآلي, hasr, police, crime, fam, spans: [...] }
// كل ورود (أول مرة، أو عودة للاستيفاء) سجل في spans:
//   { type:'w'|'s', agent: أول وكيل, src, arrived, moves:[{from,to,on}], disp:null|{kind,on,main}, act, actOn, why }
// التواريخ كلها نص بصيغة YYYY-MM-DD، والمقارنة بالنص صحيحة.
(function (G) {
  const pad = n => String(n).padStart(2, '0');
  function range(m) { const [y, k] = m.split('-').map(Number); return { s: m + '-01', e: m + '-' + pad(new Date(Date.UTC(y, k, 0)).getUTCDate()) }; }
  function shift(m, n) { const [y, k] = m.split('-').map(Number), d = new Date(Date.UTC(y, k - 1 + n, 1)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1); }
  const byDate = sp => (sp.moves || []).map((x, i) => [x, i]).sort((a, b) => a[0].on < b[0].on ? -1 : a[0].on > b[0].on ? 1 : a[1] - b[1]).map(x => x[0]);
  // من كانت القضية عنده في نهاية يوم معين
  function holderAt(sp, day) { let h = sp.agent; for (const v of byDate(sp)) if (v.on <= day) h = v.to; return h; }
  const holder = sp => holderAt(sp, '9999-12-31');
  const last = c => c.spans[c.spans.length - 1];

  // كل ما يدخل في إحصائية الشهر، ولمن يُحسب
  function items(cases, m) {
    const { s, e } = range(m), before = range(shift(m, -1)).e, out = [];
    for (const c of cases) c.spans.forEach((sp, i) => {
      const on = sp.disp ? sp.disp.on : '';
      if (sp.arrived > e || (on && on < s)) return;
      const done = !!on && on <= e, who = holderAt(sp, done ? on : e);
      const old = sp.arrived < s;                                   // باقية من الشهر السابق على مستوى النيابة
      const oldMine = old && holderAt(sp, before) === who;          // وباقية عند الوكيل نفسه؛ وإلا فهي واردة إليه
      out.push({ c, sp, i, type: sp.type, done, who, old, oldMine, moved: old && !oldMine });
    });
    return out;
  }
  // A باقية  B تصرفها  C باقيها | D واردة  E تصرفها  F باقيها | G المجموع  H التصرف الكلي  I الباقي الكلي
  function derive(A, B, D, E) { const G = A + D, H = B + E; return { A, B, C: A - B, D, E, F: D - E, G, H, I: G - H, rate: G ? H / G : null }; }
  function sum(list, key) {
    let A = 0, B = 0, D = 0, E = 0, joined = 0, moved = 0;
    for (const x of list) { if (x[key]) { A++; if (x.done) B++; } else { D++; if (x.done) E++; } if (x.done && x.sp.disp.main) joined++; if (x.moved) moved++; }
    return Object.assign(derive(A, B, D, E), { joined, moved });
  }
  const forAgent = (its, who, type) => sum(its.filter(x => x.who === who && x.type === type), 'oldMine');
  const forOffice = (its, type) => sum(its.filter(x => x.type === type), 'old');   // كل قضية مرة واحدة
  const figKey = (its, who) => ['w', 's'].map(t => { const f = forAgent(its, who, t); return [f.A, f.B, f.D, f.E].join(','); }).join('|');
  const rateText = r => r === null ? '-' : r === 1 ? '100%' : r === 0 ? '0%' : (r * 100).toFixed(2) + '%';
  // تقرير النيابة لشهر: أرقام كل وكيل، ومجموع النيابة لثلاثة أشهر، وعدد ما أدخله كل وكيل
  function report(cases, m, ids) {
    const its = items(cases, m), out = { m, rows: {}, total: {} };
    for (const id of ids) out.rows[id] = { w: forAgent(its, id, 'w'), s: forAgent(its, id, 's'), entered: its.filter(x => x.who === id && !x.oldMine).length, fig: figKey(its, id) };
    for (const t of ['w', 's']) out.total[t] = [0, 1, 2].map(i => Object.assign({ m: shift(m, -i) }, forOffice(i ? items(cases, shift(m, -i)) : its, t)));
    return out;
  }
  // بيانات كل الوكلاء لشهر: أرقامه، ونسب التصرف من أول السنة حتى ذلك الشهر (نص فارغ لشهر بلا قضايا)
  function bayans(cases, m, ids) {
    const months = Array.from({ length: +m.slice(5) }, (_, i) => m.slice(0, 5) + pad(i + 1)), Y = months.map(x => items(cases, x)), by = its => { const o = {}; for (const x of its) (o[x.who] = o[x.who] || []).push(x); return o; }, G = Y.map(by), out = {};
    for (const id of ids) { const f = {}; for (const t of ['w', 's']) f[t] = forAgent(G[G.length - 1][id] || [], id, t); out[id] = { f, y: G.map(g => ['w', 's'].map(t => { const r = forAgent(g[id] || [], id, t); return r.G ? r.rate : ''; })) }; }
    return out;
  }
  const api = { bayans, report, range, shift, holderAt, holder, last, items, derive, sum, forAgent, forOffice, figKey, rateText };
  G.CALC = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
