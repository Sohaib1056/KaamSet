-- Visit times: the 2-hour visit starts a vendor offers inside their working hours ("09:00", "11:00").
ALTER TABLE "vendor_profiles" ADD COLUMN "visit_times" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Existing vendors start with a visit every 2 hours from opening time.
UPDATE "vendor_profiles"
SET "visit_times" = ARRAY(
  SELECT to_char(make_time(h, 0, 0), 'HH24:MI')
  FROM generate_series(split_part("opens_at", ':', 1)::int, split_part("closes_at", ':', 1)::int - 2, 2) AS h
)
WHERE "opens_at" IS NOT NULL AND "closes_at" IS NOT NULL;

-- Basic vendors get 3 booking requests a calendar month: counted by vendor and creation time.
CREATE INDEX "bookings_vendor_id_created_at_idx" ON "bookings"("vendor_id", "created_at");
