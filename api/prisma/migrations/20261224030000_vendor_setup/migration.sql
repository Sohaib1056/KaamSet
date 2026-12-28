-- Vendor setup (B4): main service, WhatsApp, working days and hours, several photos per service.

-- What a professional in each category is called.
ALTER TABLE "categories" ADD COLUMN "trade" TEXT NOT NULL DEFAULT '';
UPDATE "categories" SET "trade" = CASE "slug"
  WHEN 'plumbing' THEN 'Plumber'
  WHEN 'electrical' THEN 'Electrician'
  WHEN 'ac-repair' THEN 'AC technician'
  WHEN 'cleaning' THEN 'Home cleaning'
  WHEN 'carpentry' THEN 'Carpenter'
  WHEN 'painting' THEN 'Painter'
  WHEN 'mechanic' THEN 'Mechanic'
  WHEN 'it-digital' THEN 'IT and digital expert'
  WHEN 'beauty' THEN 'Beautician'
  WHEN 'tutor' THEN 'Tutor'
  WHEN 'events' THEN 'Event services'
  WHEN 'professional' THEN 'Professional services'
  WHEN 'transport' THEN 'Mover and driver'
  ELSE "name" END;

-- A service keeps a list of photos; the old single photo becomes the first.
ALTER TABLE "services" ADD COLUMN "image_keys" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
UPDATE "services" SET "image_keys" = ARRAY["image_key"] WHERE "image_key" IS NOT NULL;
ALTER TABLE "services" DROP COLUMN "image_key";

-- Working days and hours as data instead of one line of text.
ALTER TABLE "vendor_profiles"
  ADD COLUMN "category_id" UUID,
  ADD COLUMN "whatsapp" TEXT,
  ADD COLUMN "work_days" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "opens_at" TEXT,
  ADD COLUMN "closes_at" TEXT;
UPDATE "vendor_profiles" SET
  "work_days" = CASE WHEN "work_hours" ILIKE 'every day%' THEN ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] ELSE ARRAY['Mon','Tue','Wed','Thu','Fri','Sat'] END,
  "opens_at" = '09:00',
  "closes_at" = '19:00'
WHERE "work_hours" IS NOT NULL;
ALTER TABLE "vendor_profiles" DROP COLUMN "work_hours";

-- The main service of existing vendors is the category of their first service.
UPDATE "vendor_profiles" v SET "category_id" = (
  SELECT s."category_id" FROM "services" s WHERE s."vendor_id" = v."user_id" ORDER BY s."created_at" LIMIT 1
);
ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_hours_check" CHECK (
  ("opens_at" IS NULL OR "opens_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') AND
  ("closes_at" IS NULL OR "closes_at" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') AND
  ("opens_at" IS NULL OR "closes_at" IS NULL OR "closes_at" > "opens_at")
);
