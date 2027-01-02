-- صلاحية رابعة يمنحها مدير النظام لمن يختار: إحالة القضايا من وكيل إلى وكيل، قضية قضية. وهي تشمل الاطلاع.
-- مغلقة لكل الحسابات حتى يشغلها، ولا يتغير هنا أي سطر محفوظ
ALTER TABLE st_users ADD COLUMN can_move boolean NOT NULL DEFAULT false;
ALTER TABLE st_users DROP CONSTRAINT st_users_can;
ALTER TABLE st_users ADD CONSTRAINT st_users_can CHECK (can_see OR NOT (can_fix OR can_copy OR can_move));
