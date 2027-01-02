// الرئيسية: إحصائية الوكلاء أكبر بطاقة، وتحتها النماذج الأربعة. ما يُحفظ هنا أعداد فقط لتظهر فورًا ودون اتصال: لا أرقام قضايا ولا أسماء.
{
  const $ = id => document.getElementById(id), K = CALC, { AUTH, KEEP, esc, ic, root, ls, hs } = KIT, m = AUTH.raw() || {}, st = root + 'statistics/?t=', J = (f, d) => { try { return JSON.parse(f) || d; } catch (e) { return d; } };
  if (/[#&]ny=/.test(location.hash)) location.replace(root + 'forms/' + location.hash);        // اختصار قديم يحمل إعدادات النماذج
  const day = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), nowM = day.slice(0, 7), M = (x => /^20\d\d-\d\d$/.test(x || '') && x <= K.shift(nowM, 1) ? x : +day.slice(8) <= 10 ? K.shift(nowM, -1) : nowM)(ls.g('ehs-m'));
  const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], mname = x => MON[+x.slice(5) - 1] + ' ' + x.slice(0, 4);
  const many = (n, one, two, few, lot) => n === 1 ? one : n === 2 ? two : n <= 10 ? n + ' ' + few : n + ' ' + lot, agent = m.role === 'agent', forms = !['agent', 'manager', 'deputy', 'admin'].includes(m.role);
  KIT.shell({ on: 'home', title: 'الرئيسية', sub: KIT.hello(), ptitle: m.name, psub: KIT.hello() + (forms ? '' : '، ' + (agent ? 'وكيل النيابة' : KIT.ROLE[m.role])) });
  $('f-h').textContent = forms ? 'اختر النموذج' : 'النماذج'; $('f-l').innerHTML = KIT.formCards(); document.body.classList.toggle('only', forms);
  const note = (t, b) => { $('note').hidden = !t; $('note').innerHTML = t ? `<span>${esc(t)}</span>${b || ''}` : ''; };
  const ended = () => note('انتهت مدة الدخول.', `<a href="${root}in/?to=home&why=ended">دخول</a>`);
  // ما تحتاجه الإحصائية من المستخدم يُفتح هناك مباشرة. رقم القضية لا يُكتب في الرابط
  const jump = (t, go) => { try { go ? sessionStorage.setItem('ehs-go', go) : sessionStorage.removeItem('ehs-go'); } catch (e) { } location.href = st + t; };
  let act = null; $('b-w').onclick = e => { if (e.target.closest('button') && act) act(); };
  const wait = (t, b, l, btn, f) => { act = f; $('b-w').innerHTML = `<div class="wt" data-t="${esc(t)}"><div><b>${esc(b)}</b><span>${esc(l)}</span></div><button type="button" class="k-b k-nb">${esc(btn)}</button></div>`; }, calm = (t, btn, f) => { act = f; $('b-w').innerHTML = `<div class="cm"><div>${esc(t)}</div>${btn ? `<button type="button" class="k-b k-cr">${esc(btn)}</button>` : ''}</div>`; };
  const nums = L => { $('b-n').innerHTML = [[L[0], agent ? 'مجموع الشهر' : 'المجموع'], [L[1], 'المتصرف فيها'], [L[2], 'نسبة التصرف']].map(x => `<div><b>${esc(x[0])}</b><small>${x[1]}</small></div>`).join(''); };
  const login = () => calm('أدخل رقمك السري من جديد لعرض أرقام اليوم.', 'دخول', () => location.href = root + 'in/?to=home&why=again');
  if (!forms) {
    const old = J(ls.g('nnh-home'), null), b = (c, i, t, h, k) => `<a class="k-b ${c}" href="${h}"${k ? ' ' + k : ''}>${i ? ic(i, 20) : ''}${t}</a>`;
    const kk = (agent ? 'load:' : 'office:') + M, kept = navigator.onLine ? KEEP.get(kk) : null;
    $('big').hidden = false; $('b-m').textContent = mname(M); nums(old && old.m === M && old.id === m.id ? old.n : ['-', '-', '-']); calm(navigator.onLine ? 'تُحدَّث الأرقام…' : 'لا يوجد اتصال. الأرقام من آخر تحديث، والنماذج تعمل دونه.');
    $('b-b').innerHTML = agent ? b('k-cr', 'plus', 'إدخال قضايا', st + 'add') + b('k-ol', '', 'فتح القضايا', st + 'list') + b('k-ol pc', 'print', 'طباعة البيان', st + 'print') : b('k-cr', 'bars', 'إحصائية النيابة', st + 'office') + (m.role === 'admin' ? b('k-ol pc', 'gear', 'الإدارة', st + 'users') : b('k-ol pc', 'check', 'المتابعة', st + 'state')) + b('k-ol', 'print', 'طباعة الكشوف', st + 'print');
    const save = n => { nums(n); ls.s('nnh-home', JSON.stringify({ id: m.id, m: M, n })); };
    const paint = r => {
        if (agent) { const fx = r.closed && r.closed.data && r.closed.data.fixed && r.closed.data.f, its = K.items(r.cases, M), w = fx ? fx.w : K.forAgent(its, m.id, 'w'), s = fx ? fx.s : K.forAgent(its, m.id, 's'), G = w.G + s.G, H = w.H + s.H; save([G, H, K.rateText(G ? H / G : null)]);
          const B = r.cases.filter(c => c.mine && (c.id[0] === 'N' || !c.hasr)), N = fx ? [] : its.filter(x => x.who === m.id && x.c.mine && x.i === x.c.spans.length - 1 && !x.sp.disp && !x.sp.act), chg = r.sub && r.sub.fig !== K.figKey(its, m.id);
          if (B.length) wait('تحتاج إكمال', many(B.length, 'قضية واحدة', 'قضيتان', 'قضايا', 'قضية'), 'باقية من ' + mname(K.shift(nowM, -1)).split(' ')[0] + '، بلا رقم آلي', 'إكمالها', () => jump('list', B.length === 1 ? B[0].id : 'num'));
          else if (N.length) wait('تحتاج إكمال', many(N.length, 'قضية باقية واحدة', 'قضيتان باقيتان', 'قضايا باقية', 'قضية باقية'), N.length === 1 ? hs(N[0].c.hasr) + ' حصر حولي' + '، بلا آخر إجراء' : 'بلا آخر إجراء', N.length === 1 ? 'إكمالها' : 'عرضها', () => jump('list', N.length === 1 ? N[0].c.id : 'need'));
          else if (r.closed) calm('إحصائية الشهر مقفلة.'); else if (chg) wait('تحتاج اعتمادًا', 'تغيرت الأرقام', 'بعد أن اعتمدت إحصائية الشهر', 'مراجعتها', () => jump('print'));
          else if (!G) calm('لا قضايا في هذا الشهر بعد.'); else if (!r.sub) calm('كل الباقية مكتملة. بقي اعتماد الإحصائية.', 'اعتمادها', () => jump('print')); else calm('كل الباقية مكتملة، والإحصائية معتمدة.');
        } else { const t = ['w', 's'].map(k => r.report.total[k][0]), G = t[0].G + t[1].G, H = t[0].H + t[1].H, L = r.agents.filter(g => g.active), late = L.filter(g => !r.subs.some(x => x.user_id === g.id && x.fig === r.report.rows[g.id].fig)).length; save([G, H, K.rateText(G ? H / G : null)]);
          if (r.closed) calm('الشهر مقفل، وكشوفه محفوظة كما طُبعت.'); else if (late) wait('لم يُكملوا', many(late, 'وكيل واحد', 'وكيلان', 'وكلاء', 'وكيلًا'), 'بلا اعتماد لإحصائية الشهر', 'عرضهم', () => jump('state')); else if (L.length) calm('كل الوكلاء اعتمدوا إحصائية الشهر.'); else if (m.role === 'admin') calm('لا يوجد وكلاء بعد. أضفهم من «المستخدمون».', 'إضافتهم', () => jump('users')); else calm('لا يوجد وكلاء بعد.'); }
    };
    const pull = async () => {
      if (!navigator.onLine) return; try { const r = await KIT.api({ action: agent ? 'load' : 'office', month: M }); KEEP.put(kk, r); paint(r); } catch (e) { if (KIT.shut(KIT.last)) return; if (['again', 'signin', 'change', 'role'].includes(e.code)) KEEP.clear(); if (e.code === 'again') return login(); if (e.code === 'signin' || e.code === 'change') return location.replace(root + 'in/?to=home' + (e.code === 'signin' ? '&why=ended' : '')); if (e.code === 'role') { AUTH.clear(); return location.replace(root + 'in/'); } if (!e.code && !(e instanceof TypeError) && !(e instanceof SyntaxError)) console.error(e); calm('تعذّر تحديث الأرقام الآن، والنماذج تعمل.', 'إعادة', () => { calm('تُحدَّث الأرقام…'); pull(); }); }
    };
    if (kept) try { paint(kept.r); } catch (e) { KEEP.clear(); }
    pull(); addEventListener('online', pull); let at = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at > 10 * 6e4) { at = Date.now(); pull(); } });
    document.addEventListener('click', e => { const a = e.target.closest('a[href*="/statistics/"]'); if (a && !navigator.onLine) { e.preventDefault(); note('إحصائية الوكلاء تحتاج إلى الشبكة، والنماذج تعمل دونها.'); scrollTo(0, 0); } });
  }
  if (/[?&]off=1/.test(location.search)) { note('إحصائية الوكلاء تحتاج إلى الشبكة، والنماذج تعمل دونها.'); history.replaceState(null, '', location.pathname); }
  addEventListener('k-guide', () => location.reload()); addEventListener('k-sign', () => { KEEP.clear(); location.reload(); }); KIT.still(ended); KIT.worker();
}
