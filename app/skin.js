// شاشة النموذج: رأس صغير، والمعاينة في عمود بجانب الحقول، والطباعة أول زر على الكمبيوتر. لا يقرأ ما يُكتب في النموذج ولا يغير ورقته.
{
  const $ = id => document.getElementById(id), { AUTH, ic, FORMS, root } = KIT, X = window.__sahl, D = document.documentElement;
  const now = () => (FORMS.find(f => $('fm-' + f[0]).checked) || FORMS[0]), nyb = $('f-nyb');
  const head = () => { const f = now(); KIT.head({ on: f[0], title: f[1], sub: nyb.options[nyb.selectedIndex].textContent }); document.title = f[1]; };
  const pickForm = f => { const r = $('fm-' + f); if (r && !r.checked) { r.click(); scrollTo(0, 0); } head(); try { history.replaceState(null, '', location.pathname + '?f=' + now()[0]); } catch (e) { } };
  // النيابة والمظهر وحجم الخط في نافذة الإعدادات
  const set = document.createElement('dialog'); set.className = 'k-m'; set.id = 'k-set'; document.body.append(set);
  const gear = () => { const L = KIT.look(); set.innerHTML = '<h2>الإعدادات</h2>'; set.append(nyb.closest('label')); L.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.className = 'k-r'; b.innerHTML = ic(x[0]) + `<span>${x[1]}</span>` + (x[3] ? `<i>${x[3]}</i>` : ''); b.onclick = () => { x[2](); setTimeout(gear); }; set.append(b); }); const c = document.createElement('button'); c.type = 'button'; c.className = 'k-r x'; c.innerHTML = '<span>إغلاق</span>'; c.onclick = () => set.close(); set.append(c); if (!set.open) set.showModal(); };
  set.onclick = e => { if (e.target === set) set.close(); };
  KIT.shell({ form: 1, gear }); set.append(nyb.closest('label'));
  KIT.nav = a => { const f = new URL(a.href).searchParams.get('f'); if (!f || !a.href.startsWith(root + 'forms/')) return false; pickForm(f); return true; };
  nyb.addEventListener('change', head); document.querySelector('.hd .fm').addEventListener('change', head);

  // التعبئة والمعاينة زران فوق النموذج على الهاتف، والمعاينة وأزرارها عمود واحد على الكمبيوتر
  const wrap = document.querySelector('.wrap'), bar = document.querySelector('.bar'), side = document.createElement('div'); wrap.before(document.querySelector('.mtabs')); side.className = 'k-side'; side.append($('fmt-mob'), ...wrap.querySelectorAll(':scope>.pv'), bar); wrap.append(side);
  // ثلاثة أزرار: الطباعة، وملف PDF على الجهاز، والمشاركة أو واتساب
  const mk = (id, icon, t, f) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.innerHTML = ic(icon, 20) + `<span>${t}</span>`; b.onclick = f; return b; };
  if (X.share) D.classList.add('k-share');
  $('pdf').after(mk('k-pdf', 'down', 'PDF', () => X.guard(() => { X.logUse('PDF'); X.doPdf(true); })), mk('k-wa', 'share', 'واتساب', () => X.guard(async () => { X.logUse('PDF'); if (X.share) return X.doPdf(); const w = await X.doPdf(true); if (w) { window.open('https://web.whatsapp.com/', '_blank', 'noopener'); X.msg('نزل الملف. أرفقه في محادثة واتساب.'); } })));
  const q = new URLSearchParams(location.search).get('f'); pickForm(FORMS.some(f => f[0] === q) ? q : now()[0]);

  // الإشعار فوق النموذج ولا يغلقه: ما كُتب يبقى حتى يُطبع
  const ended = () => { if ($('k-end')) return; const n = document.createElement('div'); n.id = 'k-end'; n.className = 'k-note'; n.setAttribute('role', 'status'); n.innerHTML = `<span>انتهت مدة الدخول. أكمل نموذجك واطبعه، ثم ادخل من جديد.</span><a href="${root}in/?to=forms&why=ended">دخول</a>`; document.querySelector('.k-tp').after(n); };
  const look = () => KIT.still(ended); addEventListener('load', look); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
}
