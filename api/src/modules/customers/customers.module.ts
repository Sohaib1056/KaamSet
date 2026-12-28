import { Module } from '@nestjs/common';
import { LocationsModule } from '../locations/locations.module.js';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { CustomerProfileController } from './customer-profile.controller.js';
import { CustomerProfileService } from './customer-profile.service.js';
import { CustomersAdminController } from './customers.admin.controller.js';
import { CustomersAdminService } from './customers-admin.service.js';

/** Customers: their own profile page, and the admin portal's customer list. */
@Module({
  imports: [LocationsModule, RealtimeModule],
  controllers: [CustomerProfileController, CustomersAdminController],
  providers: [CustomerProfileService, CustomersAdminService],
})
export class CustomersModule {}
