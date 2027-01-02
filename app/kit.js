// ما يشترك فيه التطبيق كله: علامة الدخول على الجهاز، والقائمة والشريطان، والمظهر، وحجم الخط، ونافذة الحساب
(function (G) {
  const g = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, s = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } };
  const P = { swap: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', grip: '<path d="M5 8h14M5 12h14M5 16h14"/>', aa: '<text x="12" y="17" text-anchor="middle" font-size="15.5" font-weight="600" fill="currentColor" stroke="none" direction="ltr">Aa</text>', pen: '<path d="M3 17c3 0 4-10 7-10 2.5 0-1 9 1.5 9 2 0 2-4 4-4 1.5 0 .5 3 2 3 1 0 1.5-1 3-1M3 21h18"/>', home: '<path d="M3 11l9-8 9 8M5 9.5V20h5v-6h4v6h5V9.5"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>', plus: '<path d="M12 5v14M5 12h14"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>', bars: '<path d="M5 20v-7M12 20V5M19 20v-10M3 20h18"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>', name: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', check: '<path d="M4 12l5 5L20 6"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c1-4 3-5 6-5s5 1 6 5M16 5a3.5 3.5 0 010 6.5M18 15c2 .6 3 2 3.5 5"/>', back: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', more: '<path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="2.6"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', mail: '<path d="M3 6h18v13H3zM3 7l9 7 9-7"/>', tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 8h.1"/>', folder: '<path d="M3 6h6l2 2.500h10V19H3zM7 13h10M7 16h6"/>', copy: '<path d="M9 4h6v3H9zM9 5.500H6V21h12V5.500h-3"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', done: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12.200l2.800 2.800L16 9.500"/>', seal: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5"/>', sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>', moon: '<path d="M19 14.5A8 8 0 019.5 5 7.5 7.5 0 1019 14.5z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>', down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>', gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', sync: '<path d="M20 11a8 8 0 00-14-4L4 9M4 4v5h5M4 13a8 8 0 0014 4l2-2M20 20v-5h-5"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.8 18.3h2.4"/>', out: '<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>' };
  const ic = (n, z) => `<svg width="${z || 22}" height="${z || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const D = document.documentElement, esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ROLE = { agent: 'وكيل نيابة', manager: 'مدير النيابة', deputy: 'نائب مدير النيابة', admin: 'مدير النظام', forms: 'النماذج' };
  const ui = new URL('./', document.currentScript.src).href, root = new URL('../../', ui).href;
  const AUTH = {
    // اسم الوكيل عند الخادم هو رمزه، واسمه من هذا الجهاز وحده
    raw() { try { const m = JSON.parse(g('nnh-in')); if (m && m.role === 'agent') m.name = G.GUIDE ? GUIDE.name(m.code) : (G.SIGN && SIGN.name()) || m.code; return m; } catch (e) { return null; } },
    get() { const m = AUTH.raw(); return m && m.until > Date.now() ? m : null; },
    set(r) { const o = AUTH.raw(); if (!o || o.id !== r.user.id) s('nnh-home', null); if (!o || o.id !== r.user.id || o.role !== r.user.role || !!o.see !== !!r.user.see || !!o.fix !== !!r.user.fix || !!o.copy !== !!r.user.copy || !!o.move !== !!r.user.move || Math.abs(o.until - r.until) > 6e4) KEEP.clear(); s('nnh-in', JSON.stringify({ id: r.user.id, name: r.user.role === 'agent' ? r.user.code : r.user.name, role: r.user.role, code: r.user.code, see: !!r.user.see, fix: !!r.user.fix, copy: !!r.user.copy, move: !!r.user.move, until: r.until, chk: Date.now() })); s('nnh-out', null); s('nnh-gate', null); s('nnh-gate-at', null); if (r.fresh) KEEP.seen(); },
    clear() { s('nnh-in', null); s('nnh-home', null); KEEP.clear(); }
  };
  // آخر رد من الخادم، محفوظ على الجهاز لتُفتح الشاشة عليه فورًا ثم تُحدّث. لا أسماء أطراف فيه لأنها لا تصل إلى الخادم أصلًا.
  // للحساب الداخل وحده، وبشروط الخادم نفسها: 12 ساعة من الدخول، و3 ساعات من آخر اتصال. وبعدها، أو عند الخروج أو تغير الحساب أو الصلاحية، يُمسح
  const HR = 36e5, KP = 'nnh-k:', KEEP = {
    keys() { try { return Object.keys(localStorage).filter(k => k.startsWith(KP)); } catch (e) { return []; } },
    ok() { const m = AUTH.raw(), n = Date.now(), t = +g('nnh-seen') || 0; return !!(m && m.role && m.until - 7 * 24 * HR + 11.8 * HR > n && Math.abs(n - t) < 2.8 * HR); },
    seen() { if (AUTH.raw()) s('nnh-seen', Date.now()); },
    clear() { for (const k of KEEP.keys()) s(k, null); s('nnh-seen', null); },
    drop(p) { for (const k of KEEP.keys()) if (k.startsWith(KP + p)) s(k, null); },
    get(k) { if (!KEEP.ok()) return null; try { const m = AUTH.raw(), x = JSON.parse(g(KP + k)); return x && x.id === m.id && x.role === m.role && x.ui === ui ? x : null; } catch (e) { return null; } },
    put(k, r) { const m = AUTH.raw(); if (!m || !KEEP.ok()) return; const t = JSON.stringify({ at: Date.now(), id: m.id, role: m.role, ui, r }), L = KEEP.keys().filter(x => x !== KP + k).map(x => [+(g(x) || '').slice(6, 19) || 0, x]).sort((a, b) => a[0] - b[0]);
      while (L.length > 9) s(L.shift()[1], null);
      try { localStorage.setItem(KP + k, t); } catch (e) { KEEP.drop(''); try { localStorage.setItem(KP + k, t); } catch (x) { s(KP + k, null); } } }
  };
  if (!KEEP.ok()) KEEP.clear();
  const dark = () => D.dataset.look === 'dark', hour = () => new Date(Date.now() + 3 * 36e5).getUTCHours();
  // أيقونات النماذج: ورقة مستند واحدة للأربعة، وبداخلها رسمة من النموذج نفسه. الكبيرة للبطاقات، والصغيرة للقائمة الجانبية
  const FB = { sahl: '<path d="M25 39.5H13a2 2 0 01-2-2V23.5a2 2 0 012-2h16a2 2 0 012 2V29M11 26.5h20M16.5 19v4.5M25.5 19v4.5"/><circle cx="30" cy="38" r="6"/><path d="M30 34.8V38l2.3 1.5"/>', cert: '<path d="M12 20.5h20M12 26h20M12 31.5h12"/><path d="M19 41.5c2-4.5 4-5 4-1.8 0 1.8 1.7-2.2 3-2.2 1.2 0 .6 2.2 2 2.2 1 0 1.5-.6 2.5-1.2"/><path d="M18 44.3h14"/>', lbl: '<path d="M11.5 21.5h9.3a2 2 0 011.4.6l10 10a2 2 0 010 2.8l-7.3 7.3a2 2 0 01-2.8 0l-10-10a2 2 0 01-.6-1.4z"/><circle cx="16.7" cy="26.7" r="1.5"/>', att: '<circle cx="19.5" cy="24" r="4.5"/><path d="M23.5 42.5H11c0-6 3-9.5 8.5-9.5 2 0 3.6.5 4.900 1.3"/><path d="M25.5 39.5l3 3 5.5-6.5"/>' },
    FS = { sahl: '<path d="M8.5 12h7v6.5h-7zM8.5 14.5h7M10.3 10.8V12M13.7 10.8V12"/>', cert: '<path d="M8 11h8M8 13.7h8M8 16.4h4"/><path d="M12.5 19h3.7"/>', lbl: '<path d="M8.5 11.5h3.5l4 4-3.3 3.3-4.2-4.2z"/>', att: '<circle cx="11.3" cy="11.8" r="1.7"/><path d="M8.3 18.2c0-2.2 1.2-3.4 3-3.4M12.3 17.2l1.3 1.3 2.4-2.8"/>' };
  const fic = k => `<svg class="fi" viewBox="0 0 44 52" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="sh" d="M16 3h20a2.5 2.5 0 012.5 2.5v41A2.5 2.5 0 0136 49H8a2.5 2.5 0 01-2.5-2.5v-33z"/><path d="M16 3v8a2.5 2.5 0 01-2.5 2.5h-8M22.5 11.5H32"/>${FB[k]}</svg>`;
  for (const k in FS) P['f-' + k] = '<path d="M9 2.5h9.5a1 1 0 011 1v17a1 1 0 01-1 1h-13a1 1 0 01-1-1V7zM9 2.5V7H4.5"/>' + FS[k];
  // النماذج الأربعة
  const FORMS = [['sahl', 'نموذج سهل', 'f-sahl', 'طلب حضور لجلسة تحقيق'], ['cert', 'شهادة لمن يهمه الأمر', 'f-cert', 'الطلب والشهادة'], ['lbl', 'الليبل', 'f-lbl', 'بطاقة أو بطاقتان على ورقة'], ['att', 'شهادة حضور', 'f-att', 'بعد انتهاء التحقيق']];
  // شاشات الإحصائية لكل صلاحية: [المعرّف، الاسم، الأيقونة، اسمها في شريط الهاتف]
  const STATS = { agent: [['list', 'القضايا', 'list'], ['add', 'إدخال قضايا', 'plus'], ['names', 'الأسماء', 'name'], ['print', 'طباعة البيان', 'print'], ['guide', 'دليل الوكيل', 'doc']], manager: [['office', 'إحصائية النيابة', 'bars', 'الإحصائية'], ['state', 'المتابعة', 'check'], ['print', 'طباعة الكشوف', 'print', 'الطباعة']], forms: [] };
  STATS.admin = [...STATS.manager.slice(0, 2), ['users', 'الإدارة', 'gear'], STATS.manager[2], STATS.agent[4]];
  STATS.deputy = STATS.manager;
  const LOW = { deputy: ['office', 'state', 'print'], agent: ['list', 'add'], manager: ['office', 'state', 'print'], admin: ['office', 'users'] };
  // «قضايا الوكلاء» لمن شغّل له مدير النظام الاطلاع عليها، أيًّا كان دوره
  const SEE = ['cases', 'قضايا الوكلاء', 'folder', 'القضايا'], tabs = m => { const L = STATS[m.role] || []; return m.see && L.length ? m.role === 'agent' ? [...L.slice(0, 3), SEE, ...L.slice(3)] : [L[0], SEE, ...L.slice(1)] : L; }, low1 = m => m.see && ['manager', 'deputy'].includes(m.role) ? ['office', 'cases'] : LOW[m.role] || [];
  const KIT = G.KIT = {
    root, ui, ic, esc, ROLE, AUTH, KEEP, FORMS, STATS, tabs, dark, ls: { g, s },
    hs: h => { if (h === '') return 'بلا رقم'; const x = String(h).split('/'); return x.length === 2 && /^(19|20)\d\d$/.test(x[0]) ? x[1] + '/' + x[0] : String(h); },       // رقم الحصر كما يُكتب في النيابة: الرقم ثم السنة
    hello: () => hour() >= 4 && hour() < 12 ? 'صباح الخير' : 'مساء الخير',
    // انتهت كلمة مرور الموقع والصفحة من المحفوظ: تُفتح من الشبكة مرة لتظهر شاشة كلمة المرور
    shut(r) { if (r && r.status === 401 && !/json/.test(r.headers.get('content-type') || '') && !/[?&]net=/.test(location.search)) { const u = new URL(location.href); u.searchParams.set('net', '1'); location.replace(u.href); return true; } return false; },
    async api(body) { const r = await fetch(root + 'api/stats', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); KIT.last = r; let j = await r.json(); if (G.GUIDE) j = GUIDE.show(j); if (!r.ok) throw Object.assign(new Error(j.err), { code: j.err, say: j.msg }); if (body.action !== 'me' || j.fresh) KEEP.seen(); return j; },
    theme() { const t = dark() ? 'light' : 'dark'; D.dataset.theme = t; s('nnh-theme', t); },
    size() { const n = (+(D.dataset.size || 0) + 1) % 3; if (n) D.dataset.size = n; else delete D.dataset.size; s('nnh-size', n || null); dispatchEvent(new Event('resize')); },
    async logout() { AUTH.clear(); s('nnh-out', '1'); try { await KIT.api({ action: 'logout' }); s('nnh-out', null); } catch (e) { } location.replace(root + 'in/'); },
    formCards: () => FORMS.map(f => `<a class="k-c" data-f="${f[0]}" href="${root}forms/?f=${f[0]}">${fic(f[0])}<img src="${ui}img/p-${f[0]}.webp" alt="" width="72" height="96" loading="lazy"><span><b>${f[1]}</b><small>${f[3]}</small></span></a>`).join(''),
    // نافذة تصعد من الأسفل على الهاتف. rows: [أيقونة، نص، دالة أو رابط، قيمة، يغلق النافذة]
    sheet(title, sub, rows, html) {
      let d = document.getElementById('k-acc'); if (!d) { d = document.createElement('dialog'); d.id = 'k-acc'; d.className = 'k-m'; document.body.append(d); }
      const draw = () => { const L = rows(); d.innerHTML = `<h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}${html || ''}` + L.map((x, i) => (typeof x[2] === 'string' ? `<a class="k-r" href="${esc(x[2])}"${x[5] ? ` data-t="${x[5]}"` : ''}>` : `<button type="button" class="k-r" data-i="${i}">`) + ic(x[0]) + `<span>${esc(x[1])}</span>${x[3] ? `<i>${esc(x[3])}</i>` : ''}` + (typeof x[2] === 'string' ? '</a>' : '</button>')).join('') + '<button type="button" class="k-r x" data-x><span>إغلاق</span></button>';
        d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) return d.close(); const a = e.target.closest('a'); if (a && KIT.nav(a)) { e.preventDefault(); return d.close(); } const b = e.target.closest('[data-i]'); if (b) { const x = L[b.dataset.i]; if (x[4]) d.close(); x[2](); if (!x[4]) setTimeout(draw); } }; };
      draw(); if (!d.open) d.showModal();
    },
    look: () => [[dark() ? 'sun' : 'moon', dark() ? 'المظهر الفاتح' : 'المظهر الداكن', KIT.theme], ['aa', 'حجم الخط', KIT.size, ['عادي', 'كبير', 'أكبر'][+(D.dataset.size || 0)]]],
    self: () => AUTH.raw() ? [['key', 'تغيير الرقم السري', root + 'in/?do=secret'], ['out', 'خروج من هذا الجهاز', () => KIT.logout()]] : [],
    extra: () => [],
    sign: () => [...(G.SIGN ? SIGN.row() : []), ...(G.PUSH ? PUSH.row() : [])],       // «الاسم والتوقيع» لحساب الوكيل وحده
    account() { const m = AUTH.raw() || {}; KIT.sheet(m.name || 'الحساب', [m.name === ROLE[m.role] ? '' : ROLE[m.role], m.code].filter(Boolean).join('، '), () => { const [k, ...o] = KIT.self(); return [...KIT.sign(), ...KIT.look(), ...(k ? [k] : []), ...KIT.extra(), ...o]; }); },
    // الرقم السري مرة ثانية قبل الإجراءات الحساسة. ask تتحقق منه عند الخادم
    sure: ask => new Promise((ok, no) => {
      const d = document.createElement('dialog'); d.className = 'k-m k-l k-su'; d.setAttribute('aria-labelledby', 'su-h'); let done = false; document.body.append(d);
      d.innerHTML = '<form novalidate><h2 id="su-h">أكّد برقمك السري</h2><p>هذا إجراء حساس، ويُسجل باسمك. لا يُطلب منك مرة أخرى خلال 5 دقائق.</p><label><span class="vh">الرقم السري</span><input type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" placeholder="الرقم السري"></label><p class="su-m" role="alert"></p><button type="submit" class="k-b k-nb">تأكيد</button><button type="button" class="k-r x"><span>رجوع</span></button></form>';
      const i = d.querySelector('input'), m = d.querySelector('.su-m'), b = d.querySelector('[type=submit]');
      d.querySelector('.x').onclick = () => d.close(); d.onclose = () => { d.remove(); if (!done) no(Object.assign(new Error('sure'), { code: 'sure', say: 'لم يتغير شيء، لأن الرقم السري لم يُؤكد.' })); };
      d.querySelector('form').onsubmit = async e => { e.preventDefault(); if (b.disabled) return; const v = i.value.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)); if (!/^\d{6}$/.test(v)) { m.textContent = 'الرقم السري 6 أرقام.'; return; }
        b.disabled = true; m.textContent = ''; try { await ask(v); done = true; d.close(); ok(); } catch (x) { i.value = ''; m.textContent = x.say || 'تعذّر الاتصال. أعد المحاولة.'; i.focus(); } finally { b.disabled = false; } };
      d.showModal(); i.focus(); }),
    // علامة مائية خافتة برمز المستخدم والتاريخ، على شاشات الإحصائية وحدها. لا تمنع اللمس ولا تظهر في المطبوع ولا فوق معاينته
    mark(on) { let e = document.getElementById('k-wm'); s('nnh-wm', on ? null : '0'); const u = AUTH.raw(); if (!on || !u || !u.code) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'k-wm'; e.setAttribute('aria-hidden', 'true'); document.body.append(e); }
      const t = u.code + '  ' + new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10).replace(/-/g, '/'); if (e.dataset.t === t) return; e.dataset.t = t; const v = 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="250" height="150"><g font-family="sans-serif" font-size="14" font-weight="600"><text transform="translate(18 84) rotate(-22)">${esc(t)}</text></g></svg>`) + '")'; e.style.webkitMaskImage = v; e.style.maskImage = v; },
    nav: () => false,        // تغيرها الصفحة لتنتقل بين شاشاتها دون إعادة تحميل
    /* الهيكل: القائمة الجانبية والشريط العلوي على الكمبيوتر، والشريط السفلي على الهاتف.
       o: { on: الشاشة الحالية، title، sub، ptitle، psub: نص الهاتف إن اختلف، form: رأس النموذج الصغير، gear: دالة الإعدادات } */
    shell(o) {
      const m = AUTH.raw() || { role: 'forms', name: '' }, T = tabs(m), st = root + 'statistics/?t=', a = (id, h, i, t) => `<a href="${h}" data-t="${id}">${ic(i, 20)}<span>${t}</span></a>`;
      const sd = document.createElement('aside'), tp = document.createElement('header'), nv = document.createElement('nav');
      sd.className = 'k-sd k-l'; sd.innerHTML = `<img class="k-mk k-vt" src="${ui}img/mark-s.webp" alt="" width="84" height="63"><b>نماذج النيابة</b>${a('home', root, 'home', 'الرئيسية')}${T.length ? '<h4>إحصائية الوكلاء</h4>' + T.map(x => a(x[0], st + x[0], x[2], x[1])).join('') : ''}<h4>النماذج</h4>${FORMS.map(f => a(f[0], root + 'forms/?f=' + f[0], f[2], f[1])).join('')}<p>${esc(m.name)}<small>${esc(m.name === ROLE[m.role] ? '' : ROLE[m.role] || '')}</small></p>`;
      tp.className = 'k-tp k-l' + (o.form ? ' k-fm' : '');
      tp.innerHTML = `<a class="k-ib k-ph" id="k-back" href="${root}" aria-label="رجوع" hidden>${ic('back')}</a><img class="k-mk k-ph k-vt" id="k-mk" src="${ui}img/mark-s.webp" alt="" width="58" height="43"><div class="k-t"><small id="k-s"></small><h1 id="k-h"></h1></div><button type="button" class="k-ib k-pc" id="k-aa" aria-label="حجم الخط" title="حجم الخط">Aa</button><button type="button" class="k-ib k-pc" id="k-dk" aria-label="المظهر" title="المظهر"></button>${o.gear ? `<button type="button" class="k-ib" id="k-gr" aria-label="الإعدادات" title="الإعدادات">${ic('gear')}</button>` : ''}<button type="button" class="k-ib${o.gear ? ' k-pc' : ''}" id="k-me" aria-label="الحساب" title="الحساب">${ic('user')}</button>`;
      nv.className = 'k-nv k-l'; nv.setAttribute('aria-label', 'التنقل');
      const low = low1(m).map(i => T.find(x => x[0] === i)), rest = T.filter(x => !low.includes(x)), item = (id, h, i, t) => `<a href="${h}" data-t="${id}"${i === 'plus' ? ' class="c"' : ''}>${i === 'plus' ? `<i>${ic(i, 26)}</i>` : ic(i)}<span>${t}</span></a>`, btn = (id, i, t) => `<button type="button" data-k="${id}">${ic(i)}<span>${t}</span></button>`;
      nv.innerHTML = item('home', root, 'home', 'الرئيسية') + (T.length ? low.map(x => item(x[0], st + x[0], x[2], x[3] || x[1])).join('') + btn('forms', 'doc', 'النماذج') + (rest.length ? btn('more', 'more', 'المزيد') : '') : btn('set', 'gear', 'الإعدادات') + btn('me', 'user', 'حسابي'));
      document.body.classList.add('k-app'); document.body.prepend(sd, tp); if (!o.form) document.body.append(nv);
      const moon = () => { tp.querySelector('#k-dk').innerHTML = ic(dark() ? 'sun' : 'moon'); }; moon(); new MutationObserver(moon).observe(D, { attributes: true, attributeFilter: ['data-look'] });
      tp.querySelector('#k-aa').onclick = KIT.size; tp.querySelector('#k-dk').onclick = KIT.theme; tp.querySelector('#k-me').onclick = () => KIT.account(); if (o.gear) tp.querySelector('#k-gr').onclick = o.gear;
      const go = e => { const x = e.target.closest('a'); if (x && !e.ctrlKey && !e.metaKey && !e.shiftKey && KIT.nav(x)) e.preventDefault(); }; sd.onclick = go;
      nv.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return go(e); const k = b.dataset.k;
        if (k === 'forms') KIT.sheet('النماذج', 'اختر النموذج', () => [], `<div class="k-g">${KIT.formCards()}</div>`); else if (k === 'me') KIT.sheet(m.name, m.code, KIT.self); else if (k === 'set') KIT.sheet('الإعدادات', '', KIT.look);
        else KIT.sheet('المزيد', '', () => rest.map(x => [x[2], x[1], st + x[0], '', 1, x[0]])); };
      const set = KIT.head = n => { Object.assign(o, n); const wide = matchMedia('(min-width:980px)').matches; document.getElementById('k-h').textContent = (!wide && o.ptitle) || o.title || ''; document.getElementById('k-s').textContent = (!wide && o.psub != null ? o.psub : o.sub) || '';
        const b = document.getElementById('k-back'); b.hidden = !(o.form || o.back); b.onclick = o.back ? e => { e.preventDefault(); o.back(); } : null; document.getElementById('k-mk').style.display = o.form || o.back ? 'none' : '';
        const inLow = !T.length || o.on === 'home' || low.some(x => x[0] === o.on); for (const x of document.querySelectorAll('.k-sd a,.k-nv>*')) { const on = x.dataset.t ? x.dataset.t === o.on : x.dataset.k === 'more' && !inLow; x.classList.toggle('on', on); on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); } };
      set({}); matchMedia('(min-width:980px)').addEventListener('change', () => set({}));
    },
    // يعمل دون اتصال بعد أول فتح
    worker() { if ('serviceWorker' in navigator) navigator.serviceWorker.register(root + 'sw.js', { updateViaCache: 'none' }).catch(() => { }); }
  };
  // يتأكد من الخادم مرة كل 12 ساعة أن الحساب ما زال يعمل. وأي فشل في الاتصال يُبقي الحال كما هو
  let busy = false;
  KIT.still = async ended => { if (busy || !navigator.onLine) return; busy = true; try { const c = AUTH.raw(); if (c && c.until > Date.now() && Date.now() - c.chk > 12 * 36e5) { const r = await KIT.api({ action: 'me' }); if (r.user && !r.user.must) AUTH.set(r); else AUTH.clear(); } if (!AUTH.get()) ended(); } catch (e) { } busy = false; };
})(self);
