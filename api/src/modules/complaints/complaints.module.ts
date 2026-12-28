import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ComplaintsAdminController } from './complaints.admin.controller.js';
import { ComplaintsAdminService } from './complaints-admin.service.js';
import { ComplaintsController } from './complaints.controller.js';
import { ComplaintsService } from './complaints.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [ComplaintsController, ComplaintsAdminController],
  providers: [ComplaintsService, ComplaintsAdminService],
})
export class ComplaintsModule {}
