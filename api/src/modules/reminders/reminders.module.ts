import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { RemindersService } from './reminders.service.js';

@Module({
  imports: [NotificationsModule],
  providers: [RemindersService],
})
export class RemindersModule {}
