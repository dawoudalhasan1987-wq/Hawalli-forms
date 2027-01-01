-- الإحصائية الشهرية. لا توجد هنا خانة لاسم متهم أو مجني عليه، ولا تُضاف.
CREATE TABLE st_users (
  id          integer GENERATED ALWAYS AS IDENTITY (START WITH 101) PRIMARY KEY,
  name        text NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  sec         text NOT NULL DEFAULT '' CHECK (length(sec) <= 80),
  role        text NOT NULL CHECK (role IN ('agent', 'manager', 'admin')),
  ord         integer NOT NULL DEFAULT 1000,
  active      boolean NOT NULL DEFAULT true,
  salt        text NOT NULL,
  hash        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE st_sessions (
  token_hash  text PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES st_users (id),
  expires_at  timestamptz NOT NULL,
  seen_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX st_sessions_user ON st_sessions (user_id);
CREATE TABLE st_tries (
  key         text PRIMARY KEY,
  n           integer NOT NULL,
  until       timestamptz NOT NULL
);
CREATE TABLE st_cases (
  auto        text PRIMARY KEY CHECK (auto ~ '^[0-9]{9}$'),
  hasr        text NOT NULL UNIQUE CHECK (hasr ~ '^(19|20)[0-9]{2}/[0-9]{1,6}$'),
  police      text NOT NULL DEFAULT '' CHECK (length(police) <= 30),
  crime       text NOT NULL,
  fam         boolean NOT NULL DEFAULT false,
  spans       jsonb NOT NULL,
  holder      integer NOT NULL REFERENCES st_users (id),
  people      integer[] NOT NULL,
  is_open     boolean NOT NULL,
  first_on    date NOT NULL,
  last_disp   date,
  version     integer NOT NULL DEFAULT 1,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  updated_by  integer NOT NULL REFERENCES st_users (id)
);
CREATE INDEX st_cases_people ON st_cases USING gin (people);
CREATE INDEX st_cases_when ON st_cases (is_open, last_disp);
CREATE TABLE st_subs (
  user_id     integer NOT NULL REFERENCES st_users (id),
  month       text NOT NULL CHECK (month ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  fig         text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, month)
);
-- سجل التعديلات: من عدّل وماذا كان قبل التعديل
CREATE TABLE st_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at          timestamptz NOT NULL DEFAULT now(),
  user_id     integer NOT NULL,
  action      text NOT NULL,
  auto        text,
  before      jsonb
);
CREATE INDEX st_log_auto ON st_log (auto);
