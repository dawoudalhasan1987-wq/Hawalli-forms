-- إقفال الشهر: يقفله مدير النيابة أو نائبه أو مدير النظام، وتُحفظ معه الأرقام والكشوف كما كانت وقتها.
-- إعادة الفتح تكتب من فتحه ومتى، ويبقى السطر. لا يُغلق شهر وحده، ولا يتغير هنا أي سطر محفوظ
CREATE TABLE st_closed (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  month       text NOT NULL CHECK (month ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  at          timestamptz NOT NULL DEFAULT now(),
  by          integer NOT NULL REFERENCES st_users (id),
  office      jsonb NOT NULL,
  opened_at   timestamptz,
  opened_by   integer REFERENCES st_users (id)
);
CREATE UNIQUE INDEX st_closed_now ON st_closed (month) WHERE opened_at IS NULL;
-- ما يُطبع لكل وكيل من الشهر المقفل: اسمه وقتها، وأرقامه، وقضاياه. لا أسماء أطراف، لأنها لا تصل إلى الخادم
CREATE TABLE st_closed_agents (
  closed_id   integer NOT NULL REFERENCES st_closed (id) ON DELETE CASCADE,
  user_id     integer NOT NULL REFERENCES st_users (id),
  data        jsonb NOT NULL,
  PRIMARY KEY (closed_id, user_id)
);
-- تصحيح رقم آلي: يقرؤه جهاز الوكيل لينقل الأسماء المحفوظة عليه إلى الرقم الصحيح
CREATE INDEX st_log_fix ON st_log (id) WHERE action = 'fix_auto';
