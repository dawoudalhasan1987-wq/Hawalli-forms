// ما يشترك فيه التطبيق كله: علامة الدخول على الجهاز، والمظهر، وحجم الخط، ونافذة الحساب
(function (G) {
  const g = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, s = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } };
  const P = { home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>', plus: '<path d="M12 5v14M5 12h14"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>', bars: '<path d="M5 20v-7M12 20V5M19 20v-10M3 20h18"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>', name: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', check: '<path d="M4 12l5 5L20 6"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c1-4 3-5 6-5s5 1 6 5M16 5a3.5 3.5 0 010 6.5M18 15c2 .6 3 2 3.5 5"/>', back: '<path d="M9 5l7 7-7 7"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>', moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', sync: '<path d="M20 11a8 8 0 00-14-4L4 9M4 4v5h5M4 13a8 8 0 0014 4l2-2M20 20v-5h-5"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>', out: '<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>' };
  const ic = (n, z) => `<svg width="${z || 24}" height="${z || 24}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const D = document.documentElement, esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ROLE = { agent: 'وكيل النيابة', manager: 'مدير النيابة', admin: 'مدير النظام', forms: 'النماذج' };
  const AUTH = {
    get() { try { const m = JSON.parse(g('nnh-in')); return m && m.until > Date.now() ? m : null; } catch (e) { return null; } },
    raw() { try { return JSON.parse(g('nnh-in')); } catch (e) { return null; } },
    set(r) { s('nnh-in', JSON.stringify({ id: r.user.id, name: r.user.name, role: r.user.role, code: r.user.code, until: r.until, chk: Date.now() })); s('nnh-out', null); },
    clear() { s('nnh-in', null); }
  };
  const dark = () => D.dataset.look === 'dark';
  const KIT = G.KIT = {
    root: new URL('../', document.currentScript.src).href, ic, esc, ROLE, AUTH, dark, gated: () => g('nnh-gate') === '1', setGate(on) { s('nnh-gate', on ? '1' : null); s('nnh-gate-at', String(Date.now())); }, gateAt: () => +g('nnh-gate-at') || 0,
    async api(body) { const r = await fetch(KIT.root + 'api/stats', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.err), { code: j.err, say: j.msg }); return j; },
    theme() { const t = dark() ? 'light' : 'dark'; D.dataset.theme = t; s('nnh-theme', t); },
    size() { const n = (+(D.dataset.size || 0) + 1) % 3; if (n) D.dataset.size = n; else delete D.dataset.size; s('nnh-size', n || null); dispatchEvent(new Event('resize')); },
    async logout() { AUTH.clear(); s('nnh-out', '1'); try { await KIT.api({ action: 'logout' }); s('nnh-out', null); } catch (e) { } location.replace(KIT.root + (KIT.gated() ? 'in/?to=forms' : '')); },
    // الحساب: المظهر والخط وتغيير الرقم السري والخروج. extra: أسطر تضيفها الصفحة [أيقونة، نص، دالة أو رابط، قيمة]
    account(extra) {
      const m = AUTH.get(); let d = document.getElementById('k-acc'); if (!d) { d = document.createElement('dialog'); d.id = 'k-acc'; d.className = 'k-m'; document.body.append(d); }
      const draw = () => { const L = [...(extra ? extra() : []), [dark() ? 'sun' : 'moon', dark() ? 'المظهر الفاتح' : 'المظهر الداكن', () => { KIT.theme(); setTimeout(draw); }], ['name', 'حجم الخط', () => { KIT.size(); draw(); }, ['عادي', 'كبير', 'أكبر'][+(D.dataset.size || 0)]], ...(m ? [['key', 'تغيير الرقم السري', KIT.root + 'in/?do=secret'], ['out', 'خروج من هذا الجهاز', () => KIT.logout()]] : [])];
        d.innerHTML = `<h2>${esc(m ? m.name : 'الإعدادات')}</h2><p>${esc(m ? [m.name === ROLE[m.role] ? '' : ROLE[m.role], m.code].filter(Boolean).join('، ') : '')}</p>` + L.map((x, i) => (typeof x[2] === 'string' ? `<a class="k-r" href="${esc(x[2])}">` : `<button type="button" class="k-r" data-i="${i}">`) + ic(x[0]) + `<span>${esc(x[1])}</span>${x[3] ? `<i>${esc(x[3])}</i>` : ''}` + (typeof x[2] === 'string' ? '</a>' : '</button>')).join('') + '<button type="button" class="k-r" data-x><span>إغلاق</span></button>';
        d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) return d.close(); const b = e.target.closest('[data-i]'); if (b) { const x = L[b.dataset.i]; if (x[4]) d.close(); x[2](); } }; };
      draw(); d.showModal();
    }
  };
})(self);
