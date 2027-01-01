// يُنفذ قبل رسم الصفحة: المظهر وحجم الخط، مشتركان في التطبيق كله
(function (d) {
  var g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, t = g('nnh-theme'), q = matchMedia('(prefers-color-scheme:dark)');
  if (t === 'light' || t === 'dark') d.dataset.theme = t;
  var look = function () { var m = d.dataset.theme, v = m ? m : q.matches ? 'dark' : 'light'; if (d.dataset.look !== v) d.dataset.look = v; };
  look(); new MutationObserver(look).observe(d, { attributes: true, attributeFilter: ['data-theme'] }); if (q.addEventListener) q.addEventListener('change', look);
  var z = g('nnh-size'); if (z === '1' || z === '2') d.dataset.size = z;
})(document.documentElement);
// الانتقال بين الشاشات زينة فقط: إن ألغاه المتصفح تُفتح الشاشة كالمعتاد
['pagereveal', 'pageswap'].forEach(function (n) { addEventListener(n, function (e) { var v = e.viewTransition; if (v) ['ready', 'finished', 'updateCallbackDone'].forEach(function (k) { if (v[k] && v[k].catch) v[k].catch(function () { }); }); }); });
