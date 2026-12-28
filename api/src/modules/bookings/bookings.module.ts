import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AvailabilityController } from './availability.controller.js';
import { AvailabilityService } from './availability.service.js';
import { BookingsAdminController } from './bookings.admin.controller.js';
import { BookingsAdminService } from './bookings-admin.service.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { VendorBookingsController } from './vendor-bookings.controller.js';
import { VendorBookingsService } from './vendor-bookings.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [AvailabilityController, BookingsController, VendorBookingsController, BookingsAdminController],
  providers: [AvailabilityService, BookingsService, VendorBookingsService, BookingsAdminService],
})
export class BookingsModule {}
