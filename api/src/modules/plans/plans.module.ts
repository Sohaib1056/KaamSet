import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PlansAdminController } from './plans.admin.controller.js';
import { PlansAdminService } from './plans-admin.service.js';
import { PlansController } from './plans.controller.js';
import { PlansService } from './plans.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [PlansController, PlansAdminController],
  providers: [PlansService, PlansAdminService],
  exports: [PlansAdminService],
})
export class PlansModule {}
