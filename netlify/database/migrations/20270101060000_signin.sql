-- الدخول برمز مستخدم ورقم سري من 6 أرقام يتغير عند أول دخول، ويفتح التطبيق كله.
-- لم تعمل الإحصائية في الموقع الأصلي قبل هذا التغيير، فالجداول فارغة فيه. وما يُمسح هنا بيانات وهمية في نسخة المعاينة.
TRUNCATE st_users, st_sessions, st_tries, st_cases, st_subs, st_log;
ALTER TABLE st_users DROP CONSTRAINT st_users_role_check;
ALTER TABLE st_users ADD CONSTRAINT st_users_role_check CHECK (role IN ('agent', 'manager', 'admin', 'forms'));
ALTER TABLE st_users ADD COLUMN code text NOT NULL CHECK (code ~ '^[A-Z0-9][A-Z0-9-]{1,11}$');
ALTER TABLE st_users ADD COLUMN must boolean NOT NULL DEFAULT true;
CREATE UNIQUE INDEX st_users_code ON st_users (replace(code, '-', ''));
ALTER TABLE st_sessions ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE st_users ADD COLUMN last_in timestamptz;
-- إعدادات يغيرها مدير النظام: gate = هل تطلب النماذج الدخول بالرمز. لا سطر يعني لا
CREATE TABLE st_settings (key text PRIMARY KEY, val text NOT NULL, at timestamptz NOT NULL DEFAULT now());
