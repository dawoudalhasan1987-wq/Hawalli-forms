-- ثلاث صلاحيات يمنحها مدير النظام لمن يختار: الاطلاع على قضايا الوكلاء، وتعديلها، ونسخها ومشاركتها. وكل منهما يشمل الاطلاع.
-- مغلقتان لكل الحسابات حتى يشغلهما، ولا يتغير هنا أي سطر محفوظ
ALTER TABLE st_users ADD COLUMN can_see boolean NOT NULL DEFAULT false;
ALTER TABLE st_users ADD COLUMN can_fix boolean NOT NULL DEFAULT false;
ALTER TABLE st_users ADD COLUMN can_copy boolean NOT NULL DEFAULT false;
ALTER TABLE st_users ADD CONSTRAINT st_users_can CHECK (can_see OR NOT (can_fix OR can_copy));
