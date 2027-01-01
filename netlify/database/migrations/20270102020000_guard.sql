-- الأجهزة التي دخل منها صاحب الحساب: قفل المحاولات الخاطئة يوقف الجهاز الذي يجرب، ولا يوقف أجهزة صاحبه.
-- لا يُحفظ عن الجهاز إلا بصمة علامة عشوائية في متصفحه
CREATE TABLE st_devices (
  user_id     integer NOT NULL REFERENCES st_users (id) ON DELETE CASCADE,
  dev         text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  seen_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, dev)
);
-- متى أعاد صاحب الجلسة كتابة رقمه السري قبل إجراء حساس
ALTER TABLE st_sessions ADD COLUMN sure_at timestamptz;
-- سلسلة السجل: بصمة كل سطر تدخل في بصمة الذي بعده، فيظهر أي سطر عُدّل أو حُذف أو أُضيف من خارج التطبيق.
-- جدول مستقل، فلا يتغير أي سطر في السجل نفسه
CREATE TABLE st_chain (
  seq         bigint PRIMARY KEY,
  log_id      bigint NOT NULL UNIQUE,
  h           text NOT NULL
);
CREATE FUNCTION st_link(p text, l st_log) RETURNS text LANGUAGE sql STABLE AS $$
  SELECT encode(sha256(convert_to(concat_ws('|', p, l.id, to_char(l.at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS.US'), l.user_id, l.action, coalesce(l.auto, '-'), coalesce(l.before::text, '-')), 'UTF8')), 'hex')
$$;
-- تُكتب البصمة في آخر عملية الحفظ، بقفل واحد: كل حفظ ينتظر الذي قبله لحظة، ولا ينتظر أحدهما صفًا عند الآخر
CREATE FUNCTION st_log_chain() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s bigint; p text;
BEGIN
  PERFORM pg_advisory_xact_lock(20270103);
  SELECT seq, h INTO s, p FROM st_chain ORDER BY seq DESC LIMIT 1;
  INSERT INTO st_chain (seq, log_id, h) SELECT coalesce(s, 0) + 1, l.id, st_link(coalesce(p, ''), l) FROM st_log l WHERE l.id = NEW.id;
  RETURN NULL;
END $$;
-- السطور السابقة تدخل السلسلة بترتيبها
DO $$
DECLARE r st_log; s bigint := 0; p text := '';
BEGIN
  FOR r IN SELECT * FROM st_log ORDER BY id LOOP s := s + 1; p := st_link(p, r); INSERT INTO st_chain (seq, log_id, h) VALUES (s, r.id, p); END LOOP;
END $$;
CREATE CONSTRAINT TRIGGER st_log_chained AFTER INSERT ON st_log DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION st_log_chain();
