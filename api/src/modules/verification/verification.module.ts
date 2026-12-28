import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { VerificationAdminService } from './verification-admin.service.js';
import { VerificationAdminController } from './verification.admin.controller.js';
import { VerificationController } from './verification.controller.js';
import { VerificationService } from './verification.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [VerificationController, VerificationAdminController],
  providers: [VerificationService, VerificationAdminService],
})
export class VerificationModule {}
