// بيانات وهمية بالكامل لنسخة المعاينة: الأرقام الآلية تبدأ بـ 990 وأرقام الحصر من 90001، ولا تقابل أي قضية.
export const demo = CFG => ({
  users: [{ key: 'admin', name: 'مدير النظام التجريبي', sec: '', role: 'admin' }, { key: 'mgr', name: 'مدير النيابة التجريبي', sec: '', role: 'manager' }, ...[1, 2, 3, 4, 5, 6].map(n => ({ key: 'p' + n, name: 'وكيل تجريبي ' + n, sec: 'أمين سر تجريبي ' + n, role: 'agent' })), { key: 'sec', name: 'أمين سر تجريبي للنماذج', sec: '', role: 'forms' }],
  cases(ids) {
    const agents = [1, 2, 3, 4, 5, 6].map(n => ids['p' + n]);
    let r = 7; const rnd = n => (r = (r * 1103515245 + 12345) % 2147483648) % n;
    const out = []; let k = 0;
    const d = (m, x) => m + '-' + String(x).padStart(2, '0');
    const add = (m, day, agent, type, crime, x = {}) => { k++; const c = { auto: String(990000000 + k * 7), hasr: (x.y || '2026') + '/' + (90000 + k), police: rnd(3) ? '' : (100 + rnd(800)) + '/2026', crime, fam: !!x.fam,
      spans: [{ type, agent, src: x.src || 'new', arrived: d(m, day), moves: x.moves || [], disp: x.disp || null, act: x.act || '', actOn: x.actOn || '', why: x.why || '' }] }; out.push(c); return c; };
    const D = (kind, on, main = '') => ({ disp: { kind, on, main } });
    const ref = CFG.disp[0], mem = CFG.disp[1], hifz = CFG.disp[2];
    const C = [...CFG.common, 'نصب واحتيال', 'ضرب واعتداء', 'سب وقذف'];
    for (const [m, n, len] of [['2026-10', 2, 31], ['2026-11', 3, 30], ['2026-12', 7, 31]]) agents.forEach((a, ai) => {
      if (m === '2026-12' && ai === 5) return;                       // السادس لم يُدخل ديسمبر بعد
      for (let i = 0; i < n; i++) { const day = 1 + rnd(20), cr = i < n / 2 ? CFG.FOOD : C[1 + rnd(C.length - 1)], keep = i === n - 1 && ai % 2 === 1;
        add(m, day, a, 'w', cr, keep ? { act: CFG.acts[1], actOn: d(m, day + 5), why: CFG.whys[0] } : D(cr === CFG.FOOD ? ref : [ref, mem, hifz][rnd(3)], d(m, Math.min(len, day + rnd(8))))); } });
    // حالات خاصة لاختبار القواعد
    add('2026-11', 12, ids.p1, 'w', 'تزوير بنكي', { moves: [{ from: ids.p1, to: ids.p2, on: '2026-12-08' }], ...D(mem, '2026-12-22') });            // نُقلت ثم تصرف فيها الثاني
    add('2026-12', 3, ids.p3, 'w', 'خيانة أمانة', { moves: [{ from: ids.p3, to: ids.p4, on: '2026-12-15' }], act: CFG.acts[0], actOn: '2026-12-28', why: CFG.whys[6] });
    const main = add('2026-12', 6, ids.p2, 'w', 'نصب واحتيال', D(ref, '2026-12-27'));
    add('2026-12', 9, ids.p1, 'w', 'نصب واحتيال', D(CFG.JOIN, '2026-12-20', main.hasr));                                                      // ضُمت
    add('2026-11', 24, ids.p5, 'w', 'سب وقذف', { at: '2026-12-10', ...D(hifz, '2026-12-11') });                                               // أُدخلت متأخرة
    add('2026-12', 14, ids.p2, 'w', 'ضرب واعتداء', { fam: true, ...D(ref, '2026-12-29') });
    add('2026-12', 16, ids.p5, 'w', 'سرقة', { src: 'nyb', act: CFG.acts[1], actOn: '2026-12-30', why: CFG.whys[0] });
    const back = add('2026-10', 5, ids.p1, 'w', 'تزوير في محرر رسمي', D(mem, '2026-11-10'));                                                 // عادت للاستيفاء
    back.spans.push({ type: 's', agent: ids.p1, src: 'new', arrived: '2026-12-02', moves: [], disp: null, act: CFG.acts[3], actOn: '2026-12-18', why: CFG.whys[1] });
    add('2026-10', 20, ids.p2, 's', 'تزوير في محرر رسمي', { act: CFG.acts[3], actOn: '2026-12-09', why: CFG.whys[1] });
    add('2026-11', 8, ids.p3, 's', 'خيانة أمانة', D(mem, '2026-12-17'));
    add('2026-12', 4, ids.p4, 's', 'تزوير في محرر عرفي', D(mem, '2026-12-30'));
    add('2026-11', 18, ids.p6, 's', 'نصب واحتيال', {});
    return out;
  }
});
export function bulk(CFG, ids) {
  const out = []; let k = 0;
  for (const [m, n] of [['2026-10', 1400], ['2026-11', 1400], ['2026-12', 1500]]) for (let i = 0; i < n; i++) { k++; const day = 1 + k % 25, on = m + '-' + String(day + 3).padStart(2, '0'), keep = k % 60 === 0;
    out.push({ auto: String(980000000 + k), hasr: '2026/' + (80000 + k), police: '', crime: CFG.common[k % 6], fam: false, spans: [{ type: k % 25 === 0 ? 's' : 'w', agent: ids[k % ids.length], src: 'new', arrived: m + '-' + String(day).padStart(2, '0'), moves: [], disp: keep ? null : { kind: CFG.disp[k % 3], on, main: '' }, act: '', actOn: '', why: '' }] }); }
  return out;
}
