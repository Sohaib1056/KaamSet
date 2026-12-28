-- B6: reminders go out once per booking (the reminder job uses the existing status + visit_start index).
ALTER TABLE "bookings" ADD COLUMN "nudged_at" TIMESTAMPTZ(3), ADD COLUMN "reminded_at" TIMESTAMPTZ(3);
