import { Module } from '@nestjs/common';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { AlertEmailsService } from './alert-emails.service.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [RealtimeModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, AlertEmailsService],
  exports: [NotificationsService, AlertEmailsService],
})
export class NotificationsModule {}
