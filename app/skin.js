// شاشة النموذج: رأس صغير، والمعاينة في عمود بجانب الحقول، والطباعة أول زر على الكمبيوتر. لا يقرأ ما يُكتب في النموذج ولا يغير ورقته.
{
  const $ = id => document.getElementById(id), { AUTH, ic, FORMS, root } = KIT, X = window.__sahl, D = document.documentElement;
  const now = () => (FORMS.find(f => $('fm-' + f[0]).checked) || FORMS[0]), nyb = $('f-nyb');
  const head = () => { const f = now(); KIT.head({ on: f[0], title: f[1], sub: nyb.options[nyb.selectedIndex].textContent }); document.title = f[1]; };
  const pickForm = f => { const r = $('fm-' + f); if (r && !r.checked) { r.click(); scrollTo(0, 0); } head(); try { history.replaceState(null, '', location.pathname + '?f=' + now()[0]); } catch (e) { } };
  // النيابة والمظهر وحجم الخط في نافذة الإعدادات
  const set = document.createElement('dialog'); set.className = 'k-m'; set.id = 'k-set'; document.body.append(set);
  const gear = () => { const L = [...KIT.sign(), ...KIT.look()]; set.innerHTML = '<h2>الإعدادات</h2>'; set.append(nyb.closest('label')); L.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.className = 'k-r'; b.innerHTML = ic(x[0]) + `<span>${x[1]}</span>` + (x[3] ? `<i>${x[3]}</i>` : ''); b.onclick = () => { if (x[4]) set.close(); x[2](); if (!x[4]) setTimeout(gear); }; set.append(b); }); const c = document.createElement('button'); c.type = 'button'; c.className = 'k-r x'; c.innerHTML = '<span>إغلاق</span>'; c.onclick = () => set.close(); set.append(c); if (!set.open) set.showModal(); };
  set.onclick = e => { if (e.target === set) set.close(); };
  KIT.shell({ form: 1, gear }); set.append(nyb.closest('label'));
  KIT.nav = a => { const f = new URL(a.href).searchParams.get('f'); if (!f || !a.href.startsWith(root + 'forms/')) return false; pickForm(f); return true; };
  // «حصر حولي» بعد الرقم والسنة في التعبئة، من إعداد النيابة نفسه الذي تكتب منه الورقة
  const hzs = ['f-cyear', 'f-lcy', 'f-lcy-b', 'f-acy', 'f-ccy'].map(id => { const l = $(id).closest('.l'), e = document.createElement('span'); e.className = 'k-hz'; l.parentNode.classList.add('k-own'); l.after(e); return e; }), hz = () => hzs.forEach(e => e.textContent = 'حصر ' + (nyb.value || 'حولي')); hz(); nyb.addEventListener('change', hz);
  nyb.addEventListener('change', head); document.querySelector('.hd .fm').addEventListener('change', head);

  // التعبئة والمعاينة زران فوق النموذج على الهاتف، والمعاينة وأزرارها عمود واحد على الكمبيوتر
  const wrap = document.querySelector('.wrap'), bar = document.querySelector('.bar'), side = document.createElement('div'); wrap.before(document.querySelector('.mtabs')); side.className = 'k-side'; side.append($('fmt-mob'), ...wrap.querySelectorAll(':scope>.pv'), bar); wrap.append(side);
  // ثلاثة أزرار: الطباعة، وملف PDF على الجهاز، والمشاركة أو واتساب
  const mk = (id, icon, t, f) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.innerHTML = ic(icon, 20) + `<span>${t}</span>`; b.onclick = f; return b; };
  if (X.share) D.classList.add('k-share');
  $('pdf').after(mk('k-pdf', 'down', 'PDF', () => X.guard(() => { X.logUse('PDF'); X.doPdf(true); })), mk('k-wa', 'share', 'واتساب', () => X.guard(async () => { X.logUse('PDF'); if (X.share) return X.doPdf(); const w = await X.doPdf(true); if (w) { window.open('https://web.whatsapp.com/', '_blank', 'noopener'); X.msg('نزل الملف. أرفقه في محادثة واتساب.'); } })));

  // اسم الوكيل وتوقيعه في مكانهما على الورقة. التوقيع لا يُطبع على ورقة فارغة، ولا مع اسم غير اسم صاحبه
  const WK = $('f-wk'), SPOT = [['#st-s .sig .ln', 52, 14, 6], ['#st-l .lbot .s .ln', 42, 10.5, 8.8], ['#st-a .sig .ln', 54, 9.8, 6], ['#st-r .row .lab', 50, 14, 0, 'توقيع وكيل النيابة/']].map(x => [x[4] ? [...document.querySelectorAll(x[0])].find(e => e.textContent === x[4]).nextElementSibling : document.querySelector(x[0]), ...x.slice(1)]);
  const box = document.createElement('div'); box.className = 'k-sg'; box.id = 'k-sg'; bar.prepend(box);
  const isOwn = () => SIGN.same(WK.value) === SIGN.same(SIGN.name()), blank = f => f === 'lbl' ? $('l-blank').checked || !X.any(f) : !X.any(f), place = f => f !== 'cert' || !$('pg-c').checked;
  const signed = f => SIGN.on() && place(f) && !blank(f) && (f === 'cert' || isOwn());
  // «توقيع وكيل النيابة» في طلب الشهادة ليس فيه اسم مكتوب، فيُطبع الاسم المحفوظ أولًا وبعده التوقيع
  const tag = (ln, n) => { let t = ln.querySelector('.k-nm'); if (!t) { t = document.createElement('span'); t.className = 'k-nm'; t.style.cssText = 'position:absolute;right:1.2mm;bottom:0;display:flex;align-items:flex-end;gap:4mm;height:0'; t.append(document.createElement('b')); t.firstChild.style.cssText = "font-family:'CA','CL';font-weight:700;font-size:11.6pt;line-height:1.55;color:#1a1a1a;white-space:nowrap"; ln.append(t); } if (t.firstChild.textContent !== n) t.firstChild.textContent = n; return t; };
  const sign = () => {
    const f = now()[0], go = signed(f), src = go ? SIGN.img($('v-bw').checked) : '';
    for (const [ln, W, H, top] of SPOT) { let i = ln.querySelector('img'); if (!src) { if (i) i.remove(); const t = ln.querySelector('.k-nm'); if (t) t.remove(); continue; } if (!i) { i = new Image(); i.alt = ''; (top ? ln : tag(ln, SIGN.name())).append(i); } if (!top) tag(ln, SIGN.name()); if (i.getAttribute('src') !== src) i.src = src; const [w, h] = SIGN.fit(...SIGN.size(), W, H); i.style.cssText = `${top ? 'position:absolute;' : ''}flex:none;display:block;max-width:none;width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm;` + (top ? `left:50%;margin-left:${(-w / 2).toFixed(2)}mm;top:${(top + (H - h) / 2).toFixed(2)}mm` : `margin-bottom:${(-2 - Math.max(0, h - 11) / 2).toFixed(2)}mm`); }
    const show = !!SIGN.agent() && place(f), why = !SIGN.has() || !SIGN.on() ? '' : f !== 'cert' && !isOwn() ? 'الاسم المكتوب غير اسم صاحب التوقيع، فلن يُطبع التوقيع.' : blank(f) ? 'يظهر التوقيع بعد تعبئة بيانات الورقة.' : ''; box.hidden = !show;
    const k = [show, SIGN.has(), SIGN.on(), why].join(); if (box.dataset.k === k) return; box.dataset.k = k; if (!show) { box.innerHTML = ''; return; }
    box.innerHTML = SIGN.has() ? `<label class="k-sw"><input type="checkbox" id="k-sn"${SIGN.on() ? ' checked' : ''}><span>طباعة التوقيع</span></label>${why ? `<p>${why}</p>` : ''}` : '<button type="button" id="k-sa">إضافة توقيعك إلى المطبوع</button>';
    if ($('k-sn')) $('k-sn').onchange = e => { SIGN.set({ on: e.target.checked }); again(); }; else $('k-sa').onclick = () => SIGN.open();
  };
  const again = () => { sign(); X.render(); };
  // الرسم الأصلي ينسخ البطاقتين من الأولى، فيوضع التوقيع قبله. والتحقق من الحساب يعاد قبل كل طباعة
  for (const t of ['input', 'change']) document.addEventListener(t, e => { if (e.target.id !== 'k-sn') sign(); }, true); for (const t of ['input', 'change']) $('frm').addEventListener(t, () => { const b = box.dataset.k, n = SPOT.some(x => x[0].querySelector('img')); sign(); if (b !== box.dataset.k || n !== SPOT.some(x => x[0].querySelector('img'))) X.render(); });
  document.querySelector('.hd .fm').addEventListener('change', again); $('clr').addEventListener('click', again);
  const bring = () => { if (SIGN.name()) WK.value = SIGN.name(); again(); }; addEventListener('k-sign', () => { if (SIGN.agent() && !SIGN.name()) { const v = KIT.ls.g('nnh-wakeel'); if (!v) WK.value = ''; } bring(); }); addEventListener('beforeprint', again); document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); }); addEventListener('pageshow', e => { if (e.persisted) again(); });
  // «مسح البيانات المحفوظة» يشمل الاسم والتوقيع، فيُطلب تأكيده إن كانا محفوظين
  const wc = $('wk-clr'), wt = wc.textContent; let sure = 0; wc.addEventListener('click', e => { if (!SIGN.name() && !SIGN.has()) return; if (Date.now() - sure > 6000) { e.stopImmediatePropagation(); sure = Date.now(); wc.textContent = 'اضغط مرة أخرى لمسحها مع الاسم والتوقيع'; setTimeout(() => wc.textContent = wt, 6000); return; } sure = 0; wc.textContent = wt; SIGN.wipe(); setTimeout(again); }, true);
  if (SIGN.agent()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'clr'; b.textContent = 'الاسم والتوقيع'; b.onclick = () => SIGN.open(); $('h-wk').after(b); $('h-cfg').textContent += ' ولا يدخل التوقيع في الاختصار.'; }
  bring();
  const q = new URLSearchParams(location.search).get('f'); pickForm(FORMS.some(f => f[0] === q) ? q : now()[0]);

  // الإشعار فوق النموذج ولا يغلقه: ما كُتب يبقى حتى يُطبع
  const ended = () => { if ($('k-end')) return; const n = document.createElement('div'); n.id = 'k-end'; n.className = 'k-note'; n.setAttribute('role', 'status'); n.innerHTML = `<span>انتهت مدة الدخول. أكمل نموذجك واطبعه، ثم ادخل من جديد.</span><a href="${root}in/?to=forms&why=ended">دخول</a>`; document.querySelector('.k-tp').after(n); };
  const look = () => KIT.still(ended); addEventListener('load', look); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
}
