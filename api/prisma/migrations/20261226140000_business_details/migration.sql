-- Business details, chosen from options on the vendor profile. Empty for a person working alone.
ALTER TABLE "vendor_profiles"
  ADD COLUMN "team_size" TEXT,
  ADD COLUMN "business_place" TEXT,
  ADD COLUMN "registered" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_team_size_check" CHECK (team_size IN ('2-5', '6-10', '11-25', '26+'));
ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_business_place_check" CHECK (business_place IN ('shop', 'workshop', 'office', 'home'));
