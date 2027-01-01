// الشاشات. لا حساب هنا (calc.js)، والاتصال بالخادم كله في api.js، والأسماء في names.js.
{
  const $ = id => document.getElementById(id), K = CALC, get0 = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set0 = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } }, LS = { g: k => get0('ehs-' + k), s: (k, v) => set0('ehs-' + k, v) };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let ar = get0('nnh-digits') !== 'en';
  const dg = s => ar ? String(s).replace(/%/g, '٪').replace(/(\d)\.(\d)/g, '$1٫$2').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
  const E = s => esc(dg(s)), en = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const kd = t => new Date(+t + 3 * 36e5).toISOString().slice(0, 10), today = () => kd(Date.now());      // تاريخ الكويت أينما كان الجهاز
  const sl = d => d ? d.split('-').join('/') : '-', polOf = v => en(v).replace(/[^\d\/ -]/g, '').trim().slice(0, 30);
  const count = n => n === 0 ? 'لا قضايا' : n === 1 ? 'قضية واحدة' : n === 2 ? 'قضيتان' : n <= 10 ? n + ' قضايا' : n + ' قضية';     // عدد القضايا بصيغة عربية سليمة
  const nowM = today().slice(0, 7), first = +today().slice(8) <= 10 ? K.shift(nowM, -1) : nowM;    // أول أيام الشهر تُطبع إحصائية الشهر الماضي
  const S = { me: null, who: 0, agents: [], cases: [], sub: null, rep: null, users: [], m: LS.g('m') || first, tab: '', type: 'all', st: 'all', q: '', sel: new Set(), nf: 'no', ot: 'w', pol: false, live: false, trial: false };
  const ag = id => S.agents.find(a => a.id === id) || { id, name: 'وكيل سابق' };
  const ROLE = { agent: 'وكيل نيابة', manager: 'مدير النيابة', admin: 'مدير النظام' };

  // ---------- الرأس ----------
  const months = []; for (let i = 1; i >= -14; i--) { const m = K.shift(nowM, i); if (m >= '2026-10') months.push(m); } if (!months.includes(S.m)) S.m = first;
  const opt = (v, t, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${E(t)}</option>`;
  const drawMonths = () => { $('mon').innerHTML = months.map(m => opt(m, monthName(m), S.m)).join(''); };
  const TABS = () => S.me.role === 'agent' ? [['list', 'القضايا'], ['add', 'إدخال'], ['names', 'الأسماء'], ['print', 'الطباعة']] : [...(S.me.role === 'admin' ? [['users', 'الوكلاء']] : []), ['office', 'الإحصائية'], ['state', 'المتابعة'], ['print', 'الطباعة']];
  const SECT = ['login', 'setup', 'list', 'add', 'names', 'print', 'office', 'state', 'users'];
  function setTab(t) {
    const T = TABS(); if (!T.some(x => x[0] === t)) t = T[0][0]; S.tab = t;
    $('tabs').innerHTML = T.map(x => `<button type="button" role="tab" data-t="${x[0]}" aria-selected="${x[0] === t}">${x[1]}</button>`).join('');
    for (const x of SECT) $('t-' + x).hidden = x !== t || !S.live; $('mon-l').hidden = t === 'users';
    render(); if (!S.live) return; if (t === 'names') drawNames(); if (t === 'add' && !$('rows').children.length) loadDraft();
  }
  $('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { const t = b.dataset.t, need = (t === 'users') !== (S.tab === 'users') && (t === 'users' ? !S.users.length : !S.rep && S.me.role !== 'agent'); setTab(t); scrollTo(0, 0); if (need) load(); } };
  $('mon').onchange = e => { S.m = e.target.value; LS.s('m', S.m); S.sel.clear(); S.rep = null; load(); };
  const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
  const drawPills = () => { $('dgt').textContent = ar ? '123' : '١٢٣'; $('thm').textContent = dark() ? 'فاتح' : 'داكن'; };
  $('thm').onclick = () => { const t = dark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; set0('nnh-theme', t); drawPills(); };
  $('dgt').onclick = () => { ar = !ar; set0('nnh-digits', ar ? 'ar' : 'en'); drawPills(); drawMonths(); if (!S.me) return; $('u-n').textContent = dg(S.me.name); years(); if (S.live) { render(); if (S.tab === 'names') drawNames(); } };

  // ---------- أدوات ----------
  let tt; function toast(t, undo) { clearTimeout(tt); const b = $('toast'); b.innerHTML = `<span>${E(t)}</span>`; if (undo) { const u = document.createElement('button'); u.textContent = 'تراجع'; u.onclick = () => { b.hidden = true; undo(); }; b.append(u); } b.hidden = false; tt = setTimeout(() => b.hidden = true, undo ? 9000 : 4500); }
  // رد الخادم بالرفض: يُحدّث ما تغير، ويعيد إلى شاشة الدخول إن انتهت الجلسة
  const fail = e => { if (!e.code) console.error(e); if (e.cases) { merge(e.cases); render(); } if (e.code === 'signin') { if ($('dlg').open) close(); gate(e.say); } return e.say || 'حدث خطأ في الصفحة. أعد فتحها.'; };
  const copy = c => JSON.parse(JSON.stringify(c));
  function merge(list) { for (const c of list || []) { const i = S.cases.findIndex(x => x.id === c.id); if (c.gone) { if (i >= 0) S.cases.splice(i, 1); } else if (i >= 0) S.cases[i] = c; else S.cases.push(c); } }
  let busy = false;
  async function run(action, body, msg, undo) { if (busy) return null; busy = true; const g = $('dlg').open && $('d-go'); if (g) g.disabled = true;
    try { const r = await API(action, body); merge(r.cases); if ($('dlg').open) close(); S.sel.clear(); render(); toast(msg, undo && (() => undo(r))); return r; }
    catch (e) { const t = fail(e); if ($('dlg').open) { if (e.code === 'stale') { close(); toast(t); } else dmsg(t); } else toast(t); return null; } finally { busy = false; if (g) g.disabled = false; } }
  const its = m => K.items(S.cases, m || S.m);
  const mine = () => its().filter(x => x.who === S.who);
  function dialog(html, wire) { const f = $('dlg-f'); f.onchange = null; f.innerHTML = html + '<p class="note bad" id="d-msg" role="alert"></p>'; wire(f); if (!$('dlg').open) $('dlg').showModal(); }
  const close = () => $('dlg').close(); $('dlg').onclick = e => { if (e.target === $('dlg') || e.target.closest('[data-close]')) close(); };
  $('dlg-f').onsubmit = e => e.preventDefault();
  $('dlg-f').onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if ($('d-go')) $('d-go').click(); } };
  const dmsg = t => { $('d-msg').textContent = dg(t); $('d-msg').scrollIntoView({ block: 'nearest' }); };
  const defDate = () => S.m === nowM ? today() : '';
  const mainOk = v => /^(19|20)\d\d\/[1-9]\d{0,5}$/.test(v);
  const hasrOf = v => { v = en(v).replace(/\s/g, ''); const x = v.match(/^(\d{1,7})\/((?:19|20)\d\d)$/); return x && !mainOk(v) ? x[2] + '/' + x[1] : v; };   // يقبل 2026/123 أو 123/2026
  function saveAs(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }

  // ---------- قائمة القضايا ----------
  const radio = (n, L, v) => L.map(x => `<label class="chip"><input type="radio" name="${n}" value="${x[0]}"${x[0] === v ? ' checked' : ''}><span>${E(x[1])}</span></label>`).join('');
  function drawSum() {
    const a = its(), p = K.items(S.cases, K.shift(S.m, -1)), f = t => K.forAgent(a, S.who, t), w = f('w'), s = f('s'), pw = K.forAgent(p, S.who, 'w'), ps = K.forAgent(p, S.who, 's');
    const R = [['الباقية من الشهر السابق', w.A, s.A], ['الواردة', w.D, s.D], ['المجموع', w.G, s.G], ['المتصرف فيها', w.H, s.H], ['الباقي', w.I, s.I], ['نسبة التصرف', K.rateText(w.rate), K.rateText(s.rate)], ['نسبة ' + monthName(K.shift(S.m, -1)), K.rateText(pw.rate), K.rateText(ps.rate)]];
    $('sum').innerHTML = `<h2>${E(ag(S.who).name + '، ' + monthName(S.m))}</h2><table class="big"><tr><th class="n"></th><th>الواردة</th><th>الاستيفاء</th></tr>${R.map((r, i) => `<tr${i === 5 ? ' class="t"' : ''}><td class="n">${E(r[0])}</td><td>${E(r[1])}</td><td>${E(r[2])}</td></tr>`).join('')}</table>`;
  }
  const shown = () => { const q = en(S.q).trim(); return mine().filter(x => (S.type === 'all' || x.type === S.type) && (S.st === 'all' || (S.st === 'done') === x.done) && (!q || (x.c.hasr + ' ' + x.c.id + ' ' + x.c.crime).includes(q))).sort((a, b) => a.done - b.done || (b.sp.arrived + b.c.hasr).localeCompare(a.sp.arrived + a.c.hasr)); };
  const canAct = x => x.c.mine && x.i === x.c.spans.length - 1 && !x.sp.disp;
  function drawList() {
    const L = shown(), ok = L.filter(canAct); for (const id of [...S.sel]) if (!ok.some(x => x.c.id === id)) S.sel.delete(id);
    $('cnt').textContent = dg(count(L.length)); $('all').hidden = !ok.length; $('all').textContent = S.sel.size && S.sel.size === ok.length ? 'إلغاء التحديد' : dg('تحديد كل الباقية (' + ok.length + ')');
    $('lst').innerHTML = L.map(x => { const d = x.sp.disp, id = esc(x.c.id);
      return `<div class="it${S.sel.has(x.c.id) ? ' on' : ''}">${canAct(x) ? `<label><input type="checkbox" data-c="${id}" aria-label="تحديد ${E(x.c.hasr)}"${S.sel.has(x.c.id) ? ' checked' : ''}></label>` : '<label></label>'}<button type="button" data-o="${id}"><span class="r1"><b>${E(x.c.hasr)}</b><span class="tag ${x.done ? 'd' : 'o'}">${E(x.done ? d.kind : 'باقية')}</span></span><span>${E(x.c.crime)}${x.c.fam ? ' (عنف أسري)' : ''}</span><span class="s">${E((x.type === 's' ? 'استيفاء، ' : '') + 'وردت ' + sl(x.sp.arrived) + (x.done ? '، التصرف ' + sl(d.on) : x.sp.why ? '، ' + x.sp.why : ''))}</span></button></div>`; }).join('') || `<p class="mut">لا توجد قضايا بهذا الاختيار. ${mine().length ? '' : 'ابدأ من «إدخال».'}</p>`;
    $('act').hidden = !S.sel.size || S.tab !== 'list'; $('act-n').textContent = dg(S.sel.size);
  }
  $('flt').onchange = e => { S[e.target.name === 'f-t' ? 'type' : 'st'] = e.target.value; drawList(); };
  $('q').oninput = e => { S.q = e.target.value; drawList(); };
  $('all').onclick = () => { const ok = shown().filter(canAct); if (S.sel.size === ok.length) S.sel.clear(); else ok.forEach(x => S.sel.add(x.c.id)); drawList(); };
  $('lst').onclick = e => { const o = e.target.closest('[data-o]'); if (o) detail(o.dataset.o); };
  $('lst').onchange = e => { const i = e.target.dataset.c; if (!i) return; e.target.checked ? S.sel.add(i) : S.sel.delete(i); e.target.closest('.it').classList.toggle('on', e.target.checked); const n = shown().filter(canAct).length; $('all').textContent = S.sel.size === n ? 'إلغاء التحديد' : dg('تحديد كل الباقية (' + n + ')'); $('act').hidden = !S.sel.size; $('act-n').textContent = dg(S.sel.size); };
  $('act').onclick = e => { const a = e.target.dataset.a; if (a === 'none') { S.sel.clear(); drawList(); } else if (a) ACT[a]([...S.sel]); };
  const pick = ids => ids.map(i => ({ id: i, v: S.cases.find(c => c.id === i).v }));
  const get = ids => ids.map(i => copy(S.cases.find(c => c.id === i)));
  const early = (L, d) => L.filter(c => { const s = K.last(c); return s.arrived > d || (s.moves || []).some(v => v.on > d); });
  const badDate = (L, d) => !d ? 'اختر التاريخ.' : d > today() ? 'التاريخ بعد اليوم.' : early(L, d).length ? 'التاريخ يسبق ورود القضية أو نقلها: ' + early(L, d).slice(0, 4).map(c => c.hasr).join('، ') : '';
  const ACT = {
    disp(ids) { dialog(`<h2>${E('التصرف في ' + count(ids.length))}</h2><div class="l">نوع التصرف<div class="chips">${radio('d-k', CFG.disp.map(x => [x, x]), CFG.disp[0])}</div></div><label class="l" id="d-ml" hidden>رقم حصر القضية الأصلية<input type="text" id="d-main" inputmode="numeric" placeholder="2026/90001"></label><label class="l">تاريخ التصرف<input type="date" id="d-on" value="${defDate()}" max="${today()}"></label><button type="button" class="pri" id="d-go">حفظ التصرف</button><button type="button" class="sec" data-close>رجوع</button>`, f => {
      const kind = () => f.querySelector('[name=d-k]:checked').value; f.onchange = () => { $('d-ml').hidden = kind() !== CFG.JOIN; };
      $('d-go').onclick = () => { const L = get(ids), on = $('d-on').value, k = kind(), mn = k === CFG.JOIN ? hasrOf($('d-main').value) : ''; const b = badDate(L, on); if (b) return dmsg(b); if (k === CFG.JOIN && !mainOk(mn)) return dmsg('اكتب رقم حصر القضية الأصلية بالشكل 2026/90001.'); if (mn && L.some(c => c.hasr === mn)) return dmsg('القضية الأصلية ضمن القضايا المحددة. ألغِ تحديدها أولًا.');
        run('disp', { items: pick(ids), kind: k, on, main: mn }, 'سُجل التصرف في ' + count(L.length) + '.' + (on.slice(0, 7) !== S.m ? ' ويظهر في إحصائية ' + monthName(on.slice(0, 7)) + '.' : ''), () => run('undisp', { items: pick(ids) }, 'أُلغي آخر إجراء.')); }; }); },
    move(ids) { dialog(`<h2>${E('نقل ' + count(ids.length) + ' إلى وكيل آخر')}</h2><label class="l">الوكيل<select id="d-to">${S.agents.filter(a => a.id !== S.who && a.active).map(a => opt(a.id, a.name)).join('')}</select></label><label class="l">تاريخ النقل<input type="date" id="d-on" value="${defDate()}" max="${today()}"></label><p class="mut">تُحسب واردة عند من تصل إليه، ومرة واحدة في مجموع النيابة. والأسماء لا تنتقل معها.</p><button type="button" class="pri" id="d-go">نقل</button><button type="button" class="sec" data-close>رجوع</button>`, () => {
      $('d-go').onclick = () => { const L = get(ids), on = $('d-on').value, to = +$('d-to').value, b = badDate(L, on); if (b) return dmsg(b); if (!to) return dmsg('اختر الوكيل.');
        run('move', { items: pick(ids), to, on }, 'نُقلت ' + count(L.length) + ' إلى ' + ag(to).name + '.', r => run('unmove', { items: ids.map(id => ({ id, v: r.vs[id] })) }, 'أُلغي النقل.')); }; }); },
    why(ids) { const s = ids.length === 1 ? K.last(get(ids)[0]) : {}; dialog(`<h2>${E('سبب بقاء ' + count(ids.length))}</h2><label class="l">آخر إجراء<select id="d-act"><option value="">اختر</option>${CFG.acts.map(x => opt(x, x, s.act)).join('')}</select></label><label class="l">تاريخ آخر إجراء<input type="date" id="d-on" value="${esc(s.actOn || defDate())}" max="${today()}"></label><label class="l">سبب البقاء<select id="d-why"><option value="">اختر</option>${CFG.whys.map(x => opt(x, x, s.why)).join('')}</select></label><button type="button" class="pri" id="d-go">حفظ</button><button type="button" class="sec" data-close>رجوع</button>`, () => {
      $('d-go').onclick = () => { const L = get(ids), on = $('d-on').value; if (!$('d-act').value || !$('d-why').value) return dmsg('اختر آخر إجراء وسبب البقاء.'); if (!on || on > today() || L.some(c => K.last(c).arrived > on)) return dmsg('راجع تاريخ آخر إجراء: لا يسبق الورود ولا يتجاوز اليوم.'); run('why', { items: pick(ids), act: $('d-act').value, actOn: on, why: $('d-why').value }, 'حُفظ سبب البقاء لـ' + count(L.length) + '.'); }; }); }
  };
  const crimeOpts = v => { const all = [...CFG.common, ...CFG.charges, CFG.OTHER]; return '<option value="">اختر التهمة</option><optgroup label="الأكثر استعمالًا">' + CFG.common.map(x => opt(x, x, v)).join('') + '</optgroup><optgroup label="باقي القائمة">' + [...CFG.charges, CFG.OTHER].map(x => opt(x, x, v)).join('') + '</optgroup>' + (v && !all.includes(v) ? opt(v, v, v) : ''); };
  function detail(id) {
    const c = copy(S.cases.find(x => x.id === id)), s = K.last(c), n = NAMES.get(S.who, id), h = c.mine;
    const log = c.spans.flatMap(p => [[p.arrived, (p.type === 's' ? 'وردت للاستيفاء' : 'وردت') + ' إلى ' + ag(p.agent).name + (p.src !== 'new' ? ' (' + CFG.sources[p.src] + ')' : '')], ...(p.moves || []).map(v => [v.on, 'نُقلت إلى ' + ag(v.to).name]), ...(p.disp ? [[p.disp.on, p.disp.kind + (p.disp.main ? ' ' + p.disp.main : '')]] : [])]);
    dialog(`<h2>${E('حصر ' + c.hasr)}</h2><dl><dt>الرقم الآلي</dt><dd>${E(id)}</dd>${log.map(l => `<dt>${E(sl(l[0]))}</dt><dd>${E(l[1])}</dd>`).join('')}${!s.disp && s.act ? `<dt>${E(sl(s.actOn))}</dt><dd>${E('آخر إجراء: ' + s.act)}</dd><dt>سبب البقاء</dt><dd>${E(s.why)}</dd>` : ''}</dl>
    <label class="l">المتهم<input type="text" id="d-acc" value="${esc(n.acc)}"></label><label class="l">المجني عليه<input type="text" id="d-vic" value="${esc(n.vic)}"></label><p class="dev">الاسمان على هذا الجهاز فقط</p>
    ${h ? `<label class="l">التهمة<select id="d-cr">${crimeOpts(c.crime)}</select></label><div class="two"><label class="l">رقم الحصر<input type="text" id="d-hs" inputmode="numeric" value="${esc(c.hasr)}"></label><label class="l">تاريخ الورود<input type="date" id="d-ar" value="${esc(s.arrived)}" max="${today()}"></label></div><label class="l">رقم المخفر (أرقام فقط)<input type="text" id="d-pl" inputmode="numeric" maxlength="30" value="${esc(c.police)}"></label><div class="chips"><label class="chip"><input type="checkbox" id="d-fm"${c.fam ? ' checked' : ''}><span>عنف أسري</span></label></div>` : ''}
    <button type="button" class="pri" id="d-go">حفظ</button><div class="btns">${h && s.disp ? '<button type="button" class="sec" id="d-un">إلغاء التصرف</button>' : ''}${h ? '<button type="button" class="sec dan" id="d-del">حذف القضية</button>' : ''}<button type="button" class="sec" data-close>رجوع</button></div>`, () => {
      const kn = () => NAMES.setMany(S.who, { [id]: { acc: $('d-acc').value.trim(), vic: $('d-vic').value.trim() } });
      $('d-go').onclick = () => { if (!h) { kn(); close(); return; } const hs = hasrOf($('d-hs').value), a = $('d-ar').value; if (!mainOk(hs)) return dmsg('رقم الحصر بالشكل 2026/90001.'); if (!$('d-cr').value) return dmsg('اختر التهمة.');
        const prev = c.spans[c.spans.length - 2]; if (!a || a > today() || (s.disp && s.disp.on < a) || (s.moves || []).some(v => v.on < a) || (prev && prev.disp && prev.disp.on > a)) return dmsg('راجع تاريخ الورود: لا يتجاوز اليوم ولا تاريخ التصرف أو النقل.');
        kn(); run('edit', { id, v: c.v, hasr: hs, crime: $('d-cr').value, police: polOf($('d-pl').value), fam: $('d-fm').checked, arrived: a }, 'حُفظت بيانات القضية.'); };
      if ($('d-un')) $('d-un').onclick = () => { const d = s.disp; run('undisp', { items: pick([id]) }, 'أُلغي التصرف وعادت القضية باقية.', () => run('disp', { items: pick([id]), ...d }, 'عاد التصرف كما كان.')); };
      if ($('d-del')) $('d-del').onclick = e => { const b = e.target; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'تأكيد الحذف'; return; } run('remove', { id, v: c.v }, 'حُذفت القضية.').then(r => { if (r && !S.cases.some(x => x.id === id)) NAMES.setMany(S.who, { [id]: { acc: '', vic: '' } }); }); };
    });
  }

  // ---------- إدخال دفعة ----------
  const years = () => { const y = +nowM.slice(0, 4), v = $('a-year').value || S.m.slice(0, 4); $('a-year').innerHTML = [0, 1, 2, 3, 4, 5].map(i => opt(String(y - i), String(y - i), v)).join(''); };
  $('a-crime').innerHTML = crimeOpts(''); $('a-type').innerHTML = radio('a-t', [['w', 'واردة'], ['s', 'استيفاء']], 'w'); $('a-src').innerHTML = radio('a-s', Object.entries(CFG.sources), 'new'); $('a-dk').innerHTML = CFG.disp.map(x => opt(x, x)).join(''); years();
  $('a-date').max = $('a-dd').max = today();
  const val = n => document.querySelector(`[name=${n}]:checked`).value;
  function addRow(a = '', h = '', p = '') { const d = document.createElement('div'); d.className = 'rw'; d.innerHTML = `<span class="no"></span><input type="text" class="a" inputmode="numeric" maxlength="9" aria-label="الرقم الآلي" placeholder="الرقم الآلي"><input type="text" class="h" inputmode="numeric" maxlength="7" aria-label="رقم الحصر" placeholder="الحصر"><button type="button" aria-label="حذف الصف">×</button><input type="text" class="pl" aria-label="رقم المخفر" placeholder="رقم المخفر (اختياري)"${S.pol ? '' : ' hidden'}><span class="er" hidden></span>`; const i = d.querySelectorAll('input'); i[0].value = a; i[1].value = h; i[2].value = p; $('rows').append(d); num(); return d; }
  const rows = () => [...$('rows').querySelectorAll('.rw')], num = () => { rows().forEach((r, i) => r.querySelector('.no').textContent = dg(i + 1)); const n = rows().filter(r => r.querySelector('.a').value || r.querySelector('.h').value).length; $('a-go').textContent = n ? dg('حفظ ' + count(n)) : 'حفظ القضايا'; };
  const lists = t => en(t).split(/\n/).map(l => l.match(/\d+(?:\/\d+)?/g)).filter(Boolean).map(x => { const a = x.find(v => /^\d{9}$/.test(v)) || '', h = x.find(v => v !== a) || ''; return [a, h.split('/').sort((p, q) => /^(19|20)\d\d$/.test(p) - /^(19|20)\d\d$/.test(q))[0] || '']; });
  function fill(L) { rows().forEach(r => { if (!r.querySelector('.a').value && !r.querySelector('.h').value) r.remove(); }); L.forEach(x => addRow(x[0], x[1])); num(); saveDraft(); }
  function rowErr(r, t, info) { const e = r.querySelector('.er'); e.hidden = !t; e.textContent = dg(t || ''); e.classList.toggle('i', !!info); r.classList.toggle('b', !!t && !info); }
  // فحص أولي من قضايا الوكيل نفسه. والخادم يفحص كل القضايا عند الحفظ ويرد بالسبب لكل رقم
  function look(id, type, date) { const c = S.cases.find(x => x.id === id && x.mine); if (!c) return { t: 'new' }; const s = K.last(c);
    if (!s.disp) return { t: 'dup', m: 'الرقم الآلي مسجل، والقضية عندك (حصر ' + c.hasr + ').' };
    if (type !== 's') return { t: 'dup', m: 'الرقم الآلي مسجل، وتصرفت فيها (حصر ' + c.hasr + '). إن عادت للاستيفاء فاختر «استيفاء».' };
    if (date && date < s.disp.on) return { t: 'dup', m: 'تاريخ الورود يسبق التصرف السابق في ' + sl(s.disp.on) + '.' };
    return { t: 'back', c, m: 'مسجلة وتصرفت فيها، وتُحفظ عودةً للاستيفاء.' }; }
  function check(r) { const id = en(r.querySelector('.a').value); if (id.length < 9) return rowErr(r, ''); if (rows().some(x => x !== r && en(x.querySelector('.a').value) === id)) return rowErr(r, 'الرقم الآلي مكرر في هذه القائمة.'); const k = look(id, val('a-t'), $('a-date').value); rowErr(r, k.m, k.t === 'back'); if (k.t === 'back' && !r.querySelector('.h').value) r.querySelector('.h').value = k.c.hasr.split('/')[1]; }
  $('rows').oninput = e => { const i = e.target, r = i.closest('.rw'); if (!i.classList.contains('pl')) { const v = en(i.value).replace(/\D/g, ''); if (v !== i.value) i.value = v; } if (i.classList.contains('a')) { check(r); if (i.value.length === 9 && r.querySelector('.er').hidden) r.querySelector('.h').focus(); } num(); saveDraft(); };
  $('rows').addEventListener('paste', e => { const t = (e.clipboardData || {}).getData ? e.clipboardData.getData('text') : '', L = lists(t); if (L.length > 1) { e.preventDefault(); fill(L); rows().forEach(check); } });
  $('rows').onkeydown = e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const r = e.target.closest('.rw'), n = e.target.classList.contains('a') ? r.querySelector('.h') : (r.nextElementSibling || addRow()).querySelector('.a'); n.focus(); };
  $('rows').onclick = e => { if (e.target.closest('button')) { e.target.closest('.rw').remove(); if (!rows().length) addRow(); num(); saveDraft(); } };
  $('r-one').onclick = () => { addRow().querySelector('.a').focus(); };
  $('r-pol').onclick = () => { S.pol = !S.pol; rows().forEach(r => r.querySelector('.pl').hidden = !S.pol); };
  $('r-seq').onclick = () => dialog('<h2>أرقام حصر متتالية</h2><div class="two"><label class="l">من رقم<input type="text" id="d-a" inputmode="numeric"></label><label class="l">إلى رقم<input type="text" id="d-b" inputmode="numeric"></label></div><p class="mut">تُملأ أرقام الحصر، وتكتب أنت الرقم الآلي لكل قضية.</p><button type="button" class="pri" id="d-go">إضافة الصفوف</button><button type="button" class="sec" data-close>رجوع</button>', () => { $('d-go').onclick = () => { const a = +en($('d-a').value), b = +en($('d-b').value); if (!a || !b || b < a || b - a > 99) return dmsg('اكتب رقمين متتاليين، وبحد أقصى 100 قضية في المرة.'); close(); fill(Array.from({ length: b - a + 1 }, (_, i) => ['', String(a + i)])); const x = rows().find(r => !r.querySelector('.a').value); if (x) x.querySelector('.a').focus(); }; });
  $('r-paste').onclick = () => dialog('<h2>لصق قائمة</h2><label class="l">قضية في كل سطر: الرقم الآلي ثم الحصر<textarea id="d-t" dir="ltr" placeholder="990001001 91001&#10;990001002 91002"></textarea></label><button type="button" class="pri" id="d-go">إضافة الصفوف</button><button type="button" class="sec" data-close>رجوع</button>', () => { $('d-go').onclick = () => { const L = lists($('d-t').value); if (!L.length) return dmsg('لم أجد أرقامًا في النص.'); close(); fill(L.slice(0, 200)); rows().forEach(check); }; });
  const F = ['a-crime', 'a-date', 'a-dk', 'a-dd', 'a-main', 'a-vic', 'a-year'], CB = ['a-fam', 'a-dn'];
  function sync() { $('a-dbox').hidden = !$('a-dn').checked; $('a-ml').hidden = $('a-dk').value !== CFG.JOIN; }
  const DK = () => 'draft-' + S.who; function saveDraft() { if (!S.me || S.me.role !== 'agent' || !rows().length) return; const R = rows().map(r => [...r.querySelectorAll('input')].map(i => i.value)).filter(x => x[0] || x[1]); LS.s(DK(), JSON.stringify({ f: F.map(i => $(i).value), c: CB.map(i => $(i).checked), t: val('a-t'), s: val('a-s'), r: R })); }
  function loadDraft() { let d = null; try { d = JSON.parse(LS.g(DK())); } catch (e) { } $('rows').innerHTML = ''; $('frm').reset(); $('a-year').value = S.m.slice(0, 4); $('a-date').value = defDate(); if (d) { F.forEach((i, k) => $(i).value = d.f[k]); CB.forEach((i, k) => $(i).checked = d.c[k]); document.querySelector(`[name=a-t][value=${d.t === 's' ? 's' : 'w'}]`).checked = true; const q = document.querySelector(`[name=a-s][value="${esc(d.s)}"]`); if (q) q.checked = true; d.r.forEach(x => addRow(...x)); } while (rows().length < 3) addRow(); sync(); }
  $('frm').onchange = e => { if (e.target.id === 'a-crime') { const v = $('a-vic'); if (e.target.value === CFG.FOOD && !v.value) v.value = CFG.FOODVIC; else if (e.target.value !== CFG.FOOD && v.value === CFG.FOODVIC) v.value = ''; } if (e.target.name === 'a-t' || e.target.id === 'a-date') rows().forEach(check); sync(); saveDraft(); };
  $('frm').onsubmit = e => e.preventDefault();
  $('a-go').onclick = async () => {
    const msg = t => $('a-msg').textContent = dg(t || ''); msg();
    const type = val('a-t'), crime = $('a-crime').value, on = $('a-date').value, dn = $('a-dn').checked, dk = $('a-dk').value, dd = $('a-dd').value, mn = dn && dk === CFG.JOIN ? hasrOf($('a-main').value) : '';
    if (!crime) return msg('اختر التهمة.'); if (!on || on > today()) return msg('راجع تاريخ الورود.'); if (dn && (!dd || dd < on || dd > today())) return msg('راجع تاريخ التصرف: لا يسبق الورود ولا يتجاوز اليوم.'); if (dn && dk === CFG.JOIN && !mainOk(mn)) return msg('اكتب رقم حصر القضية الأصلية بالشكل 2026/90001.');
    const good = [], seen = new Set(), hs = new Set(); let bad = 0, any = 0;
    for (const r of rows()) { const id = en(r.querySelector('.a').value), h = en(r.querySelector('.h').value), p = polOf(r.querySelector('.pl').value); if (!id && !h) { rowErr(r, ''); continue; } any++;
      const hasr = $('a-year').value + '/' + (+h), k = look(id, type, on); let er = '';
      if (!/^\d{9}$/.test(id)) er = 'الرقم الآلي 9 أرقام.'; else if (seen.has(id)) er = 'الرقم الآلي مكرر في هذه القائمة.'; else if (k.t === 'dup') er = k.m; else if (!+h || h.length > 6) er = 'اكتب رقم الحصر.'; else if (hs.has(hasr)) er = 'رقم الحصر مكرر في هذه القائمة.';
      if (er) { bad++; rowErr(r, er); continue; } rowErr(r, ''); seen.add(id); hs.add(hasr); good.push([{ id, hasr, police: p }, r]); }
    if (!any) return msg('اكتب رقم قضية واحدة على الأقل.'); if (!good.length) return msg('لم تُحفظ أي قضية. راجع الملاحظات تحت الأرقام.');
    const b = $('a-go'); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
    try { let n = 0; for (let i = 0; i < good.length; i += 200) { const part = good.slice(i, i + 200), res = await API('add', { type, crime, fam: $('a-fam').checked, src: val('a-s'), arrived: on, disp: dn ? { kind: dk, on: dd, main: mn } : null, rows: part.map(x => x[0]) }), by = new Map(res.results.map(x => [x.id, x]));
        merge(res.cases); const vic = $('a-vic').value.trim(), ok = part.filter(x => by.get(x[0].id).st !== 'no'); if (vic) NAMES.setMany(S.who, Object.fromEntries(ok.map(x => [x[0].id, { vic }])));
        n += ok.length; for (const [c, r] of part) { const x = by.get(c.id); if (x.st === 'no') { bad++; rowErr(r, x.msg); } else r.remove(); } }
      while (rows().length < 3) addRow(); saveDraft(); msg(bad ? 'بقيت ' + count(bad) + ' لم تُحفظ. راجع الملاحظات تحت الأرقام.' : '');
      const mm = on.slice(0, 7); if (n) toast('حُفظت ' + count(n) + (mm !== S.m ? ' في إحصائية ' + monthName(mm) : '') + '.');
    } catch (x) { msg(fail(x)); } finally { b.disabled = false; num(); }
  };

  // ---------- الأسماء ----------
  function drawNames() {
    const all = NAMES.all(S.who), L = mine().filter(x => S.nf === 'all' || !(all[x.c.id] || [])[0]).sort((a, b) => a.c.hasr.localeCompare(b.c.hasr));
    $('n-flt').innerHTML = radio('n-f', [['no', 'بلا اسم متهم'], ['all', 'الكل']], S.nf);
    $('nms').innerHTML = (NAMES.works ? '' : '<p class="note bad">هذا المتصفح لا يحفظ الأسماء، وستضيع عند إغلاق الصفحة.</p>') + (L.map(x => { const n = all[x.c.id] || ['', '']; return `<div class="nm"><span><b>${E(x.c.hasr)}</b> ${E(x.c.crime)}</span><div class="two"><input type="text" data-n="acc" data-i="${esc(x.c.id)}" placeholder="المتهم" aria-label="المتهم في ${E(x.c.hasr)}" value="${esc(n[0])}"><input type="text" data-n="vic" data-i="${esc(x.c.id)}" placeholder="المجني عليه" aria-label="المجني عليه في ${E(x.c.hasr)}" value="${esc(n[1])}"></div></div>`; }).join('') || '<p class="mut">لا توجد قضايا بلا اسم في هذا الشهر.</p>');
  }
  $('n-flt').onchange = e => { S.nf = e.target.value; drawNames(); };
  $('nms').oninput = e => { const i = e.target.dataset; if (i.i) NAMES.setMany(S.who, { [i.i]: { [i.n]: e.target.value } }); };
  // ملف الأسماء: يُحفظ على الجهاز ويُفتح منه، ولا يمر بالخادم
  $('n-save').onclick = () => { const n = Object.keys(NAMES.all(S.who)).length; if (!n) return toast('لا توجد أسماء محفوظة على هذا الجهاز.');
    dialog(`<h2>حفظ الأسماء في ملف</h2><p class="mut">${E('في الملف أسماء ' + count(n) + '. احفظه في مكان تأمن عليه، وافتحه هنا إن مُسحت بيانات المتصفح أو استعملت جهازًا آخر.')}</p><label class="l">كلمة سر للملف (اختيارية)<input type="text" id="d-pw" autocomplete="off" dir="ltr"></label><p class="mut">بكلمة السر لا يقرأ الملف غيرك. وإن نسيتها فلا يمكن فتحه.</p><button type="button" class="pri" id="d-go">حفظ الملف</button><button type="button" class="sec" data-close>رجوع</button>`, () => {
      $('d-go').onclick = async () => { const pw = $('d-pw').value; if (pw && pw.length < 6) return dmsg('اجعل كلمة السر 6 خانات على الأقل.'); try { const t = await NAMES.pack(S.who, pw); saveAs(new Blob([t], { type: 'application/json' }), 'أسماء القضايا - ' + S.me.name + ' - ' + today() + '.json'); close(); toast('نزل ملف الأسماء على هذا الجهاز.'); } catch (e) { console.error(e); dmsg('تعذّر حفظ الملف.'); } }; }); };
  $('n-open').onclick = () => { $('n-file').value = ''; $('n-file').click(); };
  $('n-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 5e6) return toast('هذا ليس ملف أسماء.'); const text = await f.text(), k = NAMES.peek(text); if (!k) return toast('هذا ليس ملف أسماء.');
    dialog(`<h2>فتح ملف الأسماء</h2>${k === 'locked' ? '<label class="l">كلمة سر الملف<input type="text" id="d-pw" autocomplete="off" dir="ltr"></label>' : ''}<div class="chips"><label class="chip"><input type="checkbox" id="d-ov"><span>استبدال الموجود بما في الملف</span></label></div><p class="mut">من غير هذا الاختيار تُملأ الخانات الفارغة فقط، ويبقى المكتوب كما هو.</p><button type="button" class="pri" id="d-go">فتح</button><button type="button" class="sec" data-close>رجوع</button>`, () => {
      $('d-go').onclick = async () => { try { const r = await NAMES.unpack(S.who, text, k === 'locked' ? $('d-pw').value : '', $('d-ov').checked); close(); drawNames(); toast(r.added + r.changed ? 'أُضيفت أسماء ' + count(r.added) + (r.changed ? '، واستُبدلت أسماء ' + count(r.changed) : '') + (r.kept ? '. وبقي المكتوب في ' + count(r.kept) + ' يختلف عن الملف' : '') + '.' : r.kept ? 'لم يتغير شيء. المكتوب في ' + count(r.kept) + ' يختلف عن الملف.' : 'كل ما في الملف موجود على الجهاز.'); } catch (x) { dmsg(k === 'locked' ? 'كلمة السر غير صحيحة، أو الملف تالف.' : 'تعذّر فتح الملف.'); } }; }); };
  $('n-wipe').onclick = () => dialog('<h2>مسح الأسماء من هذا الجهاز</h2><p>تُمسح كل الأسماء المحفوظة لحسابك في هذا المتصفح، ولا توجد نسخة منها في الخادم. احفظها في ملف أولًا إن كنت تحتاجها.</p><button type="button" class="sec dan" id="d-go">مسح الأسماء</button><button type="button" class="sec" data-close>رجوع</button>', () => { $('d-go').onclick = () => { NAMES.wipe(S.who); close(); drawNames(); toast('مُسحت الأسماء من هذا الجهاز.'); }; });

  // ---------- الطباعة ----------
  const isAgent = () => S.me.role === 'agent', pagesNow = () => isAgent() ? PRINT.agentPages(S.cases, S.m, S.me, NAMES.all(S.who)) : PRINT.officePages(S.rep.report, S.rep.agents);
  function drawPrint() {
    $('p-info').hidden = !isAgent();
    if (isAgent()) { const L = mine(), names = NAMES.all(S.who), sub = S.sub, nn = L.filter(x => !(names[x.c.id] || [])[0]).length, nw = L.filter(x => !x.done && !x.sp.why).length, chg = sub && sub.fig !== K.figKey(its(), S.who), on = sub ? sl(kd(new Date(sub.at))) : '';
      $('p-info').innerHTML = `<h2>اعتماد إحصائية ${E(monthName(S.m))}</h2><p class="${chg ? 'note bad' : 'mut'}">${E(chg ? 'تغيرت الأرقام بعد اعتمادها في ' + on + '. اعتمدها من جديد.' : sub ? 'اعتُمدت في ' + on + '.' : 'بعد مراجعة الأرقام اعتمدها لتظهر عند مدير النيابة مكتملة.')}</p>${nw ? `<p class="note bad">${E('باقية بلا سبب بقاء: ' + nw)}</p>` : ''}${nn ? `<p class="mut">${E('بلا اسم متهم: ' + nn + '، وتُطبع الخانة فارغة.')}</p>` : ''}<button type="button" class="${sub && !chg ? 'sec' : 'pri'}" id="sub">${sub && !chg ? 'إلغاء الاعتماد' : 'اعتماد الإحصائية'}</button>`;
      $('sub').onclick = async e => { e.target.disabled = true; try { const r = await API(sub && !chg ? 'unsubmit' : 'submit', { month: S.m }); S.sub = r.sub; drawPrint(); toast(sub && !chg ? 'أُلغي الاعتماد.' : 'اعتُمدت إحصائية ' + monthName(S.m) + '.'); } catch (x) { toast(fail(x)); e.target.disabled = false; } }; }
    preview();
  }
  let pvN = 0, urls = []; async function preview() { const n = ++pvN; await new Promise(r => setTimeout(r, 120)); if (n !== pvN || !S.live) return; try { const js = await PRINT.jpegs(pagesNow, 1.1, dg); if (n !== pvN) return; urls.forEach(u => URL.revokeObjectURL(u)); urls = js.map(j => URL.createObjectURL(j.blob)); $('pv').innerHTML = urls.map((u, i) => `<img src="${u}" alt="${E('صفحة ' + (i + 1))}">`).join(''); $('p-msg').textContent = dg('عدد الصفحات: ' + js.length); } catch (e) { console.error(e); $('p-msg').textContent = 'تعذّر رسم المعاينة في هذا المتصفح.'; } }
  $('pdf').onclick = async e => { const b = e.target, m = t => $('p-msg').textContent = dg(t); b.disabled = true; m('يُجهز الملف…');
    try { const js = await PRINT.jpegs(pagesNow, 2.2, dg, (i, t) => m('صفحة ' + i + ' من ' + t)), f = await PRINT.pdf(js); saveAs(f, (isAgent() ? 'إحصائية ' + S.me.name : 'كشف النيابة') + ' - ' + monthName(S.m) + (S.trial ? ' - معاينة' : '') + '.pdf'); m('نزل الملف على هذا الجهاز.'); }
    catch (x) { console.error(x); m('تعذّر حفظ الملف.'); } finally { b.disabled = false; } };

  // ---------- شاشة مدير النيابة ----------
  function drawOffice() {
    const R = S.rep.report, t = S.ot, H = ['وكيل النيابة', 'الباقية', 'التصرف', 'الباقي', 'الواردة', 'التصرف', 'الباقي', 'المجموع', 'التصرف الكلي', 'الباقي الكلي', 'النسبة'], v = f => [f.A, f.B, f.C, f.D, f.E, f.F, f.G, f.H, f.I, K.rateText(f.rate)], tr = (n, f, c) => `<tr${c ? ' class="t"' : ''}><td class="n">${E(n)}</td>${v(f).map(x => `<td>${E(x)}</td>`).join('')}</tr>`, o = R.total[t][0];
    $('o-type').innerHTML = radio('o-t', [['w', 'الواردة'], ['s', 'الاستيفاء']], t);
    $('o-tab').innerHTML = `<table><tr>${H.map((h, i) => `<th${i ? '' : ' class="n"'}>${h}</th>`).join('')}</tr>${S.rep.agents.map((g, i) => tr((i + 1) + '. ' + g.name, R.rows[g.id][t])).join('')}${tr('المجموع', o, 1)}</table>`;
    $('o-notes').innerHTML = (o.moved ? `<p class="mut">${E('منقولة بين الوكلاء: ' + o.moved + '. تظهر واردة عند من وصلت إليه، وباقية في سطر المجموع لأنها تُحسب للنيابة مرة واحدة.')}</p>` : '') + (o.joined ? `<p class="mut">${E('مضمومة ضمن المتصرف فيها: ' + o.joined + '.')}</p>` : '');
    $('o-cmp').innerHTML = `<table><tr><th class="n">الشهر</th><th>الباقية</th><th>الواردة</th><th>المجموع</th><th>التصرف</th><th>النسبة</th></tr>${R.total[t].map(f => `<tr><td class="n">${E(monthName(f.m))}</td>${[f.A, f.D, f.G, f.H, K.rateText(f.rate)].map(x => `<td>${E(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  $('o-type').onchange = e => { S.ot = e.target.value; drawOffice(); };
  function drawState() {
    $('o-st').innerHTML = `<table><tr><th class="n">وكيل النيابة</th><th>الواردة المدخلة</th><th>الحالة</th></tr>${S.rep.agents.map((g, i) => { const r = S.rep.report.rows[g.id], s = S.rep.subs.find(x => x.user_id === g.id), chg = s && s.fig !== r.fig, T = chg ? ['o', 'تغيرت بعد الاعتماد'] : s ? ['d', 'اعتمدها ' + sl(kd(new Date(s.at)))] : r.entered ? ['', 'أدخل ولم يعتمد'] : ['o', 'لم يُدخل بعد']; return `<tr><td class="n">${E((i + 1) + '. ' + g.name)}</td><td>${E(r.entered)}</td><td><span class="tag ${T[0]}">${E(T[1])}</span></td></tr>`; }).join('')}</table>`;
  }

  // ---------- مدير النظام: الوكلاء والرموز ----------
  const agentsU = () => S.users.filter(u => u.role === 'agent');
  function drawUsers() {
    const row = (u, i) => `<div class="it"><button type="button" data-u="${u.id}"><span class="r1"><b>${E((i >= 0 ? (i + 1) + '. ' : '') + u.name)}</b><span class="tag ${u.active ? 'd' : 'o'}">${u.active ? 'يعمل' : 'موقوف'}</span></span><span class="s">${E([u.role === 'agent' ? '' : ROLE[u.role], 'رقم الدخول ' + u.id, u.sec && 'أمين السر: ' + u.sec, u.open ? 'عنده ' + count(u.open) + ' باقية' : ''].filter(Boolean).join('، '))}</span></button></div>`;
    $('us-n').textContent = dg(agentsU().filter(u => u.active).length); $('us-a').innerHTML = agentsU().map(row).join('') || '<p class="mut">أضف وكلاء النيابة بترتيب الأقدمية.</p>'; $('us-m').innerHTML = S.users.filter(u => u.role !== 'agent').map(u => row(u, -1)).join('');
  }
  const showCodes = (list, t) => dialog(`<h2>${E(t)}</h2><p class="note bad">تظهر الرموز هذه المرة فقط. سلّم كل رمز لصاحبه وحده.</p><div class="codes">${list.map(x => `<div><span>${E(x.name)}</span><b dir="ltr">${esc(x.code)}</b></div>`).join('')}</div><button type="button" class="pri" id="d-go">نسخ</button><button type="button" class="sec" data-close>تم</button>`, () => { $('d-go').onclick = async () => { try { await navigator.clipboard.writeText(list.map(x => x.name + ': ' + x.code).join('\n')); dmsg('نُسخت.'); } catch (e) { dmsg('تعذّر النسخ. اكتب الرموز يدويًا.'); } }; });
  const roleChips = v => radio('d-r', Object.entries(ROLE), v);
  // طلب من شاشة الإدارة داخل نافذة: يعرض سبب الرفض فيها
  async function admin(f) { if (busy) return; busy = true; try { await f(); drawUsers(); S.rep = null; } catch (e) { const t = fail(e); if ($('dlg').open) dmsg(t); else toast(t); } finally { busy = false; } }
  const call = async (a, b) => { const r = await API(a, b); if (r.users) S.users = r.users; return r; };
  $('us-add').onclick = () => dialog(`<h2>إضافة مستخدم</h2><label class="l">الاسم<input type="text" id="d-n" maxlength="80"></label><div class="l">الصلاحية<div class="chips">${roleChips('agent')}</div></div><label class="l">أمين السر (اختياري)<input type="text" id="d-s" maxlength="80"></label><button type="button" class="pri" id="d-go">إضافة وإصدار رمز</button><button type="button" class="sec" data-close>رجوع</button>`, f => { $('d-go').onclick = () => { const name = $('d-n').value.trim(); if (name.length < 2) return dmsg('اكتب الاسم.'); admin(async () => { const r = await call('user_add', { name, sec: $('d-s').value.trim(), role: f.querySelector('[name=d-r]:checked').value }); showCodes([{ name, code: r.code }], 'رمز الدخول'); }); }; });
  $('us-list').onclick = () => dialog('<h2>إضافة قائمة وكلاء</h2><label class="l">اسم في كل سطر، بترتيب الأقدمية<textarea id="d-t"></textarea></label><button type="button" class="pri" id="d-go">إضافة وإصدار الرموز</button><button type="button" class="sec" data-close>رجوع</button>', () => { $('d-go').onclick = () => { const L = $('d-t').value.split('\n').map(x => x.replace(/^[\s\d٠-٩.\-)]+/, '').trim()).filter(x => x.length > 1).slice(0, 100); if (!L.length) return dmsg('اكتب اسمًا واحدًا على الأقل.');
    admin(async () => { const out = []; $('d-go').disabled = true; try { for (const name of L) { $('d-go').textContent = dg('يُضاف ' + (out.length + 1) + ' من ' + L.length); out.push({ name, code: (await call('user_add', { name: name.slice(0, 80), sec: '', role: 'agent' })).code }); } } catch (e) { if (!out.length) throw e; toast('توقفت الإضافة بعد ' + out.length + '. أضف الباقي من جديد.'); } showCodes(out, 'رموز الدخول'); }); }; });
  $('us-bulk').onclick = () => admin(async () => { const r = await call('bulk', {}); toast('أُضيفت ' + count(r.n) + ' وهمية.'); await call('users', {}); $('us-bulk').hidden = true; });
  for (const b of ['us-a', 'us-m']) $(b).onclick = e => { const o = e.target.closest('[data-u]'); if (o) userDlg(S.users.find(u => u.id === +o.dataset.u)); };
  function userDlg(u) {
    const L = agentsU(), at = L.indexOf(u) + 1;
    dialog(`<h2>${E(u.name)}</h2><p class="mut">${E(ROLE[u.role] + '، رقم الدخول ' + u.id)}</p><label class="l">الاسم<input type="text" id="d-n" maxlength="80" value="${esc(u.name)}"></label><label class="l">أمين السر<input type="text" id="d-s" maxlength="80" value="${esc(u.sec)}"></label>${at ? `<label class="l yr">الترتيب في الأقدمية<input type="text" id="d-o" inputmode="numeric" value="${E(at)}"></label>` : `<div class="l">الصلاحية<div class="chips">${roleChips(u.role)}</div></div>`}<div class="chips"><label class="chip"><input type="checkbox" id="d-a"${u.active ? ' checked' : ''}><span>الحساب يعمل</span></label></div>
    <button type="button" class="pri" id="d-go">حفظ</button><div class="btns"><button type="button" class="sec" id="d-code">رمز جديد</button>${u.open ? `<button type="button" class="sec" id="d-hand">${E('نقل قضاياه الباقية (' + u.open + ')')}</button>` : ''}<button type="button" class="sec" data-close>رجوع</button></div>`, f => {
      $('d-go').onclick = () => { const name = $('d-n').value.trim(), o = at ? +en($('d-o').value) : 0; if (name.length < 2) return dmsg('اكتب الاسم.'); if (at && (!o || o > L.length)) return dmsg('الترتيب من 1 إلى ' + L.length + '.');
        admin(async () => { await call('user_edit', { id: u.id, name, sec: $('d-s').value.trim(), role: at ? 'agent' : f.querySelector('[name=d-r]:checked').value, active: $('d-a').checked }); if (at && o !== at) { const ids = L.map(x => x.id).filter(x => x !== u.id); ids.splice(o - 1, 0, u.id); await call('user_order', { ids }); } close(); toast('حُفظت بيانات ' + name + '.'); }); };
      $('d-code').onclick = e => { if (!e.target.dataset.y) { e.target.dataset.y = 1; e.target.textContent = 'تأكيد: يتوقف الرمز الحالي'; return; } admin(async () => { const r = await call('user_code', { id: u.id }); showCodes([{ name: u.name, code: r.code }], 'رمز جديد'); }); };
      if ($('d-hand')) $('d-hand').onclick = () => dialog(`<h2>${E('نقل ' + count(u.open) + ' من ' + u.name)}</h2><label class="l">إلى الوكيل<select id="d-to">${L.filter(a => a.id !== u.id && a.active).map(a => opt(a.id, a.name)).join('')}</select></label><label class="l">تاريخ النقل<input type="date" id="d-on" value="${today()}" max="${today()}"></label><p class="mut">لا توجد أسماء الأطراف في الخادم، فيسلمها له الوكيل السابق في ملف الأسماء أو يكتبها من جديد.</p><button type="button" class="pri" id="d-go">نقل</button><button type="button" class="sec" data-close>رجوع</button>`, () => { $('d-go').onclick = () => { const to = +$('d-to').value, on = $('d-on').value; if (!to || !on) return dmsg('اختر الوكيل والتاريخ.'); admin(async () => { const r = await call('handover', { from: u.id, to, on }); close(); toast('نُقلت ' + count(r.n) + '.'); }); }; });
    });
  }

  // ---------- الدخول والتشغيل ----------
  function render() { if (!S.live) return; if (S.tab === 'list') { $('flt').innerHTML = radio('f-t', [['all', 'كل الأنواع'], ['w', 'الواردة'], ['s', 'الاستيفاء']], S.type) + radio('f-s', [['all', 'الكل'], ['open', 'الباقية'], ['done', 'المتصرف فيها']], S.st); drawSum(); drawList(); } else $('act').hidden = true;
    if (S.tab === 'office' && S.rep) drawOffice(); if (S.tab === 'state' && S.rep) drawState(); if (S.tab === 'print' && (isAgent() || S.rep)) drawPrint(); if (S.tab === 'add') num(); if (S.tab === 'users') drawUsers(); }
  let ln = 0, at = 0;
  // يُقرأ الخادم عند الفتح، وتغيير الشهر، وزر التحديث، والعودة إلى الصفحة بعد غياب. لا اتصال دائم.
  async function load() { const n = ++ln; $('net').textContent = 'جارٍ التحميل…'; S.live = false; for (const x of SECT) $('t-' + x).hidden = true; $('act').hidden = true;
    try { if (isAgent()) { const r = await API('load', { month: S.m }); if (n !== ln) return; S.cases = r.cases; S.sub = r.sub; S.agents = r.agents; } else if (S.tab === 'users') { const r = await API('users', {}); if (n !== ln) return; S.users = r.users; } else { const r = await API('office', { month: S.m }); if (n !== ln) return; S.rep = r; }
      at = Date.now(); S.live = true; $('net').textContent = ''; setTab(S.tab); }
    catch (e) { if (n !== ln) return; const t = fail(e); if (S.me) $('net').textContent = dg(t) + ' ثم اضغط «تحديث».'; } }
  $('rf').onclick = () => { saveDraft(); S.rep = null; load(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.live && !$('dlg').open && Date.now() - at > 30 * 60e3 && S.tab !== 'add' && S.tab !== 'names') { S.rep = null; load(); } });
  function gate(msg, fresh) { if (S.me) saveDraft(); S.me = null; S.live = false; S.cases = []; S.rep = null; S.users = []; S.sub = null; S.sel.clear(); ln++; $('rows').innerHTML = ''; $('lst').innerHTML = $('nms').innerHTML = $('pv').innerHTML = $('sum').innerHTML = ''; $('toast').hidden = true; $('top').hidden = true; $('act').hidden = true; $('net').textContent = '';
    for (const x of SECT) $('t-' + x).hidden = x !== (fresh ? 'setup' : 'login'); $('l-msg').textContent = msg || ''; $('s-demo').hidden = !S.trial; $('l-code').value = ''; }
  function enter(r) { S.me = r.user; S.who = r.user.id; S.agents = r.agents; trial(r.trial); $('u-n').textContent = dg(r.user.name); $('top').hidden = false; $('t-login').hidden = true; S.tab = ''; S.tab = TABS()[0][0]; setTab(S.tab); load(); }
  let marked = false; const trial = t => { if (marked && !!t === S.trial) return; marked = true; S.trial = !!t; $('try').hidden = !t; $('us-bulk').hidden = !t; if (t) setInterval(() => { document.querySelectorAll('iframe').forEach(f => f.remove()); $('ms').textContent = API.ms ? dg('آخر طلب: ' + API.ms + ' جزءًا من ألف من الثانية.') : ''; }, 500); PRINT.mark = t ? 'نسخة معاينة - قضايا وهمية' : ''; };
  const wait = (b, m, f) => async () => { b.disabled = true; m.textContent = ''; try { await f(); } catch (e) { m.textContent = dg(e.say || 'حدث خطأ. أعد المحاولة.'); if (!e.say) console.error(e); } finally { b.disabled = false; } };
  $('l-go').onclick = wait($('l-go'), $('l-msg'), async () => { const code = en($('l-code').value); if (code.replace(/\D/g, '').length < 11) { $('l-msg').textContent = 'اكتب الرمز كاملًا.'; return; } enter(await API('login', { code })); $('l-code').value = ''; });
  $('l-code').onkeydown = e => { if (e.key === 'Enter') $('l-go').click(); };
  $('s-go').onclick = wait($('s-go'), $('s-msg'), async () => { const name = $('s-name').value.trim(); if (name.length < 2) { $('s-msg').textContent = 'اكتب الاسم.'; return; } const r = await API('setup', { key: $('s-key').value.trim(), name }); $('s-key').value = ''; gate(); showCodes([{ name, code: r.code }], 'رمز مدير النظام'); });
  $('s-demo').onclick = wait($('s-demo'), $('s-msg'), async () => { const r = await API('demo', {}); gate(); showCodes(r.codes, 'رموز المعاينة'); });
  $('out').onclick = async () => { saveDraft(); try { await API('logout', {}); } catch (e) { return toast(e.say); } gate(); };
  drawMonths(); drawPills();
  API('me', {}).then(r => { trial(r.trial); r.user ? enter(r) : gate('', r.fresh); }).catch(e => { $('net').textContent = e.code === 'absent' ? 'الإحصائية الشهرية غير متاحة من هذا الرابط.' : dg(e.say || 'تعذّر الاتصال.') ; });
}
