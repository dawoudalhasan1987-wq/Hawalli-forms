// تكبير صفحات المعاينة باللمس: الصفحة بملء الشاشة، وإصبعان أو لمستان للتكبير، والسحب للتنقل.
// الصفحة التالية على اليسار كالكتاب العربي، فتأتي بسحب الإصبع إلى اليمين.
(function (G) {
  const MAX = 5, TAP2 = 2.6; let d = null, swallow = 0;
  const svg = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
  // src.urls: صور المعاينة الحالية، وsrc.sharp: الصفحة نفسها مرسومة بدقة أعلى
  function open(i, src) {
    if (d) return; d = document.createElement('dialog'); d.id = 'vw'; d.setAttribute('aria-label', 'الصفحة بملء الشاشة');
    d.innerHTML = `<div class="vw-s"><img alt="" draggable="false"></div><div class="vw-b"><button type="button" data-v="p" aria-label="الصفحة السابقة">${svg('M9 5l7 7-7 7')}</button><span role="status"></span><button type="button" data-v="n" aria-label="الصفحة التالية">${svg('M15 5l-7 7 7 7')}</button><button type="button" data-v="x">إغلاق ${svg('M6 6l12 12M18 6L6 18')}</button></div>`;
    document.body.append(d); const st = d.querySelector('.vw-s'), im = d.querySelector('img'), lab = d.querySelector('[role=status]'), [bp, bn] = d.querySelectorAll('.vw-b button'), T = new Map();
    let W = 1, H = 1, w = 1, h = 1, s = 1, x = 0, y = 0, run = 0, hi = '', g = null, last = null, tm = 0;
    const n = () => src.urls().length, lim = (v, m) => Math.max(-m, Math.min(m, v)), mx = () => Math.max(0, (w * s - W) / 2), my = () => Math.max(0, (h * s - H) / 2);
    const paint = (a, dx = 0) => { im.style.transition = a ? 'transform .2s ease-out' : 'none'; im.style.transform = `translate(${x + dx}px,${y}px) scale(${s})`; };
    const fit = () => { W = st.clientWidth; H = st.clientHeight; const k = Math.min(W / 1123, H / 794); w = 1123 * k; h = 794 * k; im.style.width = w + 'px'; im.style.height = h + 'px'; x = lim(x, mx()); y = lim(y, my()); paint(); };
    const rest = () => { s = 1; x = y = 0; };
    async function page(k) { const r = ++run, U = src.urls(); i = Math.max(0, Math.min(U.length - 1, k)); im.src = U[i]; lab.textContent = src.text(i + 1, U.length); im.alt = lab.textContent; bp.disabled = i === 0; bn.disabled = i >= U.length - 1;
      await new Promise(ok => setTimeout(ok, 180)); if (r !== run || !d) return; try { const b = await src.sharp(i); if (r !== run || !d) return; const u = URL.createObjectURL(b), t = new Image(); t.src = u; await t.decode(); if (r !== run || !d) return URL.revokeObjectURL(u); im.src = u; if (hi) URL.revokeObjectURL(hi); hi = u; d.dataset.sharp = i; } catch (e) { } }
    const turn = k => { if (i + k < 0 || i + k >= n()) { paint(1); return; } rest(); paint(); im.style.opacity = '0'; page(i + k); im.decode().catch(() => { }).then(() => { im.style.opacity = '1'; }); };
    const at = e => { const r = st.getBoundingClientRect(), z = r.width / W || 1; return { x: (e.clientX - r.left) / z - W / 2, y: (e.clientY - r.top) / z - H / 2 }; };
    // التكبير حول نقطة تبقى تحت الإصبع
    const zoom = (k, p, q = p) => { const o = s; s = Math.max(1, Math.min(MAX, k)); x = q.x - (p.x - x) * s / o; y = q.y - (p.y - y) * s / o; };
    const two = () => { const [a, b] = [...T.values()]; return { c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, r: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
    st.onpointerdown = e => { if (e.button) return; try { st.setPointerCapture(e.pointerId); } catch (x) { } T.set(e.pointerId, at(e)); const p = at(e); if (T.size === 1) g = { p, x, y, dx: 0, moved: 0, t: Date.now() }; else if (T.size === 2) { g = { two: two(), moved: 1 }; last = null; } };
    st.onpointermove = e => { if (!T.has(e.pointerId) || !g) return; const p = at(e); T.set(e.pointerId, p);
      if (T.size === 2 && g.two) { const q = two(); zoom(s * q.r / g.two.r, g.two.c, q.c); g.two = q; x = lim(x, mx()); y = lim(y, my()); paint(); return; } if (!g.p) return;
      const a = p.x - g.p.x, b = p.y - g.p.y; if (!g.moved && Math.hypot(a, b) < 8) return; g.moved = 1; if (s > 1.02) { x = lim(g.x + a, mx()); y = lim(g.y + b, my()); paint(); } else { g.dx = a; g.dy = b; paint(0, a); } };
    const up = e => { if (!T.delete(e.pointerId) || !g) return; if (T.size) { const [p] = T.values(); g = { p, x, y, dx: 0, moved: 1, t: 0 }; if (s < 1.02) { rest(); paint(1); } return; }
      const q = g; g = null; if (e.type === 'pointercancel') { paint(1); return; } if (s < 1.02 && q.p) { if (q.moved) { const far = Math.abs(q.dx) > W * .18 || (Math.abs(q.dx) > 36 && Date.now() - q.t < 300); if (far && Math.abs(q.dx) > Math.abs(q.dy || 0)) turn(q.dx > 0 ? 1 : -1); else paint(1); last = null; return; } }
      if (q.moved || !q.p) { last = null; return; } const now = Date.now(); if (last && now - last.t < 320 && Math.hypot(last.p.x - q.p.x, last.p.y - q.p.y) < 40) { last = null; if (s > 1.02) rest(); else { zoom(TAP2, q.p); x = lim(x, mx()); y = lim(y, my()); } paint(1); } else last = { t: now, p: q.p }; };
    st.onpointerup = st.onpointercancel = up; st.addEventListener('gesturestart', e => e.preventDefault());
    st.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || s === 1) zoom(s * Math.exp(-e.deltaY / 300), at(e)); else { x -= e.deltaX; y -= e.deltaY; } x = lim(x, mx()); y = lim(y, my()); paint(); }, { passive: false });
    d.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === 'x') shut(); else turn(b.dataset.v === 'n' ? 1 : -1); };
    d.onkeydown = e => { const k = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); turn(k); } };
    d.addEventListener('cancel', e => { e.preventDefault(); shut(); }); d.addEventListener('close', () => done());
    const sized = new ResizeObserver(fit); d.end = () => { run++; sized.disconnect(); if (hi) URL.revokeObjectURL(hi); }; d.fresh = () => { if (n()) page(i); else shut(); };
    d.showModal(); d.querySelector('[data-v=x]').focus({ preventScroll: true }); fit(); sized.observe(st); try { history.pushState({ ...history.state, vw: 1 }, ''); } catch (e) { } page(i);
  }
  const done = () => { if (!d) return; const o = d; d = null; o.end(); if (o.open) o.close(); o.remove(); };
  const shut = () => { if (history.state && history.state.vw) history.back(); else done(); };
  // زر الرجوع في الهاتف يغلق الصفحة المكبّرة وحدها ويبقى المستخدم في مكانه. يُسجَّل قبل مستمع الشاشات
  addEventListener('popstate', e => { if (swallow) { swallow = 0; e.stopImmediatePropagation(); } else if (d) { e.stopImmediatePropagation(); done(); } else if (e.state && e.state.vw) { e.stopImmediatePropagation(); swallow = 1; history.back(); } });
  G.VIEW = { open, fresh: () => { if (d) d.fresh(); }, close: () => { if (d) shut(); } };
})(self);
