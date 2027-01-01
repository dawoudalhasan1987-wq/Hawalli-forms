// يجهز الموقع في dist. index.html وsw.js في أصل المستودع هما النماذج كما هي، ولا يُعدّلان هنا:
// تُلبس نسخة dist هوية التطبيق عند البناء. وهي ملف ثابت يعمل ولو تعطل الخادم.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8');
function swap(s, a, b, what) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`index.html تغير: لم أجد ${what} مرة واحدة (${n})`); return s.replace(a, () => b); }

rmSync('dist', { recursive: true, force: true }); mkdirSync('dist/ui', { recursive: true });
cpSync('icons', 'dist/icons', { recursive: true }); cpSync('statistics', 'dist/statistics', { recursive: true });
for (const f of ['img', 'font', 'early.js', 'guard.js', 'kit.css', 'kit.js', 'shell.css', 'shell.js', 'skin.css', 'skin.js']) cpSync('app/' + f, 'dist/ui/' + f, { recursive: true });
cpSync('app/in', 'dist/in', { recursive: true });
writeFileSync('dist/manifest.webmanifest', JSON.stringify({ ...JSON.parse(read('manifest.webmanifest')), id: './', background_color: '#14294b', theme_color: '#14294b' }));

let h = read('index.html');
h = swap(h, '<head>', '<head>\n<script src="ui/guard.js"></script>\n<script src="ui/early.js"></script>\n<link rel="stylesheet" href="ui/kit.css">', '<head>');
h = swap(h, '</head>', '<link rel="stylesheet" href="ui/skin.css">\n</head>', '</head>');
h = swap(h, '<meta name="theme-color" content="#6e1f2e">', '<meta name="theme-color" content="#14294b">', 'لون الشريط');
const at = h.lastIndexOf('<form name="print-log"'); if (at < 0) throw new Error('index.html تغير: لم أجد عدّاد الاستعمال');
h = h.slice(0, at) + '<script src="ui/kit.js"></script><script src="ui/skin.js"></script>\n' + h.slice(at);
// الاختصار الذي ينزله المستخدم يفتح هذا الموقع نفسه
h = swap(h, "const SITE='https://dawoudalhasan1987-wq.github.io/Hawalli-forms/';", "const SITE=new URL('./',location.href).href;", 'عنوان الاختصار');
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 12);
writeFileSync('dist/index.html', h);

const files = ['./', './index.html', './in/', './manifest.webmanifest', ...readdirSync('dist/icons').map(f => './icons/' + f), ...readdirSync('dist/ui', { recursive: true }).filter(f => /\.\w+$/.test(f)).map(f => './ui/' + f.replaceAll('\\', '/'))].sort();
const version = hash(read('app/sw.js') + files.map(f => f + hash(readFileSync('dist/' + (f.endsWith('/') ? f.slice(2) + 'index.html' : f.slice(2))))).join());
writeFileSync('dist/sw.js', read('app/sw.js').replace('@VERSION@', version).replace('@FILES@', JSON.stringify(files)));
console.log('dist', version, 'index', h.length);
