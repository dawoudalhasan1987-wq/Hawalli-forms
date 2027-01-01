// ينسخ ملفات الموقع العامة فقط إلى dist، فلا يُنشر ملف الخادم ولا node_modules.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'icons', 'statistics']) cpSync(f, 'dist/' + f, { recursive: true });
