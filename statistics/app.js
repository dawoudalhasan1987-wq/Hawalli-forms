// الشاشات. لا حساب هنا (calc.js)، والاتصال بالخادم كله في api.js، والأسماء في names.js.
{
  const $ = id => document.getElementById(id), K = CALC, get0 = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set0 = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } }, LS = { g: k => get0('ehs-' + k), s: (k, v) => set0('ehs-' + k, v) };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ar = () => get0('nnh-digits') !== 'en', hs = KIT.hs, WIDE = matchMedia('(min-width:980px)');
  // الأرقام على الشاشة 123، والمطبوع بالشكل الذي اختاره المستخدم كما كان
  const dg = s => String(s), pd = s => ar() ? String(s).replace(/%/g, '٪').replace(/(\d)\.(\d)/g, '$1٫$2').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
  const E = s => esc(dg(s)), en = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const kd = t => new Date(+t + 3 * 36e5).toISOString().slice(0, 10), today = () => kd(Date.now());      // تاريخ الكويت أينما كان الجهاز
  const dl = d => { if (!d) return '-'; const [y, m, x] = d.split('-'); return +x + ' ' + monthName(y + '-' + m).split(' ')[0] + (y === nowM.slice(0, 4) || y === S.m.slice(0, 4) ? '' : ' ' + y); };      // 21 ديسمبر
  const sl = d => d ? d.split('-').join('/') : '-', polOf = v => en(v).replace(/[^\d\/ -]/g, '').trim().slice(0, 30);
  const count = n => n === 0 ? 'لا قضايا' : n === 1 ? 'قضية واحدة' : n === 2 ? 'قضيتان' : n <= 10 ? n + ' قضايا' : n + ' قضية';     // عدد القضايا بصيغة عربية سليمة
  const nowM = today().slice(0, 7), first = +today().slice(8) <= 10 ? K.shift(nowM, -1) : nowM;    // أول أيام الشهر تُطبع إحصائية الشهر الماضي
  const S = { me: null, who: 0, agents: [], cases: [], sub: null, rep: null, users: [], m: LS.g('m') || first, tab: '', type: 'all', st: 'all', cid: '', q: '', sel: new Set(), nf: 'no', ot: 'w', pol: false, live: false, trial: false };
  const ag = id => S.agents.find(a => a.id === id) || { id, name: 'وكيل سابق' };
  const ROLE = { ...KIT.ROLE, forms: 'النماذج فقط' }, IC = KIT.ic;

  // ---------- الرأس ----------
  const months = []; for (let i = 1; i >= -14; i--) { const m = K.shift(nowM, i); if (m >= '2026-10') months.push(m); } if (!months.includes(S.m)) S.m = first;
  const opt = (v, t, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${E(t)}</option>`;
  const drawMonths = () => { $('mon').innerHTML = months.map(m => opt(m, monthName(m), S.m)).join(''); };
  const TABS = () => KIT.STATS[S.me.role], SECT = ['list', 'case', 'add', 'names', 'print', 'office', 'state', 'users'];
  const back = () => { if (history.state && history.state.c) history.back(); else open('list'); };
  function drawHead() { const t = S.tab, c = t === 'case' && S.cases.find(x => x.id === S.cid), L = TABS().find(x => x[0] === t), sub = t === 'users' ? '' : monthName(S.m);
    KIT.head({ on: c ? 'list' : t, title: c ? 'حصر ' + hs(c.hasr) : L ? L[1] : '', sub: c ? 'القضايا، ' + sub : ['إحصائية الوكلاء', sub].filter(Boolean).join('، '), back: c ? back : null }); document.title = c ? 'القضايا' : L ? L[1] : 'إحصائية الوكلاء'; }
  function setTab(t) {
    const T = TABS(); if (t === 'case' ? !S.cases.some(x => x.id === S.cid) : !T.some(x => x[0] === t)) t = T[0][0]; const fresh = S.shown !== t; S.tab = t; drawHead();
    for (const x of SECT) $('t-' + x).hidden = x !== t || !S.live; const slot = $('t-' + t).querySelector('[data-mon]'); if (slot) slot.append($('mon-l'));
    if (S.live && fresh) { S.shown = t; const e = $('t-' + t); e.classList.remove('k-in'); void e.offsetWidth; e.classList.add('k-in'); }
    render(); if (!S.live) return; if (t === 'names') drawNames(); if (t === 'add' && !$('rows').children.length) loadDraft();
  }
  const open = t => { const need = (t === 'users') !== (S.tab === 'users') && (t === 'users' ? !S.users.length : !S.rep && S.me.role !== 'agent'); setTab(t); try { t === 'case' ? history.pushState({ c: 1 }, '') : history.replaceState(null, '', '?t=' + S.tab); } catch (e) { } scrollTo(0, 0); if (need) load(); };
  addEventListener('popstate', () => { if (S.live && S.tab === 'case') { setTab('list'); scrollTo(0, S.y || 0); } });
  KIT.nav = a => { const t = new URL(a.href, location.href).searchParams.get('t'); if (!S.me || !t || !a.href.startsWith(KIT.root + 'statistics/')) return false; open(t); return true; };
  $('c-back').onclick = back; $('q-i').innerHTML = IC('search', 20); $('l-add').innerHTML = IC('plus', 18) + 'إدخال قضايا'; $('l-add').onclick = () => open('add'); $('o-pr').innerHTML = IC('print', 18) + 'طباعة الكشف'; $('o-pr').onclick = () => open('print'); $('pdf').innerHTML = IC('down', 18) + 'تنزيل PDF';
  $('mon').onchange = e => { S.m = e.target.value; LS.s('m', S.m); S.sel.clear(); S.rep = null; load(); };
  const reload = () => { saveDraft(); S.rep = null; load(); };
  KIT.extra = () => [['sync', 'تحديث البيانات', reload, '', 1]]; $('net').onclick = e => { if (e.target.closest('button')) reload(); };

  // ---------- أدوات ----------
  let tt; function toast(t, undo) { clearTimeout(tt); const b = $('toast'); b.innerHTML = `<span>${E(t)}</span>`; if (undo) { const u = document.createElement('button'); u.textContent = 'تراجع'; u.onclick = () => { b.hidden = true; undo(); }; b.append(u); } b.hidden = false; tt = setTimeout(() => b.hidden = true, undo ? 9000 : 4500); }
  // رد الخادم بالرفض: يُحدّث ما تغير، ويعيد إلى شاشة الدخول إن انتهت الجلسة
  const fail = e => { if (!e.code) console.error(e); if (e.cases) { merge(e.cases); render(); } if (['signin', 'again', 'change'].includes(e.code)) gate(e.code); return e.say || 'حدث خطأ في الصفحة. أعد فتحها.'; };
  const copy = c => JSON.parse(JSON.stringify(c));
  function merge(list) { for (const c of list || []) { const i = S.cases.findIndex(x => x.id === c.id); if (c.gone) { if (i >= 0) S.cases.splice(i, 1); } else if (i >= 0) S.cases[i] = c; else S.cases.push(c); } }
  let busy = false;
  async function run(action, body, msg, undo) { if (busy) return null; busy = true; const g = $('dlg').open && $('d-go'); if (g) g.disabled = true;
    try { const r = await API(action, body); merge(r.cases); if ($('dlg').open) close(); S.sel.clear(); if (S.tab === 'case' && !S.cases.some(c => c.id === S.cid)) setTab('list'); render(); toast(msg, undo && (() => undo(r))); return r; }
    catch (e) { const t = fail(e); if ($('dlg').open) { if (e.code === 'stale') { close(); toast(t); } else dmsg(t); } else if (S.tab === 'case' && e.code !== 'stale') cmsg(t); else toast(t); return null; } finally { busy = false; if (g) g.disabled = false; } }
  const its = m => K.items(S.cases, m || S.m);
  const mine = () => its().filter(x => x.who === S.who);
  function dialog(html, wire) { const f = $('dlg-f'); f.onchange = null; f.innerHTML = html + '<p class="note bad" id="d-msg" role="alert"></p>'; wire(f); if (!$('dlg').open) $('dlg').showModal(); }
  const close = () => $('dlg').close(); $('dlg').onclick = e => { if (e.target === $('dlg') || e.target.closest('[data-close]')) close(); };
  $('dlg-f').onsubmit = e => e.preventDefault();
  $('dlg-f').onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if ($('d-go')) $('d-go').click(); } };
  const dmsg = t => { $('d-msg').textContent = dg(t); $('d-msg').scrollIntoView({ block: 'nearest' }); };
  const cmsg = t => { const e = $('c-msg'); if (!e) return toast(t); e.textContent = dg(t); e.scrollIntoView({ block: 'center' }); };
  const defDate = () => S.m === nowM ? today() : '';
  const mainOk = v => /^(19|20)\d\d\/[1-9]\d{0,5}$/.test(v);
  const hasrOf = v => { v = en(v).replace(/\s/g, ''); const x = v.match(/^(\d{1,7})\/((?:19|20)\d\d)$/); return x ? x[2] + '/' + +x[1] : v; };   // يُكتب 123/2026، ويُقبل 2026/123. ويُحفظ بالسنة أولًا
  function saveAs(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }

  const needs = () => mine().filter(x => canAct(x) && !x.sp.act);      // باقية عنده بلا آخر إجراء

  // ---------- قائمة القضايا ----------
  const radio = (n, L, v) => L.map(x => `<label class="chip"><input type="radio" name="${n}" value="${x[0]}"${x[0] === v ? ' checked' : ''}><span>${E(x[1])}</span></label>`).join('');
  const folder = (tab, big, line, btn, id) => `<span class="fo-t">${E(tab)}</span><div class="fo"><div><b>${E(big)}</b><p>${E(line)}</p></div><button type="button" class="nb" id="${id}">${E(btn)}</button></div>`;
  function drawSum() {
    const a = its(), p = K.items(S.cases, K.shift(S.m, -1)), w = K.forAgent(a, S.who, 'w'), s = K.forAgent(a, S.who, 's'), pw = K.forAgent(p, S.who, 'w'), ps = K.forAgent(p, S.who, 's'), t = f => [f.G, f.H, f.I].join(' ، '), pm = monthName(K.shift(S.m, -1)).split(' ')[0];
    $('sum').innerHTML = [['الواردة: العدد، التصرف، الباقي', t(w)], ['الاستيفاء: العدد، التصرف، الباقي', t(s)], ['منها باقية من ' + pm, w.A + s.A], ['نسبة التصرف في الواردة', K.rateText(w.rate)], ['نسبة التصرف في الاستيفاء', K.rateText(s.rate)], ['نسبة ' + pm + ': الواردة، الاستيفاء', K.rateText(pw.rate) + ' ، ' + K.rateText(ps.rate)]].map(x => `<div class="dr"><span>${E(x[0])}</span><b>${E(x[1])}</b></div>`).join('');
  }
  const shown = () => { const q = en(S.q).trim(); return mine().filter(x => (S.type === 'all' || x.type === S.type) && (S.st === 'all' || (S.st === 'need' ? canAct(x) && !x.sp.act : (S.st === 'done') === x.done)) && (!q || (x.c.hasr + ' ' + hs(x.c.hasr) + ' ' + x.c.id + ' ' + x.c.crime).includes(q))).sort((a, b) => a.done - b.done || (b.sp.arrived + b.c.hasr).localeCompare(a.sp.arrived + a.c.hasr)); };
  const nav = () => { const n = document.querySelector('.k-nv'); if (n) n.hidden = !$('act').hidden; };      // شريط الإجراءات يحل محل القائمة على الهاتف
  const canAct = x => x.c.mine && x.i === x.c.spans.length - 1 && !x.sp.disp;
  function drawList() {
    const L = shown(), ok = L.filter(canAct); for (const id of [...S.sel]) if (!ok.some(x => x.c.id === id)) S.sel.delete(id);
    $('cnt').textContent = dg(count(L.length)); $('all').hidden = !ok.length; $('all').textContent = S.sel.size && S.sel.size === ok.length ? 'إلغاء التحديد' : dg('تحديد كل الباقية (' + ok.length + ')');
    const kind = x => x.done ? ['d', 'متصرف فيها'] : x.type === 's' ? ['s', 'استيفاء'] : ['w', 'واردة'], box = x => canAct(x) ? `<label><input type="checkbox" data-c="${esc(x.c.id)}" aria-label="تحديد ${E(hs(x.c.hasr))}"${S.sel.has(x.c.id) ? ' checked' : ''}></label>` : '', crime = x => E(x.c.crime) + (x.c.fam ? ' (عنف أسري)' : ''), on = x => S.sel.has(x.c.id) ? ' on' : '';
    $('lst').className = WIDE.matches ? 'card tb' : ''; const none = `<p class="mut">لا توجد قضايا بهذا الاختيار. ${mine().length ? '' : 'ابدأ من «إدخال قضايا».'}</p>`;
    $('lst').innerHTML = !L.length ? none : WIDE.matches ? `<table><tr><th>الحصر</th><th>الرقم الآلي</th><th>التهمة</th><th>الحالة</th><th>وردت</th><th>آخر إجراء</th><th><span class="vh">تحديد</span></th></tr>${L.map(x => { const d = x.sp.disp, [c, t] = kind(x); return `<tr data-row data-o="${esc(x.c.id)}" class="c-${c}${on(x)}"><td><button type="button" class="n">${E(hs(x.c.hasr))}</button></td><td>${esc(x.c.id)}</td><td class="w">${crime(x)}</td><td><span class="kt">${t}</span></td><td class="mu">${E(dl(x.sp.arrived))}</td><td class="w${x.done || x.sp.act ? '' : ' wn'}">${E(x.done ? d.kind + '، ' + dl(d.on) : x.sp.act ? x.sp.act + '، ' + dl(x.sp.actOn) : 'بلا آخر إجراء')}</td><td>${box(x)}</td></tr>`; }).join('')}</table>`
      : L.map(x => { const d = x.sp.disp, [c, t] = kind(x), line = x.done ? d.kind + '، ' + dl(d.on) : x.sp.act ? 'آخر إجراء: ' + x.sp.act + '، ' + dl(x.sp.actOn) : 'وردت ' + dl(x.sp.arrived) + '، بلا آخر إجراء';
        return `<div data-row class="c-${c}${on(x)}"><span class="kt">${t}</span><div class="kc"><button type="button" data-o="${esc(x.c.id)}"><small class="n-l">حصر</small><b class="n">${E(hs(x.c.hasr))}</b><div>${crime(x)}</div><small>${E((x.done && x.type === 's' ? 'استيفاء، ' : '') + line)}</small></button>${box(x)}</div></div>`; }).join('');
    $('act').hidden = !S.sel.size || S.tab !== 'list'; $('act-n').textContent = dg(S.sel.size); nav();
  }
  $('flt').onchange = e => { S[e.target.name === 'f-t' ? 'type' : 'st'] = e.target.value; drawList(); };
  $('q').oninput = e => { S.q = e.target.value; drawList(); };
  $('all').onclick = () => { const ok = shown().filter(canAct); if (S.sel.size === ok.length) S.sel.clear(); else ok.forEach(x => S.sel.add(x.c.id)); drawList(); };
  WIDE.addEventListener('change', () => { if (S.live && (S.tab === 'list' || S.tab === 'office')) render(); });
  $('lst').onclick = e => { if (e.target.closest('label')) return; const o = e.target.closest('[data-o]'); if (o) detail(o.dataset.o); };
  $('lst').onchange = e => { const i = e.target.dataset.c; if (!i) return; e.target.checked ? S.sel.add(i) : S.sel.delete(i); e.target.closest('[data-row]').classList.toggle('on', e.target.checked); const n = shown().filter(canAct).length; $('all').textContent = S.sel.size === n ? 'إلغاء التحديد' : dg('تحديد كل الباقية (' + n + ')'); $('act').hidden = !S.sel.size; nav(); $('act-n').textContent = dg(S.sel.size); };
  $('act').onclick = e => { const a = e.target.dataset.a; if (a === 'none') { S.sel.clear(); drawList(); } else if (a) ACT[a]([...S.sel]); };
  const pick = ids => ids.map(i => ({ id: i, v: S.cases.find(c => c.id === i).v }));
  const get = ids => ids.map(i => copy(S.cases.find(c => c.id === i)));
  const early = (L, d) => L.filter(c => { const s = K.last(c); return s.arrived > d || (s.moves || []).some(v => v.on > d); });
  const badDate = (L, d) => !d ? 'اختر التاريخ.' : d > today() ? 'التاريخ بعد اليوم.' : early(L, d).length ? 'التاريخ يسبق ورود القضية أو نقلها: ' + early(L, d).slice(0, 4).map(c => hs(c.hasr)).join('، ') : '';
  const ACT = {
    disp(ids) { dialog(`<h2>${E('التصرف في ' + count(ids.length))}</h2><div class="l">نوع التصرف<div class="chips">${radio('d-k', CFG.disp.map(x => [x, x]), CFG.disp[0])}</div></div><label class="l" id="d-ml" hidden>رقم حصر القضية الأصلية<input type="text" id="d-main" inputmode="numeric" placeholder="90001/2026"></label><label class="l">تاريخ التصرف<input type="date" id="d-on" value="${defDate()}" max="${today()}"></label><button type="button" class="pri" id="d-go">حفظ التصرف</button><button type="button" class="sec" data-close>رجوع</button>`, f => {
      const kind = () => f.querySelector('[name=d-k]:checked').value; f.onchange = () => { $('d-ml').hidden = kind() !== CFG.JOIN; };
      $('d-go').onclick = () => { const L = get(ids), on = $('d-on').value, k = kind(), mn = k === CFG.JOIN ? hasrOf($('d-main').value) : ''; const b = badDate(L, on); if (b) return dmsg(b); if (k === CFG.JOIN && !mainOk(mn)) return dmsg('اكتب رقم حصر القضية الأصلية بالشكل 90001/2026.'); if (mn && L.some(c => c.hasr === mn)) return dmsg('القضية الأصلية ضمن القضايا المحددة. ألغِ تحديدها أولًا.');
        run('disp', { items: pick(ids), kind: k, on, main: mn }, 'سُجل التصرف في ' + count(L.length) + '.' + (on.slice(0, 7) !== S.m ? ' ويظهر في إحصائية ' + monthName(on.slice(0, 7)) + '.' : ''), () => run('undisp', { items: pick(ids) }, 'أُلغي آخر إجراء.')); }; }); },
    move(ids) { dialog(`<h2>${E('نقل ' + count(ids.length) + ' إلى وكيل آخر')}</h2><label class="l">الوكيل<select id="d-to">${S.agents.filter(a => a.id !== S.who && a.active).map(a => opt(a.id, a.name)).join('')}</select></label><label class="l">تاريخ النقل<input type="date" id="d-on" value="${defDate()}" max="${today()}"></label><p class="mut">تُحسب واردة عند من تصل إليه، ومرة واحدة في مجموع النيابة. والأسماء لا تنتقل معها.</p><button type="button" class="pri" id="d-go">نقل</button><button type="button" class="sec" data-close>رجوع</button>`, () => {
      $('d-go').onclick = () => { const L = get(ids), on = $('d-on').value, to = +$('d-to').value, b = badDate(L, on); if (b) return dmsg(b); if (!to) return dmsg('اختر الوكيل.');
        run('move', { items: pick(ids), to, on }, 'نُقلت ' + count(L.length) + ' إلى ' + ag(to).name + '.', r => run('unmove', { items: ids.map(id => ({ id, v: r.vs[id] })) }, 'أُلغي النقل.')); }; }); },
    why(ids) { const s = ids.length === 1 ? K.last(get(ids)[0]) : {}; dialog(`<h2>${E('آخر إجراء في ' + count(ids.length))}</h2><label class="l">الإجراء<select id="d-act"><option value="">اختر</option>${CFG.acts.map(x => opt(x, x, s.act)).join('')}</select></label><label class="l">تاريخ الإجراء<input type="date" id="d-on" value="${esc(s.actOn || defDate())}" max="${today()}"></label><label class="l">سبب البقاء<select id="d-why"><option value="">اختر</option>${CFG.whys.map(x => opt(x, x, s.why)).join('')}</select></label><button type="button" class="pri" id="d-go">حفظ</button><button type="button" class="sec" data-close>رجوع</button>`, () => {
      $('d-go').onclick = () => { const L = get(ids), on = $('d-on').value; if (!$('d-act').value || !$('d-why').value) return dmsg('اختر آخر إجراء وسبب البقاء.'); if (!on || on > today() || L.some(c => K.last(c).arrived > on)) return dmsg('راجع تاريخ آخر إجراء: لا يسبق الورود ولا يتجاوز اليوم.'); run('why', { items: pick(ids), act: $('d-act').value, actOn: on, why: $('d-why').value }, 'حُفظ آخر إجراء في ' + count(L.length) + '.'); }; }); }
  };
  const crimeOpts = v => { const all = [...CFG.common, ...CFG.charges, CFG.OTHER]; return '<option value="">اختر التهمة</option><optgroup label="الأكثر استعمالًا">' + CFG.common.map(x => opt(x, x, v)).join('') + '</optgroup><optgroup label="باقي القائمة">' + [...CFG.charges, CFG.OTHER].map(x => opt(x, x, v)).join('') + '</optgroup>' + (v && !all.includes(v) ? opt(v, v, v) : ''); };
  // شاشة القضية: آخر إجراء وسبب البقاء، والأسماء على الجهاز، وباقي البيانات تُفتح عند الحاجة
  function detail(id) { S.cid = id; S.y = scrollY; open('case'); }
  function drawCase() {
    const id = S.cid, c0 = S.cases.find(x => x.id === id); if (!c0) return setTab('list'); drawHead();
    const c = copy(c0), s = K.last(c), n = NAMES.get(S.who, id), h = c.mine, act = h && !s.disp, f = $('cv');
    const log = c.spans.flatMap(p => [[p.arrived, (p.type === 's' ? 'وردت للاستيفاء' : 'وردت') + ' إلى ' + ag(p.agent).name + (p.src !== 'new' ? ' (' + CFG.sources[p.src] + ')' : '')], ...(p.moves || []).map(v => [v.on, 'نُقلت إلى ' + ag(v.to).name]), ...(p.disp ? [[p.disp.on, p.disp.kind + (p.disp.main ? ' ' + hs(p.disp.main) : '')]] : [])]);
    const dr = (a, b) => `<div class="dr"><span>${E(a)}</span><b>${E(b)}</b></div>`;
    f.innerHTML = `<h2>${E(c.crime)}${c.fam ? ' (عنف أسري)' : ''}</h2><div>${dr('الرقم الآلي', id)}${log.map(l => dr(l[1], dl(l[0]))).join('')}</div>
    ${act ? `<h2>آخر إجراء</h2><label class="l">الإجراء<select id="c-act"><option value="">اختر</option>${CFG.acts.map(x => opt(x, x, s.act)).join('')}</select></label><label class="l">تاريخ الإجراء<input type="date" id="c-on" value="${esc(s.actOn || (s.act ? '' : defDate()))}" max="${today()}"></label><label class="l">سبب البقاء<select id="c-why"><option value="">اختر</option>${CFG.whys.map(x => opt(x, x, s.why)).join('')}</select></label>` : ''}
    <label class="l"><span>المتهم <small>على هذا الجهاز فقط</small></span><input type="text" id="c-acc" value="${esc(n.acc)}"></label><label class="l"><span>المجني عليه <small>على هذا الجهاز فقط</small></span><input type="text" id="c-vic" value="${esc(n.vic)}"></label>
    ${h ? `<details id="c-more"><summary>تعديل بيانات القضية</summary><div class="more"><label class="l">التهمة<select id="c-cr">${crimeOpts(c.crime)}</select></label><div class="two"><label class="l">رقم الحصر<input type="text" id="c-hs" inputmode="numeric" value="${esc(hs(c.hasr))}"></label><label class="l">تاريخ الورود<input type="date" id="c-ar" value="${esc(s.arrived)}" max="${today()}"></label></div><label class="l">رقم المخفر (أرقام فقط)<input type="text" id="c-pl" inputmode="numeric" maxlength="30" value="${esc(c.police)}"></label><div class="chips"><label class="chip"><input type="checkbox" id="c-fm"${c.fam ? ' checked' : ''}><span>عنف أسري</span></label></div><button type="button" class="sec dan" id="c-del">حذف القضية</button></div></details>` : ''}
    <p class="note bad" id="c-msg" role="alert"></p><button type="button" class="pri" id="c-go">حفظ</button><div class="btns">${act ? '<button type="button" class="sec" id="c-disp">تصرف</button><button type="button" class="sec" id="c-move">نقل لوكيل آخر</button>' : ''}${h && s.disp ? '<button type="button" class="sec" id="c-un">إلغاء التصرف</button>' : ''}</div>`;
    const names = () => NAMES.setMany(S.who, { [id]: { acc: $('c-acc').value.trim(), vic: $('c-vic').value.trim() } });
    f.onsubmit = e => e.preventDefault(); $('c-acc').onchange = $('c-vic').onchange = names;
    $('c-go').onclick = async () => { cmsg(''); names(); if (!h) return toast('حُفظت الأسماء على هذا الجهاز.');
      const hs = hasrOf($('c-hs').value), a = $('c-ar').value, pl = polOf($('c-pl').value), bad = t => { $('c-more').open = true; cmsg(t); }; if (!mainOk(hs)) return bad('رقم الحصر بالشكل 90001/2026.'); if (!$('c-cr').value) return bad('اختر التهمة.');
      const prev = c.spans[c.spans.length - 2]; if (!a || a > today() || (s.disp && s.disp.on < a) || (s.moves || []).some(v => v.on < a) || (prev && prev.disp && prev.disp.on > a)) return bad('راجع تاريخ الورود: لا يتجاوز اليوم ولا تاريخ التصرف أو النقل.');
      const A = act ? $('c-act').value : '', W = act ? $('c-why').value : '', on = act ? $('c-on').value : '', some = A || W;
      if (some && (!A || !W)) return cmsg('اختر الإجراء وسبب البقاء معًا.'); if (some && (!on || on > today() || on < a)) return cmsg('راجع تاريخ الإجراء: لا يسبق الورود ولا يتجاوز اليوم.');
      const ed = hs !== c.hasr || $('c-cr').value !== c.crime || pl !== c.police || $('c-fm').checked !== c.fam || a !== s.arrived, wy = some && (A !== s.act || W !== s.why || on !== s.actOn), b = { hasr: hs, crime: $('c-cr').value, police: pl, fam: $('c-fm').checked, arrived: a };
      if (!ed && !wy) return toast('حُفظت الأسماء على هذا الجهاز.');
      if (ed && !(await run('edit', { id, v: c.v, ...b }, 'حُفظت بيانات القضية.'))) return; if (wy) await run('why', { items: pick([id]), act: A, actOn: on, why: W }, 'حُفظ آخر إجراء.'); };
    if ($('c-disp')) { $('c-disp').onclick = () => ACT.disp([id]); $('c-move').onclick = () => ACT.move([id]); }
    if ($('c-un')) $('c-un').onclick = () => { const d = s.disp; run('undisp', { items: pick([id]) }, 'أُلغي التصرف وعادت القضية باقية.', () => run('disp', { items: pick([id]), ...d }, 'عاد التصرف كما كان.')); };
    if ($('c-del')) $('c-del').onclick = e => { const b = e.target; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'تأكيد الحذف'; return; } run('remove', { id, v: c.v }, 'حُذفت القضية.').then(r => { if (r && !S.cases.some(x => x.id === id)) NAMES.setMany(S.who, { [id]: { acc: '', vic: '' } }); }); };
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
    if (!s.disp) return { t: 'dup', m: 'الرقم الآلي مسجل، والقضية عندك (حصر ' + hs(c.hasr) + ').' };
    if (type !== 's') return { t: 'dup', m: 'الرقم الآلي مسجل، وتصرفت فيها (حصر ' + hs(c.hasr) + '). إن عادت للاستيفاء فاختر «استيفاء».' };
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
    if (!crime) return msg('اختر التهمة.'); if (!on || on > today()) return msg('راجع تاريخ الورود.'); if (dn && (!dd || dd < on || dd > today())) return msg('راجع تاريخ التصرف: لا يسبق الورود ولا يتجاوز اليوم.'); if (dn && dk === CFG.JOIN && !mainOk(mn)) return msg('اكتب رقم حصر القضية الأصلية بالشكل 90001/2026.');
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
    $('nms').innerHTML = (NAMES.works ? '' : '<p class="note bad">هذا المتصفح لا يحفظ الأسماء، وستضيع عند إغلاق الصفحة.</p>') + (L.map(x => { const n = all[x.c.id] || ['', '']; return `<div class="nm"><span><b>${E(hs(x.c.hasr))}</b> ${E(x.c.crime)}</span><div class="two"><input type="text" data-n="acc" data-i="${esc(x.c.id)}" placeholder="المتهم" aria-label="المتهم في ${E(hs(x.c.hasr))}" value="${esc(n[0])}"><input type="text" data-n="vic" data-i="${esc(x.c.id)}" placeholder="المجني عليه" aria-label="المجني عليه في ${E(hs(x.c.hasr))}" value="${esc(n[1])}"></div></div>`; }).join('') || '<p class="mut">لا توجد قضايا بلا اسم في هذا الشهر.</p>');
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
  // التوقيع من هذا الجهاز وللحساب الداخل وحده. يُقرأ من جديد قبل كل معاينة وملف
  const mySign = async () => { const u = isAgent() && SIGN.agent() && SIGN.agent().id === S.me.id && SIGN.on() && mine().length ? SIGN.img() : ''; PRINT.sign = null; if (u) { const i = new Image(); i.src = u; await i.decode(); PRINT.sign = i; } };
  const drawSign = () => { const b = $('p-sg'); b.hidden = !isAgent(); if (b.hidden) return; b.innerHTML = SIGN.has() ? `<label class="k-sw"><input type="checkbox" id="p-sn"${SIGN.on() ? ' checked' : ''}><span>طباعة التوقيع</span></label>` : '<button type="button" id="p-sa">إضافة توقيعك إلى المطبوع</button>'; if (SIGN.has()) $('p-sn').onchange = e => { SIGN.set({ on: e.target.checked }); preview(); }; else $('p-sa').onclick = () => SIGN.open(); };
  addEventListener('k-sign', () => { if (S.tab === 'print' && S.me) { drawSign(); preview(); } });
  const isAgent = () => S.me.role === 'agent', pagesNow = () => isAgent() ? PRINT.agentPages(S.cases, S.m, S.me, NAMES.all(S.who)) : PRINT.officePages(S.rep.report, S.rep.agents);
  function drawPrint() {
    $('p-info').hidden = $('p-sum').hidden = !isAgent(); $('p-h').textContent = isAgent() ? 'بيان ' + monthName(S.m) : 'كشوف ' + monthName(S.m); if (isAgent()) drawSum(); $('p-d').innerHTML = radio('p-d', [['ar', 'أرقام ١٢٣'], ['en', 'أرقام 123']], ar() ? 'ar' : 'en'); drawSign();
    if (isAgent()) { const L = mine(), names = NAMES.all(S.who), sub = S.sub, nn = L.filter(x => !(names[x.c.id] || [])[0]).length, nw = L.filter(x => !x.done && !x.sp.act).length, chg = sub && sub.fig !== K.figKey(its(), S.who), on = sub ? sl(kd(new Date(sub.at))) : '';
      $('p-info').innerHTML = `<h2>اعتماد إحصائية ${E(monthName(S.m))}</h2><p class="${chg ? 'note bad' : 'mut'}">${E(chg ? 'تغيرت الأرقام بعد اعتمادها في ' + on + '. اعتمدها من جديد.' : sub ? 'اعتُمدت في ' + on + '.' : 'بعد مراجعة الأرقام اعتمدها لتظهر عند مدير النيابة مكتملة.')}</p>${nw ? `<p class="note bad">${E('باقية بلا آخر إجراء: ' + nw)}</p>` : ''}${nn ? `<p class="mut">${E('بلا اسم متهم: ' + nn + '، وتُطبع الخانة فارغة.')}</p>` : ''}<button type="button" class="${sub && !chg ? 'sec' : 'pri'}" id="sub">${sub && !chg ? 'إلغاء الاعتماد' : 'اعتماد الإحصائية'}</button>`;
      $('sub').onclick = async e => { e.target.disabled = true; try { const r = await API(sub && !chg ? 'unsubmit' : 'submit', { month: S.m }); S.sub = r.sub; drawPrint(); toast(sub && !chg ? 'أُلغي الاعتماد.' : 'اعتُمدت إحصائية ' + monthName(S.m) + '.'); } catch (x) { toast(fail(x)); e.target.disabled = false; } }; }
    preview();
  }
  $('p-d').onchange = e => { set0('nnh-digits', e.target.value); preview(); };
  // خطوط المطبوع وشعاراته تُحمل عند أول طباعة، فتبقى الصفحة خفيفة
  let kit; const printKit = () => kit ||= Promise.all([new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'fonts.css'; l.onload = ok; l.onerror = no; document.head.append(l); }), new Promise((ok, no) => { const x = document.createElement('script'); x.src = 'logos.js'; x.onload = ok; x.onerror = no; document.head.append(x); })]).catch(e => { kit = null; throw e; });
  let pvN = 0, urls = []; async function preview() { const n = ++pvN; await new Promise(r => setTimeout(r, 120)); if (n !== pvN || !S.live) return; try { await printKit(); await mySign(); const js = await PRINT.jpegs(pagesNow, 1.1, pd); if (n !== pvN) return; urls.forEach(u => URL.revokeObjectURL(u)); urls = js.map(j => URL.createObjectURL(j.blob)); $('pv').innerHTML = urls.map((u, i) => `<img src="${u}" alt="${E('صفحة ' + (i + 1))}">`).join(''); $('p-msg').textContent = dg('عدد الصفحات: ' + js.length); } catch (e) { console.error(e); $('p-msg').textContent = 'تعذّر رسم المعاينة في هذا المتصفح.'; } }
  $('pdf').onclick = async e => { const b = $('pdf'), m = t => $('p-msg').textContent = dg(t); b.disabled = true; m('يُجهز الملف…');
    try { await printKit(); await mySign(); const js = await PRINT.jpegs(pagesNow, 2.2, pd, (i, t) => m('صفحة ' + i + ' من ' + t)), f = await PRINT.pdf(js); saveAs(f, (isAgent() ? 'إحصائية ' + S.me.name : 'كشف النيابة') + ' - ' + monthName(S.m) + (S.trial ? ' - معاينة' : '') + '.pdf'); m('نزل الملف على هذا الجهاز.'); }
    catch (x) { console.error(x); m('تعذّر حفظ الملف.'); } finally { b.disabled = false; } };

  // ---------- شاشة مدير النيابة ----------
  function drawOffice() {
    const R = S.rep.report, t = S.ot, H = ['وكيل النيابة', 'الباقية', 'التصرف', 'الباقي', 'الواردة', 'التصرف', 'الباقي', 'المجموع', 'التصرف الكلي', 'الباقي الكلي', 'النسبة'], v = f => [f.A, f.B, f.C, f.D, f.E, f.F, f.G, f.H, f.I, K.rateText(f.rate)], tr = (n, f, c) => `<tr${c ? ' class="t"' : ''}><td class="n">${E(n)}</td>${v(f).map(x => `<td>${E(x)}</td>`).join('')}</tr>`, o = R.total[t][0];
    $('o-n').innerHTML = [[o.G, 'المجموع'], [o.H, 'المتصرف فيها'], [o.I, 'الباقي'], [K.rateText(o.rate), 'النسبة']].map(x => `<div><b>${E(x[0])}</b><small>${E(x[1])}</small></div>`).join('');
    const barOf = f => `<div class="tr${f.G ? '' : ' z'}"><i style="width:${f.G ? 100 * f.H / f.G : 0}%"></i></div>`;
    $('o-bars').innerHTML = !S.rep.agents.length ? '<p class="mut">لا يوجد وكلاء بعد.</p>' : WIDE.matches ? `<table><tr><th>م</th><th>وكيل النيابة</th><th>الباقية</th><th>الواردة</th><th>المجموع</th><th>التصرف</th><th>الباقي</th><th class="wb">نسبة التصرف</th></tr>${[...S.rep.agents.map((g, i) => [i + 1, g.name, R.rows[g.id][t]]), ['', 'مجموع النيابة', o, 1]].map(x => `<tr${x[3] ? ' class="t"' : ''}><td class="mu">${x[0]}</td><td class="nmx">${E(x[1])}</td>${[x[2].A, x[2].D, x[2].G, x[2].H, x[2].I].map(v => `<td>${v}</td>`).join('')}<td><div class="rt"><b>${E(K.rateText(x[2].rate))}</b>${barOf(x[2])}</div></td></tr>`).join('')}</table>`
      : S.rep.agents.map((g, i) => { const f = R.rows[g.id][t]; return `<div class="wh"><div><span>${i + 1}. ${E(g.name)}</span><b>${E(K.rateText(f.rate))}</b></div>${barOf(f)}<small>${E('المجموع ' + f.G + '، المتصرف فيها ' + f.H + '، الباقي ' + f.I)}</small></div>`; }).join('');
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
    const row = (u, i) => `<div class="it"><button type="button" data-u="${u.id}"><span class="r1"><b>${E((i >= 0 ? (i + 1) + '. ' : '') + u.name)}</b><span class="tag ${u.active && !u.must && !u.locked ? 'd' : 'o'}">${!u.active ? 'موقوف' : u.locked ? 'مقفل' : !u.last_in ? 'لم يدخل بعد' : u.must ? 'لم يغير المؤقت' : 'يعمل'}</span></span><span class="s"><span dir="ltr">${esc(u.code)}</span>${E(['', u.role === 'agent' || u.role === 'forms' ? '' : ROLE[u.role], u.sec && 'أمين السر: ' + u.sec, u.open ? 'عنده ' + count(u.open) + ' باقية' : ''].filter((x, k) => !k || x).join('، '))}</span></button></div>`, of = k => S.users.filter(u => k(u) && (!S.uw || (u.active && (u.locked || !u.last_in)))).map(u => row(u, -1)).join('');
    const act = S.users.filter(u => u.active), wait = act.filter(u => !u.last_in).length, lock = act.filter(u => u.locked).length;
    $('us-w').innerHTML = wait || lock ? folder(lock ? 'تحتاج إليك' : 'لم يدخلوا بعد', lock ? (lock === 1 ? 'حساب مقفل' : 'حسابات مقفلة: ' + lock) : wait === 1 ? 'مستخدم واحد' : 'مستخدمون: ' + wait, lock ? 'افتح الحساب لفك القفل أو لرقم جديد' + (wait ? '. ولم يدخل بعد: ' + wait : '') : 'سلّمهم أرقامهم المؤقتة ليدخلوا أول مرة', S.uw ? 'عرض الكل' : 'عرضهم', 'us-go') : ''; if ($('us-go')) $('us-go').onclick = () => { S.uw = !S.uw; drawUsers(); }; if (!wait && !lock) S.uw = false;
    $('us-c').innerHTML = [[act.length, 'المستخدمون'], [wait, 'لم يدخلوا بعد'], [S.users.length - act.length, 'موقوفون']].map(x => `<div><b>${E(x[0])}</b><small>${E(x[1])}</small></div>`).join(''); const see = u => !S.uw || (u.active && (u.locked || !u.last_in));
    $('us-n').textContent = dg(agentsU().filter(u => u.active).length); $('us-a').innerHTML = agentsU().map((u, i) => see(u) ? row(u, i) : '').join('') || '<p class="mut">أضف وكلاء النيابة بترتيب الأقدمية.</p>'; $('us-m').innerHTML = of(u => u.role === 'manager' || u.role === 'admin'); $('us-f').innerHTML = of(u => u.role === 'forms') || '<p class="mut">أمناء السر ومن لا إحصائية لهم: أضفهم بصلاحية «النماذج فقط».</p>';
  }
  const showCodes = (list, t) => dialog(`<h2>${E(t)}</h2><p class="note bad">الرقم السري مؤقت ويظهر هذه المرة فقط. سلّمه لصاحبه وحده، ويغيره عند أول دخول.</p><div class="codes">${list.map(x => `<div><span>${E(x.name)}</span><b>${esc(x.code)}</b><b>${esc(x.pin)}</b></div>`).join('')}</div><button type="button" class="pri" id="d-go">نسخ</button><button type="button" class="sec" data-close>تم</button>`, () => { $('d-go').onclick = async () => { try { await navigator.clipboard.writeText(list.map(x => x.name + ': ' + x.code + ' ، ' + x.pin).join('\n')); dmsg('نُسخت.'); } catch (e) { dmsg('تعذّر النسخ. اكتبها يدويًا.'); } }; });
  const DID = { user_add: 'أضاف', user_edit: 'عدّل بيانات', user_stop: 'أوقف', user_start: 'أعاد تشغيل', user_code: 'أصدر رقمًا جديدًا لـ', user_unlock: 'فك قفل', user_order: 'غيّر ترتيب الأقدمية', user_gate_on: 'شغّل الدخول بالرمز للنماذج', user_gate_off: 'أوقف الدخول بالرمز للنماذج', admin_handover: 'نقل قضايا' };
  $('us-log').ontoggle = async e => { if (!e.target.open) return; const b = $('us-ll'); b.textContent = 'جارٍ التحميل…'; try { const { log } = await API('log', {}); b.innerHTML = log.map(x => `<div class="dr"><span>${E((x.by || '') + ': ' + (DID[x.action] || x.action) + (x.who ? ' ' + x.who : ''))}</span><b>${E(dl(kd(new Date(x.at))) + ' ' + new Date(+new Date(x.at) + 3 * 36e5).toISOString().slice(11, 16))}</b></div>`).join('') || '<p class="mut">لا شيء بعد.</p>'; } catch (x) { b.textContent = dg(fail(x)); } };
  const roleChips = v => radio('d-r', Object.entries(ROLE), v);
  // طلب من شاشة الإدارة داخل نافذة: يعرض سبب الرفض فيها
  async function admin(f) { if (busy) return; busy = true; try { await f(); drawUsers(); S.rep = null; } catch (e) { const t = fail(e); if ($('dlg').open) dmsg(t); else toast(t); } finally { busy = false; } }
  const call = async (a, b) => { const r = await API(a, b); if (r.users) { S.users = r.users; } return r; };
  $('us-add').onclick = () => dialog(`<h2>إضافة مستخدم</h2><label class="l">الاسم<input type="text" id="d-n" maxlength="80"></label><div class="l">الصلاحية<div class="chips">${roleChips('agent')}</div></div><label class="l">أمين السر (اختياري)<input type="text" id="d-s" maxlength="80"></label><label class="l">رمز المستخدم (إن تُرك فارغًا يُعطى تلقائيًا)<input type="text" id="d-c" maxlength="12" dir="ltr" autocapitalize="characters" autocomplete="off" placeholder="PRS-05"></label><button type="button" class="pri" id="d-go">إضافة وإصدار رقم مؤقت</button><button type="button" class="sec" data-close>رجوع</button>`, f => { $('d-go').onclick = () => { const name = $('d-n').value.trim(); if (name.length < 2) return dmsg('اكتب الاسم.'); admin(async () => { const r = await call('user_add', { name, sec: $('d-s').value.trim(), role: f.querySelector('[name=d-r]:checked').value, code: en($('d-c').value).trim() }); showCodes([{ name, code: r.code, pin: r.pin }], 'بيانات الدخول'); }); }; });
  $('us-list').onclick = () => dialog('<h2>إضافة قائمة وكلاء</h2><label class="l">اسم في كل سطر، بترتيب الأقدمية<textarea id="d-t"></textarea></label><button type="button" class="pri" id="d-go">إضافة وإصدار الأرقام</button><button type="button" class="sec" data-close>رجوع</button>', () => { $('d-go').onclick = () => { const L = $('d-t').value.split('\n').map(x => x.replace(/^[\s\d٠-٩.\-)]+/, '').trim()).filter(x => x.length > 1).slice(0, 100); if (!L.length) return dmsg('اكتب اسمًا واحدًا على الأقل.');
    admin(async () => { const out = []; $('d-go').disabled = true; try { for (const name of L) { $('d-go').textContent = dg('يُضاف ' + (out.length + 1) + ' من ' + L.length); const r = await call('user_add', { name: name.slice(0, 80), sec: '', role: 'agent', code: '' }); out.push({ name, code: r.code, pin: r.pin }); } } catch (e) { if (!out.length) throw e; toast('توقفت الإضافة بعد ' + out.length + '. أضف الباقي من جديد.'); } showCodes(out, 'بيانات الدخول'); }); }; });
  $('us-bulk').onclick = () => admin(async () => { const r = await call('bulk', {}); toast('أُضيفت ' + count(r.n) + ' وهمية.'); await call('users', {}); $('us-bulk').hidden = true; });
  for (const b of ['us-a', 'us-m', 'us-f']) $(b).onclick = e => { const o = e.target.closest('[data-u]'); if (o) userDlg(S.users.find(u => u.id === +o.dataset.u)); };
  function userDlg(u) {
    const L = agentsU(), at = L.indexOf(u) + 1;
    dialog(`<h2>${E(u.name)}</h2><p class="mut">${E(ROLE[u.role])}</p><label class="l">الاسم<input type="text" id="d-n" maxlength="80" value="${esc(u.name)}"></label><label class="l">أمين السر<input type="text" id="d-s" maxlength="80" value="${esc(u.sec)}"></label><label class="l">رمز المستخدم<input type="text" id="d-c" maxlength="12" dir="ltr" autocapitalize="characters" autocomplete="off" value="${esc(u.code)}"></label>${at ? `<label class="l yr">الترتيب في الأقدمية<input type="text" id="d-o" inputmode="numeric" value="${E(at)}"></label>` : `<div class="l">الصلاحية<div class="chips">${roleChips(u.role)}</div></div>`}<div class="chips"><label class="chip"><input type="checkbox" id="d-a"${u.active ? ' checked' : ''}><span>الحساب يعمل</span></label></div><p class="mut">${E(u.last_in ? 'آخر دخول: ' + dl(kd(new Date(u.last_in))) + '.' : 'لم يدخل بعد.')} إيقاف الحساب يخرجه من كل أجهزته، وتبقى قضاياه محفوظة.</p>
    <button type="button" class="pri" id="d-go">حفظ</button><div class="btns"><button type="button" class="sec" id="d-code">رقم سري جديد</button>${u.locked ? '<button type="button" class="sec" id="d-unl">فك القفل</button>' : ''}${u.open ? `<button type="button" class="sec" id="d-hand">${E('نقل قضاياه الباقية (' + u.open + ')')}</button>` : ''}<button type="button" class="sec" data-close>رجوع</button></div>`, f => {
      $('d-go').onclick = () => { const name = $('d-n').value.trim(), o = at ? +en($('d-o').value) : 0; if (name.length < 2) return dmsg('اكتب الاسم.'); if (at && (!o || o > L.length)) return dmsg('الترتيب من 1 إلى ' + L.length + '.');
        admin(async () => { await call('user_edit', { id: u.id, code: en($('d-c').value).trim(), name, sec: $('d-s').value.trim(), role: at ? 'agent' : f.querySelector('[name=d-r]:checked').value, active: $('d-a').checked }); if (at && o !== at) { const ids = L.map(x => x.id).filter(x => x !== u.id); ids.splice(o - 1, 0, u.id); await call('user_order', { ids }); } close(); toast('حُفظت بيانات ' + name + '.'); }); };
      if ($('d-unl')) $('d-unl').onclick = () => admin(async () => { await call('user_unlock', { id: u.id }); close(); toast('فُك القفل عن ' + u.name + '.'); });
      $('d-code').onclick = e => { if (!e.target.dataset.y) { e.target.dataset.y = 1; e.target.textContent = 'تأكيد: يتوقف الرقم الحالي'; return; } admin(async () => { const r = await call('user_code', { id: u.id }); showCodes([{ name: u.name, code: r.code, pin: r.pin }], 'رقم سري جديد'); }); };
      if ($('d-hand')) $('d-hand').onclick = () => dialog(`<h2>${E('نقل ' + count(u.open) + ' من ' + u.name)}</h2><label class="l">إلى الوكيل<select id="d-to">${L.filter(a => a.id !== u.id && a.active).map(a => opt(a.id, a.name)).join('')}</select></label><label class="l">تاريخ النقل<input type="date" id="d-on" value="${today()}" max="${today()}"></label><p class="mut">لا توجد أسماء الأطراف في الخادم، فيسلمها له الوكيل السابق في ملف الأسماء أو يكتبها من جديد.</p><button type="button" class="pri" id="d-go">نقل</button><button type="button" class="sec" data-close>رجوع</button>`, () => { $('d-go').onclick = () => { const to = +$('d-to').value, on = $('d-on').value; if (!to || !on) return dmsg('اختر الوكيل والتاريخ.'); admin(async () => { const r = await call('handover', { from: u.id, to, on }); close(); toast('نُقلت ' + count(r.n) + '.'); }); }; });
    });
  }

  // ---------- الدخول والتشغيل ----------
  function render() { if (!S.live) return; if (S.tab === 'case') drawCase();
    if (S.tab === 'list') { const M = mine(), n = M.filter(x => x.done).length, nd = needs().length; if (S.st === 'need' && !nd) S.st = 'open'; $('flt').innerHTML = radio('f-s', [['all', 'الكل ' + M.length], ['open', 'الباقية ' + (M.length - n)], ['done', 'المتصرف فيها ' + n], ...(nd ? [['need', 'بلا آخر إجراء ' + nd]] : [])], S.st) + (M.some(x => x.type === 's') || S.type !== 'all' ? `<select name="f-t" class="cs" aria-label="نوع القضايا">${[['all', 'كل الأنواع'], ['w', 'الواردة'], ['s', 'الاستيفاء']].map(x => opt(x[0], x[1], S.type)).join('')}</select>` : ''); drawList(); } else { $('act').hidden = true; nav(); }
    if (S.tab === 'office' && S.rep) drawOffice(); if (S.tab === 'state' && S.rep) drawState(); if (S.tab === 'print' && (isAgent() || S.rep)) drawPrint(); if (S.tab === 'add') num(); if (S.tab === 'users') drawUsers(); }
  let ln = 0, at = 0;
  // يُقرأ الخادم عند الفتح، وتغيير الشهر، وزر التحديث، والعودة إلى الصفحة بعد غياب. لا اتصال دائم.
  async function load() { const n = ++ln; $('net').textContent = 'جارٍ التحميل…'; S.live = false; for (const x of SECT) $('t-' + x).hidden = true; $('act').hidden = true; nav();
    try { const P = pre && pre.m === S.m && pre.t === (S.tab === 'users') ? pre.p : null; pre = null; if (isAgent()) { const r = await (P || API('load', { month: S.m })); if (n !== ln) return; S.cases = r.cases; S.sub = r.sub; S.agents = r.agents; } else if (S.tab === 'users') { const r = await (P || API('users', {})); if (n !== ln) return; S.users = r.users; } else { const r = await (P || API('office', { month: S.m })); if (n !== ln) return; S.rep = r; }
      at = Date.now(); S.live = true; $('net').textContent = ''; setTab(S.tab); }
    catch (e) { if (n !== ln) return; const t = fail(e); if (S.me) $('net').innerHTML = `<span>${E(t)}</span><button type="button" class="sec sm">تحديث</button>`; } }
  let pre = null;       // طلب البيانات يخرج مع طلب التحقق من الدخول، فلا ينتظر أحدهما الآخر
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.live && !$('dlg').open && Date.now() - at > 30 * 60e3 && S.tab !== 'add' && S.tab !== 'names') { S.rep = null; load(); } });
  // انتهى الدخول: تُحفظ مسودة الإدخال على الجهاز، ثم شاشة الدخول
  function gate(code) { if (S.me) saveDraft(); S.live = false; location.replace('../in/?to=statistics' + (S.tab && S.tab !== 'case' ? '&t=' + S.tab : '') + (code === 'again' ? '&why=again' : code === 'signin' ? '&why=ended' : '')); }
  let marked = false; const trial = t => { if (marked) return; marked = true; S.trial = !!t; $('try').hidden = !t; $('us-bulk').hidden = !t; if (t) setInterval(() => { document.querySelectorAll('iframe').forEach(f => f.remove()); $('ms').textContent = API.ms ? dg('آخر طلب ' + API.ms + ' جزءًا من ألف من الثانية.') : ''; }, 500); PRINT.mark = t ? 'نسخة معاينة - قضايا وهمية' : ''; };
  drawMonths();
  // الشاشة المطلوبة من الرابط، وما طلبته الرئيسية: قضية بعينها أو ما يحتاج إكمالًا
  const me = KIT.AUTH.raw() || {}, want = new URLSearchParams(location.search).get('t'); let go = ''; try { go = sessionStorage.getItem('ehs-go') || ''; sessionStorage.removeItem('ehs-go'); } catch (e) { }
  if (me.role === 'forms') location.replace('../'); else {
    S.me = me; KIT.shell({ title: 'إحصائية الوكلاء' }); S.tab = TABS().some(x => x[0] === want) ? want : TABS()[0][0]; drawHead(); S.me = null;
    { const p = me.role === 'agent' ? API('load', { month: S.m }) : API(S.tab === 'users' ? 'users' : 'office', S.tab === 'users' ? {} : { month: S.m }); p.catch(() => { }); pre = { m: S.m, t: S.tab === 'users', p }; }
    API('me', {}).then(r => { trial(r.trial); if (!r.user) return gate('signin'); if (r.user.must) { KIT.AUTH.clear(); return gate(''); } if (!r.fresh) return gate('again'); KIT.AUTH.set(r);
      if (r.user.role !== me.role) return location.reload();
      S.me = r.user; S.who = r.user.id; S.agents = r.agents; document.body.dataset.ready = 1; return load().then(() => { if (!go || !S.live || S.me.role !== 'agent') return; if (go === 'need') { S.st = 'need'; render(); } else if (S.cases.some(x => x.id === go)) detail(go); }); })
      .catch(e => { $('net').innerHTML = `<span>${E(e.code === 'absent' ? 'إحصائية الوكلاء غير متاحة من هذا الرابط.' : e.say || 'تعذّر الاتصال.')}</span><button type="button" class="sec sm">تحديث</button>`; $('net').onclick = x => { if (x.target.closest('button')) location.reload(); }; });
  }
}
