-- B7: reply time for vendor analytics, and which service page was viewed.
ALTER TABLE "bookings" ADD COLUMN "answered_at" TIMESTAMPTZ(3);

ALTER TABLE "profile_views" ADD COLUMN "service_id" UUID;
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;
