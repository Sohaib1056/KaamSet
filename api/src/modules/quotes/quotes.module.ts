import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { QuotesController, VendorQuotesController } from './quotes.controller.js';
import { QuotesService } from './quotes.service.js';

@Module({
  imports: [FilesModule, NotificationsModule],
  controllers: [QuotesController, VendorQuotesController],
  providers: [QuotesService],
})
export class QuotesModule {}
