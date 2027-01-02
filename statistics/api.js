// الاتصال بالخادم كله في هذا الملف. الخادم يرفض أي طلب فيه حقل غير معروف، ولا توجد خانة لأسماء الأطراف.
self.API = async function (action, body) {
  let r, j; const t = performance.now(), read = /^(me|load|users|agent|lists|office|log|bayans|find|cases|seek|case|case_copy|export|sure|settings|check|reset_info)$/.test(action); if (!read) self.API.w++;
  try { r = await fetch(KIT.root + 'api/stats', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ action }, body)) }); j = await r.json(); if (action !== 'export') j = GUIDE.show(j); }
  catch (e) { if (!read) self.API.w++; if (KIT.shut(r)) await new Promise(() => { }); throw Object.assign(new Error('net'), { code: r ? 'absent' : 'net', say: r ? 'الخادم غير متاح من هذا الرابط.' : 'تعذّر الاتصال. تحقق من الشبكة ثم أعد المحاولة.' }); }
  if (!read) self.API.w++; self.API.ms = Math.round(performance.now() - t); self.API.last = action;
  // إجراء حساس: يُطلب الرقم السري ثم يُعاد الطلب نفسه
  if (j.err === 'sure') { await KIT.sure(pin => self.API('sure', { pin })); return self.API(action, body); }
  if (!r.ok) throw Object.assign(new Error(j.err), { code: j.err, say: j.msg, cases: j.cases });
  if (action !== 'me' || j.fresh) KIT.KEEP.seen(); return j;
};
self.API.w = 0;       // عدّاد الكتابة: رد قراءة خرجت قبل حفظٍ لا يحل محل ما حُفظ
