-- القوائم التي يضيف إليها مدير النظام. القائمة الأصلية في statistics/config.js، وهنا الإضافة والإخفاء فقط.
-- لا يُحذف بند، لأن القضايا المسجلة تحفظ نصه. ولا يُكتب فيها اسم شخص.
CREATE TABLE st_lists (
  list        text NOT NULL CHECK (list IN ('disp', 'crime', 'acts', 'whys', 'polKinds', 'zones')),
  val         text NOT NULL CHECK (length(val) BETWEEN 2 AND 60),
  hidden      boolean NOT NULL DEFAULT false,
  common      boolean,
  ord         integer GENERATED ALWAYS AS IDENTITY,
  at          timestamptz NOT NULL DEFAULT now(),
  by          integer NOT NULL REFERENCES st_users (id),
  PRIMARY KEY (list, val)
);
-- نوع القيد مع منطقة مضافة قد يزيد على 30 حرفًا. الخانة تتسع أكثر، ولا يتغير أي سطر محفوظ
ALTER TABLE st_cases DROP CONSTRAINT st_cases_police_check;
ALTER TABLE st_cases ADD CONSTRAINT st_cases_police_check CHECK (length(police) <= 50);
