-- When a vendor who paused new bookings is turned back on by itself (empty: they turn it on themselves).
ALTER TABLE "vendor_profiles" ADD COLUMN "back_to_work_at" TIMESTAMPTZ(3);
