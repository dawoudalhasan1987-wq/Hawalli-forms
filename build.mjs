// يجهز الموقع في dist. index.html وsw.js في أصل المستودع هما النماذج كما هي (نسخة github.io)، ولا يُعدّلان هنا.
// الرئيسية في /، والنماذج في /forms/ (الملف الأصلي نفسه وفوقه هوية التطبيق)، والدخول في /in/، والإحصائية في /statistics/.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8'), hash = s => createHash('sha256').update(s).digest('hex').slice(0, 12);
function swap(s, a, b, what) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`index.html تغير: لم أجد ${what} مرة واحدة (${n})`); return s.replace(a, () => b); }

rmSync('dist', { recursive: true, force: true }); mkdirSync('dist/forms', { recursive: true });
cpSync('app/icons', 'dist/icons', { recursive: true }); cpSync('statistics', 'dist/statistics', { recursive: true }); cpSync('app/in', 'dist/in', { recursive: true });
// ملفات الشاشات في مجلد باسم نسختها، فلا تختلط نسخة قديمة محفوظة على جهاز بصفحة جديدة
const UI = ['img', 'font', 'early.js', 'guard.js', 'kit.css', 'kit.js', 'sign.js', 'guide.js', 'qr-read.js', 'push.js', 'home.css', 'home.js', 'shell.css', 'shell.js', 'skin.css', 'skin.js'], all = [];
for (const f of UI) for (const x of /\./.test(f) ? [f] : readdirSync('app/' + f).map(y => f + '/' + y)) all.push([x, readFileSync('app/' + x)]);
all.push(['calc.js', readFileSync('statistics/calc.js')]);
// ملفات الإحصائية معها، فتُحفظ على الجهاز. وخطوط المطبوع وشعاراته كبيرة، فتُحفظ عند أول طباعة لا عند التثبيت
const ST = ['config.js', 'names.js', 'api.js', 'print.js', 'view.js', 'app.js', 'fonts.css', 'logos.js', 'style.css'], LATER = ['st/fonts.css', 'st/logos.js', 'qr-read.js'];
for (const f of ST) all.push(['st/' + f, f === 'style.css' ? Buffer.from(read('statistics/' + f).replaceAll('../ui/', '../')) : readFileSync('statistics/' + f)]);
const V = hash(all.map(x => x[0] + hash(x[1])).join()), ui = 'ui/' + V + '/';
for (const d of ['img', 'font', 'st']) mkdirSync('dist/' + ui + d, { recursive: true });
for (const [f, b] of all) writeFileSync('dist/' + ui + f, b);
const page = (f, to) => writeFileSync('dist/' + to, read(f).replace(/(src|href)="((?:\.\.\/)?)ui\//g, (_, a, up) => `${a}="${up}${ui}`));
page('app/home/index.html', 'index.html'); page('app/in/index.html', 'in/index.html'); page('statistics/index.html', 'statistics/index.html');
{ let s = read('dist/statistics/index.html'); s = swap(s, 'src="calc.js"', `src="../${ui}calc.js"`, 'calc.js'); for (const f of ST) if (!LATER.includes('st/' + f)) s = swap(s, `="${f}"`, `="../${ui}st/${f}"`, f); writeFileSync('dist/statistics/index.html', s); }
writeFileSync('dist/statistics/style.css', read('statistics/style.css').replaceAll('../ui/', '../' + ui));

const m = JSON.parse(read('manifest.webmanifest'));
writeFileSync('dist/manifest.webmanifest', JSON.stringify({ ...m, id: './', description: 'إحصائية وكلاء النيابة، ونموذج سهل وشهادة لمن يهمه الأمر والليبل وشهادة الحضور.', background_color: '#14294b', theme_color: '#14294b', icons: m.icons.map(i => ({ ...i, src: i.src + '?v=2' })) }));

let h = read('index.html');
h = swap(h, '<head>', `<head>\n<script src="../${ui}guard.js" data-to="forms"></script>\n<script src="../${ui}early.js"></script>\n<script src="../${ui}sign.js"></script><script>SIGN.wakeel()</script>\n<link rel="stylesheet" href="../${ui}kit.css">`, '<head>');
h = swap(h, '</head>', `<link rel="stylesheet" href="../${ui}skin.css">\n</head>`, '</head>');
h = swap(h, '<meta name="theme-color" content="#6e1f2e">', '<meta name="theme-color" content="#14294b">', 'لون الشريط');
h = swap(h, 'href="manifest.webmanifest"', 'href="../manifest.webmanifest"', 'ملف التثبيت');
// الأيقونات المضمنة في الرأس هي القديمة: تحل محلها أيقونات الموقع
const ico = h.match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>\n?/g) || []; if (ico.length !== 5) throw new Error('index.html تغير: الأيقونات ' + ico.length);
for (const x of ico) h = h.replace(x, () => ''); h = swap(h, '<link rel="manifest"', '<link rel="icon" href="../icons/icon-32.png" sizes="32x32"><link rel="icon" href="../icons/icon-192.png" sizes="192x192"><link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">\n<link rel="manifest"', 'ملف التثبيت');
const logo = h.match(/<img class="logo" src="data:[^"]*"/); if (!logo) throw new Error('index.html تغير: لم أجد الشعار'); h = h.replace(logo[0], () => '<img class="logo"');
// الصفحة تأتي من الشبكة أولًا، فلا حاجة إلى إعادة تحميلها عند وصول نسخة جديدة: إعادة التحميل تمسح ما كُتب
const sw = h.match(/<script>if\("serviceWorker" in navigator\).*?<\/script>/); if (!sw) throw new Error('index.html تغير: لم أجد تسجيل العمل دون اتصال'); h = h.replace(sw[0], () => '');
// لا أحمر في إطار الشاشات. الأوراق المطبوعة وختم «محبوس» لا يستعملان هذه الألوان
for (const [x, y] of [['#6e1f2e', '#14294b'], ['#b04a5e', '#1f3f70'], ['#f3dfe3', '#d6dce8'], ['#e8c9cf', '#d6dce8'], ['#e7a9b5', '#c3ccda']]) h = h.replaceAll(x, y);
// مداخل لأزرار الشاشة الجديدة، دون تغيير طريقة رسم الملف نفسها
h = swap(h, 'window.__sahl={render,pdfFrom};', 'window.__sahl={render,pdfFrom,guard,logUse,doPdf,msg,share:CAN_SHARE,any:f=>f==="sahl"?sahlAny():f==="att"?attAny():f==="cert"?certAny():anyVal(["f-lcase","f-lmn","f-lmk","f-ld2","f-ld3","f-ld4"])};', 'مدخل النموذج');
h = swap(h, 'async function doPdf(){\n  if(readyFile)', 'async function doPdf(only){\n  if(readyFile&&!only)', 'زر الملف');
h = swap(h, 'if(CAN_SHARE){btn.disabled=false;', 'if(CAN_SHARE&&!only){btn.disabled=false;', 'المشاركة');
h = swap(h, "msg('تم تجهيز الملف.');\n", "msg('تم تجهيز الملف.');return true\n", 'نهاية الملف');
h = swap(h, '<label class="l">المخفر<input type="text" id="f-cmk" placeholder="مثال: مخفر السالمية">', '<label class="l">نوع القيد<input type="text" id="f-cmk" placeholder="مثال: جنح الجابرية">', 'نوع القيد');
h = swap(h, "txt('f-cmk','المخفر')", "txt('f-cmk','نوع القيد')", 'تنبيه نوع القيد');
h = swap(h, "'مشاركة عبر واتساب':'تنزيل PDF'", "'مشاركة':'PDF'", 'اسم الزر');
h = swap(h, "'الخطوة '+AD(step+1)+' من '+AD(S.length)", "'الخطوة '+(step+1)+' من '+S.length", 'رقم الخطوة');
const at = h.lastIndexOf('<form name="print-log"'); if (at < 0) throw new Error('index.html تغير: لم أجد عدّاد الاستعمال');
h = h.slice(0, at) + `<script src="../${ui}kit.js"></script><script src="../${ui}push.js"></script><script src="../${ui}skin.js"></script><script>KIT.worker()</script>\n` + h.slice(at);
// الاختصار الذي ينزله المستخدم يفتح هذا الموقع نفسه
h = swap(h, "const SITE='https://dawoudalhasan1987-wq.github.io/Hawalli-forms/';", "const SITE=new URL('../',location.href).href;", 'عنوان الاختصار');
writeFileSync('dist/forms/index.html', h);
// حماية الرئيسية والنماذج: لا يعمل فيها إلا نص هذه النسخة نفسها، ولا تتصل إلا بهذا الموقع، ولا تُفتح داخل موقع آخر
const own = [...h.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(x => "'sha256-" + createHash('sha256').update(x[1]).digest('base64') + "'"); if (own.length !== 5) throw new Error('نصوص النماذج: ' + own.length);
const csp = x => `default-src 'none'; script-src 'self'${x}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
writeFileSync('dist/_headers', [['/', ''], ['/index.html', ''], ['/forms/*', ' ' + own.join(' ')]].map(([p, x]) => `${p}\n  Content-Security-Policy: ${csp(x)}\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n  X-Robots-Tag: noindex\n`).join(''));

cpSync('app/qr-read.LICENSE.txt', 'dist/' + ui + 'qr-read.LICENSE.txt');
const files = ['./', './in/', './forms/', './statistics/', './manifest.webmanifest', ...readdirSync('dist/icons').filter(f => /^(icon|badge)-/.test(f)).map(f => './icons/' + f), ...all.filter(x => !LATER.includes(x[0])).map(x => './' + ui + x[0])].sort();
const version = hash(read('app/sw.js') + files.map(f => f + hash(readFileSync('dist/' + (f.endsWith('/') ? f.slice(2) + 'index.html' : f.slice(2))))).join());
writeFileSync('dist/sw.js', read('app/sw.js').replace('@VERSION@', version).replace('@FILES@', JSON.stringify(files)));
console.log('dist', version, 'ui', V, 'forms', h.length);
