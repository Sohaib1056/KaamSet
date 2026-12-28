-- A customer's exact home, set on the map in My Profile: finds professionals near home.
ALTER TABLE "users" ADD COLUMN "location" geography(Point, 4326);
CREATE INDEX "users_location_idx" ON "users" USING GIST ("location");
