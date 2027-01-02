-- لا اسم وكيل في الخادم: اسمه في الجداول هو رمزه، والاسم الحقيقي على الأجهزة وحدها («دليل الرموز»).
UPDATE st_users SET name = code, sec = '' WHERE role = 'agent';
ALTER TABLE st_users ADD CONSTRAINT st_users_noname CHECK (role <> 'agent' OR (name = code AND sec = ''));
-- قضية من الرصيد الافتتاحي بلا رقم آلي: يحل محله رقم داخلي (N وثمانية أرقام) حتى يكتبه الوكيل. ورقم الحصر قد يتأخر، فيبقى فارغًا.
ALTER TABLE st_cases DROP CONSTRAINT st_cases_auto_check;
ALTER TABLE st_cases ADD CONSTRAINT st_cases_auto_check CHECK (auto ~ '^([0-9]{9}|N[0-9]{8})$');
ALTER TABLE st_cases ALTER COLUMN hasr DROP NOT NULL;
ALTER TABLE st_cases ADD CONSTRAINT st_cases_hasr_todo CHECK (hasr IS NOT NULL OR is_open);
-- والأشهر المقفلة قبل الرموز: الاسم المحفوظ معها يصير رمز صاحبه، والأرقام كما هي.
UPDATE st_closed_agents d SET data = d.data || jsonb_build_object('name', u.code, 'sec', '') FROM st_users u WHERE u.id = d.user_id;
UPDATE st_closed c SET office = jsonb_set(c.office, '{agents}', (SELECT jsonb_agg(CASE WHEN u.id IS NULL THEN x.v ELSE x.v || jsonb_build_object('name', u.code) END ORDER BY x.i) FROM jsonb_array_elements(c.office->'agents') WITH ORDINALITY x(v, i) LEFT JOIN st_users u ON u.id = (x.v->>'id')::int)) WHERE jsonb_array_length(COALESCE(c.office->'agents', '[]'::jsonb)) > 0;
