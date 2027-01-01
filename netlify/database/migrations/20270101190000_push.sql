-- نائب مدير النيابة: شاشات المدير نفسها
ALTER TABLE st_users DROP CONSTRAINT st_users_role_check;
ALTER TABLE st_users ADD CONSTRAINT st_users_role_check CHECK (role IN ('agent', 'manager', 'deputy', 'admin', 'forms'));
-- الإشعارات للمدير ونوابه ومدير النظام. لا رقم قضية ولا اسم طرف في أي جدول هنا
-- جهاز فُعّلت عليه الإشعارات، مربوط بالدخول الذي فُعّلت فيه، فيتوقف عند الخروج منه
CREATE TABLE st_push (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES st_users (id) ON DELETE CASCADE,
  endpoint    text NOT NULL CHECK (length(endpoint) <= 1000),
  p256dh      text NOT NULL,
  auth        text NOT NULL,
  device      text NOT NULL DEFAULT '',
  session     text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  last_ok     timestamptz,
  UNIQUE (endpoint, user_id)
);
CREATE INDEX st_push_user ON st_push (user_id);
CREATE INDEX st_push_session ON st_push (session);
CREATE TABLE st_push_prefs (
  user_id     integer PRIMARY KEY REFERENCES st_users (id) ON DELETE CASCADE,
  approved    boolean NOT NULL DEFAULT true,
  complete    boolean NOT NULL DEFAULT true,
  changed     boolean NOT NULL DEFAULT true,
  late        boolean NOT NULL DEFAULT true,
  locked      boolean NOT NULL DEFAULT true
);
-- ما حدث ولم يُجمع في إشعار بعد. في «locked» الخانة month فارغة، أو day إذا كان القفل يومًا كاملًا
CREATE TABLE st_marks (
  kind        text NOT NULL CHECK (kind IN ('approved', 'changed', 'locked')),
  user_id     integer NOT NULL REFERENCES st_users (id) ON DELETE CASCADE,
  month       text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, user_id, month)
);
CREATE TABLE st_notes (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind        text NOT NULL CHECK (kind IN ('approved', 'complete', 'changed', 'late', 'locked')),
  month       text NOT NULL,
  title       text NOT NULL,
  body        text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX st_notes_late ON st_notes (month) WHERE kind = 'late';
-- إرسال لم يصل إلى خدمة الإشعارات بعد: يُعاد إلى أن يصل أو يمضي يوم
CREATE TABLE st_sends (
  note_id     bigint NOT NULL REFERENCES st_notes (id) ON DELETE CASCADE,
  push_id     integer NOT NULL REFERENCES st_push (id) ON DELETE CASCADE,
  tries       integer NOT NULL DEFAULT 0,
  next_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (note_id, push_id)
);
ALTER TABLE st_subs ADD COLUMN chg timestamptz;
