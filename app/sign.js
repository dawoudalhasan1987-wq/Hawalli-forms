// اسم الوكيل وتوقيعه للطباعة. يُحفظان في هذا المتصفح وحده تحت معرّف الحساب، ولا يُرسلان إلى الخادم ولا يُكتبان في رابط أو اختصار.
// التوقيع يرسمه صاحبه أو يأخذه من صورته، ولا ينشئ التطبيق توقيعًا. لا يحفظه ولا يطبعه إلا حساب وكيل النيابة.
(function (G) {
  const g = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, s = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const J = t => { try { return JSON.parse(t); } catch (e) { return null; } }, me = () => J(g('nnh-in')), key = id => 'nnh-sign:' + id;
  const agent = () => { const m = me(); return m && m.role === 'agent' && m.id != null ? m : null; };
  const rec = () => { const m = agent(), r = m && J(g(key(m.id))); return r && typeof r === 'object' ? r : null; };
  const same = t => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim();
  const PNG = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
  const SIGN = G.SIGN = {
    agent, same,
    name: () => (rec() || {}).name || '', sec: () => (rec() || {}).sec || '',
    has: () => PNG.test((rec() || {}).img || ''),
    on: () => SIGN.has() && rec().on !== false,
    img: bw => { const r = rec() || {}, x = bw && r.bw || r.img; return PNG.test(x || '') ? x : ''; },
    size: () => { const r = rec() || {}; return [+r.w || 1, +r.h || 1]; },
    set(o) { const m = agent(); return !!m && s(key(m.id), JSON.stringify({ ...rec(), ...o })); },
    wipe() { const m = agent(); if (m) s(key(m.id), null); },
    // الاسم المكتوب في النماذج كان واحدًا للجهاز كله. صار لكل حساب اسمه، والاسم المحفوظ من قبل يبقى لأول حساب يفتح النماذج
    wakeel() {
      const m = me(); if (!m || m.id == null) return; const by = g('nnh-wakeel-by'), id = String(m.id);
      if (by && by !== id) { s('nnh-wk:' + by, g('nnh-wakeel')); s('nnh-wakeel', g('nnh-wk:' + id)); }
      s('nnh-wk:' + id, null); s('nnh-wakeel-by', id); if (SIGN.name()) s('nnh-wakeel', SIGN.name());
    },
    fit(w, h, W, H) { const k = Math.min(W / w, H / h); return [w * k, h * k]; },
    row: after => agent() ? [['pen', 'الاسم والتوقيع', () => SIGN.open(after), SIGN.has() ? 'محفوظان' : SIGN.name() ? 'الاسم فقط' : '', 1]] : [],
    open
  };

  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const INK = { blue: '#1a2f7a', black: '#111111' };
  const tint = (cv, col) => { const o = mk(cv.width, cv.height), c = o.getContext('2d'); c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, o.width, o.height); return o; };
  // يقص الفراغ حول الحبر ويصغّره إلى مقاس الطباعة
  function trim(cv) {
    const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = -1, t = h, e = -1, n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { n++; if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; if (y > e) e = y; }
    if (n < 60 || Math.max(b - a, e - t) < 24) return null;
    a = Math.max(0, a - 3); t = Math.max(0, t - 3); const W = Math.min(w, b + 4) - a, H = Math.min(h, e + 4) - t, k = Math.min(1, 900 / W, 420 / H), o = mk(W * k, H * k), c = o.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(cv, a, t, W, H, 0, 0, o.width, o.height); return o;
  }
  // صورة التوقيع: تُقاس كل نقطة بإضاءة الورق حولها، فيبقى الحبر وحده ولو كان في الصورة ظل
  function paper(im) {
    const iw = im.naturalWidth, ih = im.naturalHeight, k = Math.min(1, 1100 / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k)), cv = mk(w, h), c = cv.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, w, h);
    const d = c.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = Math.min(d[i * 4] * .5 + d[i * 4 + 1] * .5, 255);
    const B = Math.max(16, Math.round(Math.max(w, h) / 28)), bw = Math.ceil(w / B), bh = Math.ceil(h / B), P = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const v = []; for (let j = y * B; j < Math.min(h, y * B + B); j += 2) for (let i = x * B; i < Math.min(w, x * B + B); i += 2) v.push(L[j * w + i]); v.sort((p, q) => p - q); P[y * bw + x] = v[Math.floor(v.length * .85)]; }
    const Q = P.map((_, i) => { const x = i % bw, y = i / bw | 0; let m = 0; for (let j = -1; j < 2; j++) for (let q = -1; q < 2; q++) if (x + q >= 0 && x + q < bw && y + j >= 0 && y + j < bh) m = Math.max(m, P[(y + j) * bw + x + q]); return m; });
    const R = new Float32Array(w * h), at = (x, y) => Q[Math.max(0, Math.min(bh - 1, y)) * bw + Math.max(0, Math.min(bw - 1, x))];
    for (let y = 0; y < h; y++) { const fy = (y + .5) / B - .5, y0 = Math.floor(fy), v = fy - y0; for (let x = 0; x < w; x++) { const fx = (x + .5) / B - .5, x0 = Math.floor(fx), u = fx - x0, q = (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - v) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * v; R[y * w + x] = L[y * w + x] / Math.max(q, 20); } }
    return { w, h, R };
  }
  function ink(p, lv) {
    const { w, h, R } = p, hi = .6 + lv * .0032, lo = hi - .22, A = new Float32Array(w * h); let n = 0; for (let i = 0; i < A.length; i++) { const a = A[i] = Math.max(0, Math.min(1, (hi - R[i]) / (hi - lo))); if (a > .3) n++; }
    // تُحذف النقاط الصغيرة، وما يلامس حافة الصورة كطرف الورقة أو الطاولة
    const lab = new Int32Array(w * h), C = [null], st = []; for (let i = 0; i < A.length; i++) { if (lab[i] || A[i] <= .3) continue; const id = C.length, o = { n: 0, edge: false }; C.push(o); lab[i] = id; st.push(i); while (st.length) { const q = st.pop(), x = q % w, y = q / w | 0; o.n++; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) o.edge = true; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const z = Y * w + X; if (!lab[z] && A[z] > .3) { lab[z] = id; st.push(z); } } } }
    const big = Math.max(0, ...C.slice(1).filter(o => !o.edge).map(o => o.n)), min = Math.max(14, big * .004), keep = C.map(o => !!o && !o.edge && o.n >= min); if (!big || n > w * h * .4) return null;
    const near = i => { if (lab[i]) return keep[lab[i]]; const x = i % w, y = i / w | 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const X = x + k, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h && keep[lab[Y * w + X]]) return true; } return false; };
    const cv = mk(w, h), c = cv.getContext('2d'), im = c.createImageData(w, h); for (let i = 0; i < A.length; i++) if (A[i] > 0 && near(i)) im.data[i * 4 + 3] = Math.round(A[i] * 255); c.putImageData(im, 0, 0); return cv;
  }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('img')); i.src = src; });
  const read = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });

  // نافذة «الاسم والتوقيع»
  function open(after) {
    const m = agent(); if (!m) return; const r0 = rec() || {}, esc = KIT.esc;
    let d = document.getElementById('k-sig'); if (d) d.remove(); d = document.createElement('dialog'); d.id = 'k-sig'; d.className = 'k-m'; d.setAttribute('aria-labelledby', 'sg-h'); document.body.append(d);
    d.innerHTML = `<h2 id="sg-h">الاسم والتوقيع</h2><p>يُحفظان على هذا الجهاز وحده لحسابك، ولا يُرسلان إلى الخادم.</p>
<label class="sg-l">الاسم كما يُطبع<input type="text" id="sg-n" maxlength="60" autocomplete="off"></label>
<label class="sg-l">أمين سر التحقيق (اختياري)<input type="text" id="sg-sc" maxlength="60" autocomplete="off"></label>
<div class="sg-l" id="sg-t">التوقيع</div>
<div class="sg-p"><canvas id="sg-c" width="1200" height="480" role="img" aria-label="مساحة رسم التوقيع"></canvas><span id="sg-e">ارسم توقيعك هنا بإصبعك أو بالفأرة</span></div>
<label class="sg-l" id="sg-vl" hidden>وضوح الخط<input type="range" id="sg-v" min="0" max="100" value="60"></label>
<div class="sg-b"><button type="button" id="sg-x">مسح الرسم</button><button type="button" id="sg-f">من صورة</button><input type="file" id="sg-i" accept="image/*" hidden></div>
<div class="sg-k" role="radiogroup" aria-label="لون الحبر"><span>لون الحبر</span><label><input type="radio" name="sg-k" value="blue">أزرق</label><label><input type="radio" name="sg-k" value="black">أسود</label></div>
<p id="sg-h2">للصورة: وقّع بقلم داكن على ورقة بيضاء دون سطور، وصوّرها من قرب. تُزال خلفية الورقة ويبقى الحبر.</p>
<p class="sg-m" id="sg-m" role="status"></p>
<button type="button" class="k-b k-nb" id="sg-s">حفظ</button>
<p>مسح بيانات المتصفح يحذف الاسم والتوقيع، فتحفظهما من جديد. ولا يدخل التوقيع في «حفظ الإعدادات في اختصار».</p>
<button type="button" class="k-r" id="sg-d" ${r0.name || r0.img ? '' : 'hidden'}><span>حذف الاسم والتوقيع من الجهاز</span></button><button type="button" class="k-r x" id="sg-q"><span>إغلاق</span></button>`;
    const $ = i => d.querySelector('#' + i), cv = $('sg-c'), c = cv.getContext('2d', { willReadFrequently: true }), W = cv.width, H = cv.height, say = (t, b) => { $('sg-m').textContent = t || ''; $('sg-m').classList.toggle('bad', !!b); };
    let col = r0.ink === 'black' ? 'black' : 'blue', pic = null, dirty = false, had = false, last = null, lw = 7, sure = false;
    $('sg-n').value = r0.name || g('nnh-wakeel') || ''; $('sg-n').placeholder = 'مثال: الاسم الثلاثي'; $('sg-sc').value = r0.sec || ''; d.querySelector(`[value=${col}]`).checked = true;
    const empty = e => { had = !e; $('sg-e').hidden = !e; }, wipe = () => { c.clearRect(0, 0, W, H); empty(true); };
    const put = x => { wipe(); const [w, h] = SIGN.fit(x.naturalWidth || x.width, x.naturalHeight || x.height, W * .84, H * .8); c.imageSmoothingQuality = 'high'; c.drawImage(x, (W - w) / 2, (H - h) / 2, w, h); empty(false); };
    if (SIGN.has()) load(SIGN.img()).then(i => { if (!dirty && !had) put(i); }, () => { });
    // الرسم: خط ناعم يرق مع السرعة
    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height, e.timeStamp]; };
    cv.onpointerdown = e => { if (e.button) return; e.preventDefault(); if (pic || (had && !dirty)) { wipe(); pic = null; $('sg-vl').hidden = true; } try { cv.setPointerCapture(e.pointerId); } catch (x) { } dirty = true; last = [pt(e)]; lw = 7; empty(false); say(''); c.fillStyle = INK[col]; c.beginPath(); c.arc(last[0][0], last[0][1], 3.4, 0, 7); c.fill(); };
    cv.onpointermove = e => { if (!last) return; e.preventDefault(); for (const v of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const p = pt(v), a = last[last.length - 1], z = Math.hypot(p[0] - a[0], p[1] - a[1]); if (z < 2) continue; const w = Math.max(4.2, Math.min(8.4, 9 - z / Math.max(1, p[2] - a[2]) * .9)); lw += (w - lw) * .3; const b = last.length > 1 ? last[last.length - 2] : a, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m2 = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2]; c.strokeStyle = INK[col]; c.lineCap = c.lineJoin = 'round'; c.lineWidth = lw; c.beginPath(); c.moveTo(...m1); c.quadraticCurveTo(a[0], a[1], ...m2); c.stroke(); last.push(p); } };
    cv.onpointerup = cv.onpointercancel = () => { last = null; };
    $('sg-x').onclick = () => { wipe(); pic = null; dirty = true; $('sg-vl').hidden = true; say(''); };
    const show = () => { const x = pic && ink(pic, +$('sg-v').value), t = x && trim(x); dirty = true; if (!t) { wipe(); say('لم يظهر توقيع واضح. صوّره من قرب على ورقة بيضاء بقلم داكن، أو حرّك «وضوح الخط».', true); return; } put(tint(t, INK[col])); say('هذا ما سيُطبع. حرّك «وضوح الخط» إن كان ناقصًا أو فيه شوائب.'); };
    $('sg-f').onclick = () => $('sg-i').click();
    $('sg-i').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; say('تُجهز الصورة…'); try { const i = await load(await read(f)); pic = paper(i); $('sg-vl').hidden = false; $('sg-v').value = 60; show(); } catch (x) { pic = null; $('sg-vl').hidden = true; say('تعذّر فتح هذه الصورة. جرّب صورة JPG أو PNG.', true); } };
    $('sg-v').oninput = show;
    d.querySelector('.sg-k').onchange = e => { col = e.target.value; if (had) { const t = tint(cv, INK[col]); c.clearRect(0, 0, W, H); c.drawImage(t, 0, 0); } };
    $('sg-s').onclick = () => { const n = $('sg-n').value.replace(/\s+/g, ' ').trim(); if (!n) { say('اكتب الاسم أولًا.', true); return $('sg-n').focus(); } if (!agent() || agent().id !== m.id) { say('تغيّر الحساب على هذا الجهاز. أغلق النافذة وافتحها من جديد.', true); return; }
      const o = { name: n, sec: $('sg-sc').value.replace(/\s+/g, ' ').trim() || undefined, ink: col }, t = had ? trim(cv) : null; if (had && !t) { say('التوقيع صغير جدًا. ارسمه أكبر.', true); return; }
      if (t) Object.assign(o, { img: tint(t, INK[col]).toDataURL('image/png'), bw: col === 'black' ? undefined : tint(t, INK.black).toDataURL('image/png'), w: t.width, h: t.height }); else Object.assign(o, { img: undefined, bw: undefined, w: undefined, h: undefined });
      if (!SIGN.set(o)) { say('تعذّر الحفظ في هذا المتصفح.', true); return; } s('nnh-wakeel', n); s('nnh-wakeel-by', String(m.id)); d.close(); done(); };
    $('sg-d').onclick = () => { const b = $('sg-d').firstElementChild; if (!sure) { sure = true; b.textContent = 'اضغط مرة أخرى لتأكيد الحذف'; return; } SIGN.wipe(); s('nnh-wakeel', null); d.close(); done(); };
    const done = () => { dispatchEvent(new Event('k-sign')); after && after(); };
    $('sg-q').onclick = () => d.close(); d.addEventListener('close', () => d.remove()); d.showModal(); $('sg-h').tabIndex = -1; $('sg-h').focus();
  }
  // تبديل الحساب أو حذف التوقيع في نافذة أخرى يصل إلى هذه فورًا
  addEventListener('storage', e => { if (!e.key || e.key === 'nnh-in' || /^nnh-sign:/.test(e.key)) dispatchEvent(new Event('k-sign')); });
})(self);
