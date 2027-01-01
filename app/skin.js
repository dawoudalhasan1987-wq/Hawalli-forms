// يضيف إلى رأس النماذج: إحصائية الوكلاء، والحساب (المظهر وحجم الخط والدخول). ولا يقرأ ما يُكتب في النموذج.
{
  const { AUTH, ic, esc } = KIT, m = AUTH.get(), bar = document.querySelector('.hd .bar0'), end = bar && bar.querySelector('.thm');
  if (bar) {
    const h = bar.querySelector('h1'), s = document.createElement('small'); s.textContent = m ? m.name : 'نيابة حولي'; if (m) h.prepend(s);
    const mk = (tag, icon, label, f) => { const b = document.createElement(tag); b.className = 'k-ib'; b.innerHTML = icon; b.title = label; b.setAttribute('aria-label', label); if (tag === 'a') b.href = f; else { b.type = 'button'; b.onclick = f; } bar.insertBefore(b, end); return b; };
    const st = m ? './statistics/' : './in/?to=statistics', off = e => { if (!navigator.onLine) { e.preventDefault(); note('إحصائية الوكلاء تحتاج إلى الشبكة، والنماذج تعمل دونها.'); } };
    if (!m || m.role !== 'forms') mk('a', ic('bars'), 'إحصائية الوكلاء', st).onclick = off;
    mk('button', ic('user'), 'الحساب والمظهر', () => KIT.account(() => m && m.role === 'forms' ? [] : [['bars', m ? 'إحصائية الوكلاء' : 'الدخول إلى إحصائية الوكلاء', st]]));
  }
  // الإشعار فوق النموذج ولا يغلقه: ما كُتب يبقى حتى يُطبع
  function note(t, link) { let n = document.getElementById('k-end'); if (!n) { n = document.createElement('div'); n.id = 'k-end'; n.className = 'k-end'; n.setAttribute('role', 'status'); document.querySelector('.hd').after(n); } n.innerHTML = `<span>${esc(t)}</span>` + (link ? `<a href="./in/?to=forms&why=ended">دخول</a>` : ''); if (!link) setTimeout(() => n.remove(), 6000); }
  let busy = false; const H = 36e5;
  // مفتاح «الدخول بالرمز للنماذج» يُقرأ في الخلفية مرة كل 3 ساعات. وأي فشل يُبقي الحال كما هو
  async function look() {
    if (busy || !navigator.onLine) return; busy = true;
    try {
      if (Date.now() - KIT.gateAt() > 3 * H) { const r = await fetch('./api/gate', { credentials: 'same-origin' }), j = r.ok ? await r.json() : {}; if (typeof j.on === 'boolean') KIT.setGate(j.on); }
      const c = AUTH.raw(); if (c && c.until > Date.now() && Date.now() - c.chk > 12 * H) { const r = await KIT.api({ action: 'me' }); if (r.user && !r.user.must) AUTH.set(r); else AUTH.clear(); }
      if (KIT.gated() && !AUTH.get()) note(c ? 'انتهت مدة الدخول. أكمل نموذجك واطبعه، ثم ادخل من جديد.' : 'صار فتح النماذج برمز المستخدم. أكمل نموذجك واطبعه، ثم ادخل.', 1);
    } catch (e) { } busy = false;
  }
  addEventListener('load', look); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
}
