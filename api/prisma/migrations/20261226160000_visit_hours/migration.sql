-- How long each of the vendor's visits takes, in hours (1 to 4); the vendor chooses it. Was always 2.
ALTER TABLE "vendor_profiles" ADD COLUMN "visit_hours" SMALLINT NOT NULL DEFAULT 2;
ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_visit_hours_check" CHECK (visit_hours BETWEEN 1 AND 4);
