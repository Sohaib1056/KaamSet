import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { LocationsModule } from '../locations/locations.module.js';
import { PlansModule } from '../plans/plans.module.js';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { VendorAnalyticsController } from './vendor-analytics.controller.js';
import { VendorAnalyticsService } from './vendor-analytics.service.js';
import { VendorProfileController } from './vendor-profile.controller.js';
import { VendorProfileService } from './vendor-profile.service.js';
import { VendorSettingsController } from './vendor-settings.controller.js';
import { VendorSettingsService } from './vendor-settings.service.js';
import { VendorsAdminController } from './vendors.admin.controller.js';
import { VendorsAdminService } from './vendors-admin.service.js';
import { VendorsController } from './vendors.controller.js';
import { VendorsService } from './vendors.service.js';

@Module({
  imports: [FilesModule, LocationsModule, PlansModule, RealtimeModule],
  controllers: [VendorsController, VendorProfileController, VendorAnalyticsController, VendorSettingsController, VendorsAdminController],
  providers: [VendorsService, VendorProfileService, VendorAnalyticsService, VendorSettingsService, VendorsAdminService],
  exports: [VendorsService],
})
export class VendorsModule {}
