import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { CashAdminController } from './cash.admin.controller.js';
import { CashAdminService } from './cash-admin.service.js';
import { EarningsController } from './earnings.controller.js';
import { EarningsService } from './earnings.service.js';

/** Job cash and earnings. Cash is written when a vendor finishes a job (bookings module). */
@Module({
  imports: [NotificationsModule],
  controllers: [EarningsController, CashAdminController],
  providers: [EarningsService, CashAdminService],
})
export class CashRecordsModule {}
