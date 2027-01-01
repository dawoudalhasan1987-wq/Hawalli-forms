// أول ما يُنفذ في صفحة النماذج: إن شغّل مدير النظام «الدخول بالرمز للنماذج» فلا تُفتح قبل الدخول. وما لم يُشغّله، أو لم يُعرف الجواب، تُفتح كما كانت.
(function () {
  var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, m = null;
  if (g('nnh-gate') !== '1') return; try { m = JSON.parse(g('nnh-in')); } catch (e) { }
  if (m && (m.until > Date.now() || !navigator.onLine)) return;               // دون اتصال لا يُقفل على من سبق دخوله
  try { if (m && sessionStorage.getItem('nnh-pass') === '1') { sessionStorage.removeItem('nnh-pass'); return; } } catch (e) { }
  location.replace('./in/?to=forms' + (m ? '&why=ended' : '') + location.hash);
})();
