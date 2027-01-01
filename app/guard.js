// أول ما يُنفذ في كل شاشة: لا يُفتح التطبيق قبل الدخول. ومن سبق دخوله على هذا الجهاز يعمل دون اتصال.
(function () {
  var me = document.currentScript, root = new URL('../../', me.src).href, q = new URLSearchParams(location.search), m = null, to = me.dataset.to;
  try { m = JSON.parse(localStorage.getItem('nnh-in')); } catch (e) { }
  if (m && m.role && (m.until > Date.now() || !navigator.onLine)) return;
  try { if (m && to !== 'statistics' && sessionStorage.getItem('nnh-pass') === '1') { sessionStorage.removeItem('nnh-pass'); return; } } catch (e) { }
  document.documentElement.style.visibility = 'hidden';
  // اختصار قديم يحمل إعدادات النماذج (#ny=…) يكمل إلى النماذج
  location.replace(root + 'in/?to=' + (to === 'home' && /[#&]ny=/.test(location.hash) ? 'forms' : to) + (q.get('f') ? '&f=' + encodeURIComponent(q.get('f')) : '') + (q.get('t') ? '&t=' + encodeURIComponent(q.get('t')) : '') + (m ? '&why=ended' : '') + location.hash);
})();
