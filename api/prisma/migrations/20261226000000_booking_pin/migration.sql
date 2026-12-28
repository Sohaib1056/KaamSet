-- Where the visit is, on the map: shared with the vendor once they accept, like the address.
ALTER TABLE "bookings" ADD COLUMN "pin_lat" DOUBLE PRECISION, ADD COLUMN "pin_lng" DOUBLE PRECISION;
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_pin_check" CHECK ((pin_lat IS NULL) = (pin_lng IS NULL));
