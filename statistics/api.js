// الاتصال بالخادم كله في هذا الملف. الخادم يرفض أي طلب فيه حقل غير معروف، ولا توجد خانة لأسماء الأطراف.
self.API = async function (action, body) {
  let r, j; const t = performance.now();
  try { r = await fetch(KIT.root + 'api/stats', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ action }, body)) }); j = await r.json(); }
  catch (e) { throw Object.assign(new Error('net'), { code: r ? 'absent' : 'net', say: r ? 'الخادم غير متاح من هذا الرابط.' : 'تعذّر الاتصال. تحقق من الشبكة ثم أعد المحاولة.' }); }
  self.API.ms = Math.round(performance.now() - t); self.API.last = action;
  if (!r.ok) throw Object.assign(new Error(j.err), { code: j.err, say: j.msg, cases: j.cases });
  return j;
};
