import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ServicesAdminService } from './services-admin.service.js';
import { ServicesAdminController } from './services.admin.controller.js';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

@Module({
  imports: [FilesModule, NotificationsModule],
  controllers: [ServicesController, ServicesAdminController],
  providers: [ServicesService, ServicesAdminService],
})
export class ServicesModule {}
