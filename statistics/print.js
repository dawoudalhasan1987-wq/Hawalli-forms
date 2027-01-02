// الكشوف المطبوعة: تُرسم على الجهاز نفسه، ومنها المعاينة وملف PDF. ورقة A4 بالعرض.
(function (G) {
// التصميم: «بني ذهبي». المقاسات بالبكسل على ورقة 1123 × 794.
  const W = 1123, H = 794, L = 42, R = W - 42, TW = R - L, K = G.CALC;
  const INK = '#2a241c', AC = '#8a6a3a', SOFT = '#faf6ee', MID = '#eee2cb', HB = '#efe4cf', HC = '#3b2c14', LN = '#cdbb98';
  const F = (s, w) => (w || 600) + ' ' + s + 'px CA, CL, sans-serif', FE = (s, w) => w + ' ' + s + 'px PL, sans-serif';
  const END = 690;                              // آخر ما يصل إليه الجدول فوق التوقيع
  let dg = x => String(x), IMG = {};
  const slash = d => d ? d.split('-').join('/') : '', pct = r => K.rateText(r);
  function text(c, s, x, y, size, o = {}) { c.font = o.f || F(size, o.w); c.textAlign = o.a || 'center'; c.fillStyle = o.color || INK; c.textBaseline = 'alphabetic'; c.fillText(dg(s), x, y); }
  function box(c, x, y, w, h, fill, lw = 1.5, r = 7.5) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = AC; c.lineWidth = lw; c.stroke(); }
  function wrap(c, s, w) { const out = []; let l = ''; for (const t of dg(s).split(' ')) { const n = l ? l + ' ' + t : t; if (c.measureText(n).width > w && l) { out.push(l); l = t; } else l = n; } if (l) out.push(l); return out; }
  const NUM = 20, nameLines = (c, L, w, z) => { c.font = F(z, 600); return L.flatMap((x, i) => wrap(c, x, w - NUM - 11).map((t, k) => [k ? 0 : i + 1, t])); };
  // خلية: يلتف النص، ثم يصغر الخط إن لم يتسع
  function cell(c, s, x, y, w, h, o = {}) {
    if (o.fill) { c.fillStyle = o.fill; c.fillRect(x, y, w, h); }
    c.strokeStyle = o.line || LN; c.lineWidth = .8; c.strokeRect(x, y, w, h);
    if (s === '' || s == null) return;
    // رقم الحصر ومعه «حصر حولي» وتحته الآلي، أو رقم القيد وتحته نوعه: أسطر في وسط الخانة، وكل سطر قطع [النص، الوزن، المقاس، اللون]
    if (s.S) { const H = s.S.map((_, i) => i ? 13 : 15), T = H.reduce((a, b) => a + b, 0); let yy = y + (h - T) / 2; c.textBaseline = 'middle'; c.textAlign = 'right';
      s.S.forEach((L, i) => { let k = 1, W; const m = () => { W = L.map(g => { c.font = F(g[2] * k, g[1]); return c.measureText(dg(g[0])).width; }); return W.reduce((a, b) => a + b, 0) + 4 * (L.length - 1); }; let t = m(); while (t > w - 6 && k > .7) { k -= .03; t = m(); } let X = x + w / 2 + t / 2; L.forEach((g, q) => { c.font = F(g[2] * k, g[1]); c.fillStyle = g[3]; c.fillText(dg(g[0]), X, yy + H[i] / 2); X -= W[q] + 4; }); yy += H[i]; }); return; }
    // أكثر من اسم: كل اسم في سطر وبرقم، بالحجم المعتاد
    if (s.L) { const z = s.z, lh = s.lh, N = nameLines(c, s.L, w, z); let yy = y + h / 2 - (N.length - 1) * lh / 2; c.textBaseline = 'middle'; c.textAlign = 'right'; for (const [n, t] of N) { if (n) { c.font = F(z, 800); c.fillStyle = AC; c.fillText(dg(n + '.'), x + w - 9, yy); } c.font = F(z, o.w); c.fillStyle = INK; c.fillText(dg(t), x + w - 9 - NUM, yy); yy += lh; } return; }
    if (s.flow) s = s.flow;
    if (s === 0 && dg(0) !== '0') o = Object.assign({}, o, { w: 800, size: (o.size || 13) + 4 });          // الصفر العربي نقطة صغيرة، فيُكبَّر ليظهر في الطباعة
    const pad = o.a === 'right' ? 14 : 8; let z = o.size || 13, T; for (; ; z -= .5) { c.font = F(z, o.w); T = wrap(c, String(s), w - pad); if (z <= 7.5 || (T.length * z * 1.3 <= h && T.every(t => c.measureText(t).width <= w - pad + 2))) break; }
    c.fillStyle = o.color || INK; c.textAlign = o.a || 'center'; c.textBaseline = 'middle';
    const lh = z * 1.3, y0 = y + h / 2 - (T.length - 1) * lh / 2 + z * .05, tx = o.a === 'right' ? x + w - 9 : x + w / 2;
    T.forEach((t, i) => c.fillText(t, tx, y0 + i * lh));
  }
  // صف من اليمين إلى اليسار
  function row(c, right, y, h, ws, vals, o = {}) { let x = right; vals.forEach((v, i) => { x -= ws[i]; cell(c, v, x, y, ws[i], h, Object.assign({}, o, o.each ? o.each(i) : {})); }); }
  const HEAD = { fill: HB, color: HC, line: AC, w: 800 }, SUM = { fill: MID, w: 800 };
  const outline = (c, right, y, w, h) => { c.strokeStyle = AC; c.lineWidth = 1.7; c.strokeRect(right - w, y, w, h); };
  const thick = (c, right, y, w) => { c.strokeStyle = AC; c.lineWidth = 1.5; c.beginPath(); c.moveTo(right, y); c.lineTo(right - w, y); c.stroke(); };
  const h3 = (c, s, right, y) => { c.fillStyle = AC; c.fillRect(right - 6, y, 6, 20); text(c, s, right - 15, y + 16, 16, { w: 800, a: 'right' }); };
  function img(c, im, x, y, h, a) { const w = im.naturalWidth * h / im.naturalHeight; c.drawImage(im, a === 'right' ? x - w : x - w / 2, y, w, h); return w; }

  // الترويسة والعنوان والتذييل
  function frame(c, n, N, title, per, sign) {
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.direction = 'rtl'; c.imageSmoothingQuality = 'high';
    const w = img(c, IMG.pp, R, 38, 64, 'right'), x = R - w - 11;
    text(c, 'وزارة العدل', x, 60, 17.3, { w: 800, a: 'right' }); text(c, 'النيابة العامة', x, 79, 13.3, { w: 700, a: 'right' }); text(c, G.CFG.office + ' الجزئية', x, 97, 12.5, { a: 'right', color: '#555' });
    img(c, IMG.state, W / 2, 32, 76);
    c.direction = 'ltr'; text(c, 'Ministry of Justice', L, 68, 0, { f: FE(15.3, 700), a: 'left' }); text(c, 'Public Prosecution', L, 88, 0, { f: FE(13.3, 500), a: 'left', color: '#3a3a3a' }); c.direction = 'rtl';
    c.fillStyle = AC; c.fillRect(L, 113, TW, 2.6);
    c.font = F(18.7, 800); const tw = c.measureText(dg(title)).width + 84; box(c, W / 2 - tw / 2, 126, tw, 32, SOFT, 1.7); text(c, title, W / 2, 149, 18.7, { w: 800 });
    text(c, per, W / 2, 176, 13.3, { color: '#444' });
    if (G.PRINT.mark) text(c, G.PRINT.mark, R, 760, 12, { a: 'right', color: '#9a3b12', w: 700 }); text(c, 'صفحة ' + n + ' من ' + N, W / 2, 760, 12, { color: '#555' });
    if (sign) { const me = sign === SIGN && G.PRINT.sign; if (me) { const s = G.PRINT.sign, k = Math.min(190 / s.naturalWidth, 36 / s.naturalHeight), w = s.naturalWidth * k, h = s.naturalHeight * k; c.drawImage(s, L + 113 - w / 2, 754 - h / 2, w, h); text(c, G.PRINT.signer, L + 113, 732, 14, { w: 700 }); } text(c, sign, L + 113, me ? 712 : 726, 14.7, { w: 800 }); c.beginPath(); c.strokeStyle = '#555'; c.lineWidth = 1.1; c.setLineDash([1.5, 2.5]); c.moveTo(L, 757); c.lineTo(L + 227, 757); c.stroke(); c.setLineDash([]); }
  }
  const who = (c, a, b) => { box(c, L, 187, TW, 32, SOFT, 1.3); text(c, a, R - 19, 208, 14.7, { w: 700, a: 'right' }); text(c, b, L + 19, 208, 14.7, { w: 700, a: 'left' }); };
  const perOf = m => { const { s, e } = K.range(m); return 'عن الفترة من ' + slash(s) + ' حتى ' + slash(e); };
  const SIGN = 'وكيل النائب العام';

  // بيان الوكيل ثم كشوفه الأربعة
  // rates: لكل شهر من أول السنة [الواردة، الاستيفاء]، ونص فارغ لشهر بلا قضايا
  const bayan = (ag, m, f, rates) => (c, n, N) => {
      const per = perOf(m);
      frame(c, n, N, 'البيان الإحصائي الشهري', per, SIGN); who(c, 'وكيل النيابة: ' + ag.name, 'أمين سر التحقيق: ' + ag.sec);
      const cw = (TW - 45) / 4;
      [[pct(f.w.rate), 'نسبة التصرف في الواردة', 1], [f.w.I, 'الباقي من الواردة'], [pct(f.s.rate), 'نسبة التصرف في الاستيفاء', 1], [f.s.I, 'الباقي من الاستيفاء']].forEach((v, i) => { const x = R - cw - i * (cw + 15); box(c, x, 232, cw, 70, v[2] ? SOFT : '#fff'); text(c, v[0], x + cw / 2, 267, 28, { w: 800 }); text(c, v[1], x + cw / 2, 291, 12.8); });
      const hw = (TW - 23) / 2, tab = (right, t, head) => { const q = f[t], ws = [hw * .34, hw * .22, hw * .22, hw * .22]; h3(c, head, right, 316); let y = 343; const y0 = y;
        row(c, right, y, 28, ws, ['', 'العدد', 'التصرف', 'الباقي'], Object.assign({ size: 14 }, HEAD)); y += 28;
        for (const v of [['القضايا الباقية', q.A, q.B, q.C], ['القضايا الواردة', q.D, q.E, q.F]]) { row(c, right, y, 28, ws, v, { size: 14.5, each: i => i ? { w: 800 } : { a: 'right', w: 700 } }); y += 28; }
        row(c, right, y, 28, ws, ['المجموع', q.G, q.H, q.I], Object.assign({ size: 14.5, each: i => i ? {} : { a: 'right' } }, SUM)); thick(c, right, y, hw); y += 28;
        row(c, right, y, 28, [ws[0], hw - ws[0]], ['نسبة التصرف', pct(q.rate)], { size: 14.5, each: i => i ? { w: 800 } : { a: 'right', w: 700 } }); y += 28; outline(c, right, y0, hw, y - y0); };
      tab(R, 'w', 'القضايا الواردة'); tab(R - hw - 23, 's', 'قضايا الاستيفاء');
      const yr = m.slice(0, 4), M = Array.from({ length: 12 }, (_, i) => yr + '-' + String(i + 1).padStart(2, '0')), ws = [83].concat(Array(12).fill((TW - 83) / 12)); let y = 530;
      const q = t => M.map((_, i) => rates[i] && rates[i][t] !== '' ? pct(rates[i][t]) : '');
      h3(c, 'نسب التصرف خلال سنة ' + yr, R, 499); row(c, R, 526, 25, ws, [''].concat(M.map(x => G.monthName(x).split(' ')[0])), Object.assign({ size: 12.5 }, HEAD)); y = 551;
      row(c, R, y, 27, ws, ['الواردة'].concat(q(0)), { size: 12.5, each: i => i ? {} : { a: 'right', w: 700 } }); y += 27;
      row(c, R, y, 27, ws, ['الاستيفاء'].concat(q(1)), { size: 12.5, fill: SOFT, each: i => i ? {} : { a: 'right', w: 700 } }); outline(c, R, 526, TW, 79);
  };
  const allPages = r => r.agents.map(a => bayan(a, r.month, a.f, a.y));
  // names فارغ: نسخة المدير. تسقط خانتا المتهم والمجني عليه كاملتين، لأن الأسماء على جهاز الوكيل وحده
  function agentPages(cases, m, ag, names, y) {
    const its = K.items(cases, m).filter(x => x.who === ag.id), per = perOf(m), r = K.bayans(cases, m, [ag.id])[ag.id], P = [bayan(ag, m, r.f, y || r.y)];
    const many = (s, w, MAX) => { const L = s.split('\n').filter(x => x.trim()); if (L.length < 2) return L[0] || ''; for (let z = 12.7, lh = 17; z > 9; z -= .5, lh = z * 1.32) { const h = nameLines(mc, L, w, z).length * lh + 5; if (h <= MAX) return { L, z, lh, h }; } return { flow: L.map((x, i) => i + 1 + '. ' + x).join(' ') }; }, hs = h => h ? h.split('/').reverse().join('/') : '-';      // ما لا تسعه صفحة كاملة يصغر خطه، ثم يُكتب متصلًا
    const ord = (a, b) => (a.sp.arrived + a.c.hasr).localeCompare(b.sp.arrived + b.c.hasr), mc = document.createElement('canvas').getContext('2d');
    const list = (t, done, title) => {
      const A = its.filter(x => x.type === t && x.done === done).sort(ord), st = t === 's' ? 'ورود الاستيفاء' : 'تاريخ الورود';
      const ws = (names ? done ? [3.5, 13.5, 10, 16.5, 15, 15.5, 8.5, 8.5, 9] : [3.2, 13, 9.5, 11.6, 14.2, 13.5, 8, 8.4, 9.1, 9.5] : done ? [4, 15, 12, 30, 12, 12, 15] : [4, 14, 11, 22, 11, 12, 12, 14]).map(x => x * TW / 100), Z = 12.7, HH = done ? 27 : 36, MAX = END - 231 - HH, K0 = 3;
      const head = ['م', 'رقم الحصر', 'رقم القيد', 'التهمة', ...(names ? ['المتهم', 'المجني عليه'] : []), st].concat(done ? ['تاريخ التصرف', 'نوع التصرف'] : ['تاريخ آخر إجراء', 'آخر إجراء', 'سبب البقاء']);
      const each = i => i === K0 ? { a: 'right', w: 700 } : {};
      // القيد: الرقم والسنة، ونوعه ومخفره تحته. والمكتوب بشكل قديم يُطبع كما هو
      const qaid = p => { const x = /^([\d/]+) ([^\d].*)$/.exec(p || ''); if (!p) return ''; if (!x) return { S: [[[p, 700, Z, INK]]] }; mc.font = F(10.6, 600); return { S: [[[x[1], 700, Z, INK]], ...wrap(mc, x[2], ws[2] - 6).map(t => [[t, 600, 10.6, '#555']])] }; };
      const rows = A.map((x, i) => { const d = x.sp.disp, v = [i + 1, { S: [[[hs(x.c.hasr), 800, Z, INK], [G.CFG.at, 600, 10.6, '#555']], [['آلي', 700, 10.8, AC], [x.c.id[0] === 'N' ? '-' : x.c.id, 600, 10.8, INK]]] }, qaid(x.c.police), x.c.crime + (x.c.fam ? ' (عنف أسري)' : ''), ...(names ? [0, 1].map(k => many((names[x.c.id] || ['', ''])[k] || '', ws[4 + k], MAX)) : []), slash(x.sp.arrived)].concat(done ? [slash(d.on), d.kind + (d.main ? ' ' + hs(d.main) : '')] : [slash(x.sp.actOn), x.sp.act, x.sp.why]);
        const n = Math.max(...v.map((s, k) => { if (s === '' || s.S) return 1; if (s.L || s.flow) return 1; mc.font = F(Z, each(k).w); return Math.min(3, wrap(mc, String(s), ws[k] - (k === K0 ? 14 : 8)).length); })), big = Math.max(0, ...v.map(s => s.flow ? MAX : s.h || 0)); return { v, h: Math.max(big, 34, n * 17 + 5, 20 + 13 * (v[2].S || []).length) }; });
      const pages = [[]]; let u = 0; for (const r of rows) { if (u + r.h > MAX) { pages.push([]); u = 0; } pages[pages.length - 1].push(r); u += r.h; }
      pages.forEach((rs, p) => P.push((c, n, N) => {
        frame(c, n, N, title + (p ? ' (تابع)' : ''), per, SIGN); who(c, 'وكيل النيابة: ' + ag.name, 'عدد القضايا: ' + A.length);
        let y = 231; row(c, R, y, HH, ws, head, Object.assign({ size: 13 }, HEAD)); y += HH;
        if (!rs.length) { cell(c, 'لا توجد قضايا', L, y, TW, 34, { size: 14 }); y += 34; }
        rs.forEach(r => { row(c, R, y, r.h, ws, r.v, { size: Z, fill: r.v[0] % 2 ? '' : SOFT, each }); y += r.h; }); outline(c, R, 231, TW, y - 231);
      }));
    };
    list('w', true, 'القضايا المتصرف فيها'); list('w', false, 'القضايا الباقية'); list('s', true, 'قضايا الاستيفاء المتصرف فيها'); list('s', false, 'قضايا الاستيفاء الباقية');
    return P;
  }

  // كشف النيابة: كشف للواردة وكشف مستقل للاستيفاء
  // r: ناتج CALC.report
  function officePages(r, agents) {
    const m = r.m, per = perOf(m), P = [];
    for (const t of ['w', 's']) {
      const ws = [4, 22].concat(Array(9).fill(7), 11).map(x => x * TW / 100), vals = f => [f.A, f.B, f.C, f.D, f.E, f.F, f.G, f.H, f.I, pct(f.rate)], title = 'إحصائية ' + G.CFG.office + ': ' + (t === 's' ? 'قضايا الاستيفاء' : 'القضايا الواردة');
      const full = 18, tail = 11, N = agents.length, n = N <= tail ? 1 : Math.ceil((N + full - tail) / full), k = n === 1 ? tail : Math.ceil((N + full - tail) / n);
      for (let p = 0; p < n; p++) P.push((c, no, all) => {
        const end = p === n - 1, rs = agents.slice(p * k, p * k + k); frame(c, no, all, title + (p ? ' (تابع)' : ''), per, end ? 'مدير ' + G.CFG.office : '');
        let y = 188, x = R; const o = Object.assign({ size: 13 }, HEAD), h = 24;
        for (const [s, w, hh] of [['م', ws[0], 48], ['وكيل النيابة', ws[1], 48], ['القضايا الباقية', ws[2] * 3, 24], ['القضايا الواردة', ws[2] * 3, 24], ['المجموع', ws[2] * 3, 24], ['نسبة التصرف', ws[11], 48]]) { x -= w; cell(c, s, x, y, w, hh, o); }
        row(c, R - ws[0] - ws[1], y + 24, 24, ws.slice(2, 11), Array(3).fill(['العدد', 'التصرف', 'الباقي']).flat(), o); y += 48;
        rs.forEach((a, i) => { const j = p * k + i + 1; row(c, R, y, h, ws, [j, a.name].concat(vals(r.rows[a.id][t])), { size: 13.3, fill: j % 2 ? '' : SOFT, each: q => q === 1 ? { a: 'right', w: 700 } : q === 11 ? { w: 800 } : {} }); y += h; });
        if (!end) { outline(c, R, 188, TW, y - 188); return; }
        const f = r.total[t][0]; row(c, R, y, 27, [ws[0] + ws[1]].concat(ws.slice(2)), ['المجموع'].concat(vals(f)), Object.assign({ size: 14 }, SUM)); thick(c, R, y, TW); y += 27; outline(c, R, 188, TW, y - 188); y += 20;
        if (f.moved) { text(c, 'منقولة بين الوكلاء خلال الشهر: ' + f.moved + '، تظهر واردة عند من وصلت إليه، وباقية في المجموع لأنها تُحسب للنيابة مرة واحدة.', R, y, 12.5, { a: 'right' }); y += 21; }
        if (f.joined) { text(c, 'من المتصرف فيها قضايا مضمومة: ' + f.joined + '.', R, y, 12.5, { a: 'right' }); y += 21; }
        y -= 6; const w2 = [140, 100, 100, 100, 100, 100], y0 = y, tw = 640; row(c, R, y, 25, w2, ['الشهر', 'الباقية', 'الواردة', 'المجموع', 'التصرف الكلي', 'نسبة التصرف'], o); y += 25;
        for (let i = 0; i < 3; i++) { const g = r.total[t][i], mm = g.m; row(c, R, y, 24, w2, [G.monthName(mm)].concat(g.none ? Array(5).fill('-') : [g.A, g.D, g.G, g.H, pct(g.rate)]), { size: 13.3, fill: i % 2 ? SOFT : '', each: q => q ? q === 5 ? { w: 800 } : {} : { a: 'right', w: 700 } }); y += 24; } outline(c, R, y0, tw, y - y0);
      });
    }
    return P;
  }

  async function ready() {
    await Promise.all([600, 700, 800].flatMap(w => [document.fonts.load(F(16, w), 'ابجد'), document.fonts.load(F(16, w), '123٪')]).concat([500, 700].map(w => document.fonts.load(FE(16, w), 'Ab'))));
    await Promise.all(Object.entries(G.LOGOS).map(async ([k, s]) => { if (IMG[k]) return; const i = new Image(); i.src = s; await i.decode(); IMG[k] = i; }));
  }
  // build: دالة تعيد الصفحات، وتُستدعى بعد تحميل الخطوط لأن ارتفاع الصفوف يُقاس بها
  async function jpegs(build, scale, digits, tick) {
    dg = digits; await ready(); const pages = build(), cv = document.createElement('canvas'), out = [];
    for (let i = 0; i < pages.length; i++) { cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const c = cv.getContext('2d'); c.scale(scale, scale); pages[i](c, i + 1, pages.length);
      const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); if (!b) throw new Error('canvas'); out.push({ blob: b, w: cv.width, h: cv.height }); tick && tick(i + 1, pages.length); await new Promise(r => setTimeout(r)); }
    cv.width = cv.height = 1; return out;
  }
  // صفحة واحدة بدقة أعلى، للتكبير على الشاشة
  async function one(build, i, scale, digits) { dg = digits; await ready(); const P = build(), cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const c = cv.getContext('2d'); c.scale(scale, scale); P[i](c, i + 1, P.length); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); cv.width = cv.height = 1; if (!b) throw new Error('canvas'); return b; }
  // ملف PDF: صورة لكل صفحة، بالطريقة نفسها المستعملة في أداة النماذج
  async function pdf(js) {
    const enc = new TextEncoder(), parts = [], off = []; let len = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const N = 3 + 3 * js.length, pw = 841.89, ph = 595.28, obj = (k, s) => { off[k] = len; put(k + ' 0 obj\n' + s + '\nendobj\n'); };
    put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[' + js.map((_, i) => 3 + 3 * i + ' 0 R').join(' ') + ']/Count ' + js.length + '>>');
    for (let i = 0; i < js.length; i++) { const j = js[i], p = 3 + 3 * i, by = new Uint8Array(await j.blob.arrayBuffer()), cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /I Do Q';
      obj(p, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pw + ' ' + ph + ']/Resources<</XObject<</I ' + (p + 1) + ' 0 R>>>>/Contents ' + (p + 2) + ' 0 R>>');
      off[p + 1] = len; put(p + 1 + ' 0 obj\n<</Type/XObject/Subtype/Image/Width ' + j.w + '/Height ' + j.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + by.length + '>>\nstream\n'); put(by); put('\nendstream\nendobj\n');
      obj(p + 2, '<</Length ' + cs.length + '>>\nstream\n' + cs + '\nendstream'); }
    const xr = len; let x = 'xref\n0 ' + N + '\n0000000000 65535 f \n'; for (let k = 1; k < N; k++) x += String(off[k]).padStart(10, '0') + ' 00000 n \n';
    put(x + 'trailer\n<</Size ' + N + '/Root 1 0 R>>\nstartxref\n' + xr + '\n%%EOF\n'); return new Blob(parts, { type: 'application/pdf' });
  }
  const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  G.monthName = m => MN[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
  G.PRINT = { mark: '', sign: null, signer: '', agentPages, officePages, allPages, jpegs, one, pdf };
})(self);
