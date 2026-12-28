import { Module } from '@nestjs/common';
import { ReportsAdminController } from './reports.admin.controller.js';
import { ReportsService } from './reports.service.js';

/** Admin dashboard and reports. */
@Module({
  controllers: [ReportsAdminController],
  providers: [ReportsService],
})
export class ReportsModule {}
