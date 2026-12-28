-- Public profile address and average reply time for vendors.
ALTER TABLE "vendor_profiles" ADD COLUMN "slug" TEXT;
ALTER TABLE "vendor_profiles" ADD COLUMN "reply_minutes" INTEGER;

-- Existing vendors get a slug from their name ("Imran Aslam" -> "imran-aslam"), with a number when two match.
UPDATE "vendor_profiles" v
SET "slug" = s.slug || CASE WHEN s.n > 1 THEN '-' || s.n ELSE '' END
FROM (
  SELECT vp."user_id",
         trim(both '-' from regexp_replace(lower(u."name"), '[^a-z0-9]+', '-', 'g')) AS slug,
         row_number() OVER (PARTITION BY trim(both '-' from regexp_replace(lower(u."name"), '[^a-z0-9]+', '-', 'g')) ORDER BY vp."created_at") AS n
  FROM "vendor_profiles" vp JOIN "users" u ON u."id" = vp."user_id"
) s
WHERE v."user_id" = s."user_id";

ALTER TABLE "vendor_profiles" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "vendor_profiles_slug_key" ON "vendor_profiles"("slug");
ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_reply_minutes_check" CHECK ("reply_minutes" IS NULL OR "reply_minutes" >= 0);
