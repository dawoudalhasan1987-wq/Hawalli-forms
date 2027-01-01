// شاشة الدخول: رمز المستخدم ورقم سري، والرقم المؤقت يتغير قبل أن يُفتح أي شيء.
{
  const $ = id => document.getElementById(id), { AUTH, api, esc, root } = KIT, q = new URLSearchParams(location.search), why = q.get('why'), to = q.get('to'), doing = q.get('do'), m = AUTH.get(), was = AUTH.raw();
  const en = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  // إلى أين بعد الدخول: الشاشة التي طُلبت، وإلا فالرئيسية
  const where = role => root + (to === 'forms' ? 'forms/' + (/^\w{1,8}$/.test(q.get('f') || '') ? '?f=' + q.get('f') : '') + location.hash : to === 'statistics' && role !== 'forms' ? 'statistics/' + (/^\w{1,8}$/.test(q.get('t') || '') ? '?t=' + q.get('t') : '') : '');
  const go = role => location.replace(where(role));
  const only = id => { for (const x of ['f-login', 'f-new', 'f-setup', 'f-rec', 'codes']) $(x).hidden = x !== id; $('cover').hidden = false; $('cover').classList.toggle('wide', id === 'codes'); };
  const net = e => e.say || (e.code ? 'حدث خطأ. أعد المحاولة.' : 'تعذّر الاتصال. الدخول يحتاج إلى الشبكة.');
  const wait = (b, msg, f) => async e => { if (e) e.preventDefault(); if ($(b).disabled) return; $(b).disabled = true; $(msg).textContent = ''; try { await f(); } catch (x) { $(msg).textContent = net(x); if (!x.say) console.error(x); } finally { $(b).disabled = false; } };
  function enter(r) { if (r.user.must) { only('f-new'); $('n-pin').focus(); return; } AUTH.set(r); go(r.user.role); }
  $('f-login').onsubmit = wait('l-go', 'l-msg', async () => { const code = en($('l-code').value).trim(), pin = en($('l-pin').value).replace(/[\s-]/g, ''); if (!code || !/^\d{6}$/.test(pin)) { $('l-msg').textContent = 'اكتب رمز المستخدم والرقم السري.'; return; } const r = await api({ action: 'login', code, pin }); $('l-pin').value = ''; enter(r); });
  $('f-new').onsubmit = wait('n-go', 'n-msg', async () => { const old = en($('n-old').value).trim(), pin = en($('n-pin').value).trim(); if (!/^\d{6}$/.test(pin)) { $('n-msg').textContent = 'الرقم السري 6 أرقام.'; return; } if (pin !== en($('n-pin2').value).trim()) { $('n-msg').textContent = 'الرقمان غير متطابقين.'; return; }
    const r = await api({ action: 'secret', old, pin }); for (const i of ['n-old', 'n-pin', 'n-pin2']) $(i).value = ''; enter(r); });
  $('n-out').onclick = () => doing === 'secret' && m ? go(m.role) : KIT.logout();
  $('c-ok').onclick = () => { $('c-l').innerHTML = ''; only('f-login'); };
  const codes = L => { $('c-l').innerHTML = L.map(x => `<div><span>${esc(x.name)}</span><b>${esc(x.code)}</b><b>${esc(x.pin)}</b></div>`).join(''); only('codes'); };
  $('f-setup').onsubmit = wait('s-go', 's-msg', async () => { const name = $('s-name').value.trim(); if (name.length < 2) { $('s-msg').textContent = 'اكتب الاسم.'; return; } const r = await api({ action: 'setup', key: $('s-key').value.trim(), name }); $('s-key').value = ''; codes([{ name, ...r }]); });
  $('l-rec').onclick = () => { only('f-rec'); $('r-code').focus(); }; $('r-x').onclick = () => { $('r-key').value = ''; only('f-login'); };
  $('f-rec').onsubmit = wait('r-go', 'r-msg', async () => { const code = en($('r-code').value).trim(), key = $('r-key').value.trim(); if (!code || !key) { $('r-msg').textContent = 'اكتب الرمز والمفتاح.'; return; } const r = await api({ action: 'recover', key, code }); $('r-key').value = ''; codes([{ name: 'مدير النظام', ...r }]); });
  $('s-demo').onclick = wait('s-demo', 's-msg', async () => codes((await api({ action: 'demo' })).codes));
  // شريط Netlify الذي يضيفه إلى المعاينة وحدها يغطي أسفل الشاشة
  const trial = t => { if (t) setInterval(() => document.querySelectorAll('iframe').forEach(f => f.remove()), 500); };
  // من سبق دخوله لا تقفل عليه النماذج إذا تعطل الاتصال أو الخادم
  const pass = () => { try { sessionStorage.setItem('nnh-pass', '1'); } catch (e) { } location.replace(where('forms')); };

  KIT.worker();
  (async () => {
    if (m && !why && !doing) return go(m.role);
    let out = false; try { out = localStorage.getItem('nnh-out') === '1'; } catch (e) { }
    if (out && navigator.onLine) try { await api({ action: 'logout' }); localStorage.removeItem('nnh-out'); } catch (e) { }
    if (doing === 'secret' && m) { $('n-h').textContent = 'تغيير الرقم السري'; $('n-sub').textContent = 'بعد التغيير يخرج حسابك من الأجهزة الأخرى.'; $('n-oldl').hidden = false; $('n-out').textContent = 'رجوع'; only('f-new'); }
    else { $('note').textContent = why === 'ended' ? 'انتهت مدة الدخول. ادخل من جديد.' : why === 'again' ? 'مضت مدة على دخولك. ادخل من جديد لعرض الإحصائية.' : ''; only('f-login'); }
    try { const r = await api({ action: 'me' }); trial(r.trial); $('l-rec').hidden = !r.rec; if (r.first) { $('s-demo').hidden = !r.trial; only('f-setup'); } else if (r.user && r.user.must) { $('n-oldl').hidden = true; only('f-new'); } else if (r.user && !why && !doing) enter(r); }
    catch (e) { if (to !== 'statistics' && why !== 'again' && was) return pass(); if (!doing) $('note').textContent = e.say || 'لا يوجد اتصال، والدخول يحتاج إلى الشبكة.'; }
  })();
}
