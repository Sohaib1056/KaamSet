import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../audit/admin.policy.js';
import { reportQuerySchema, type ReportPeriod } from './dto/report.schema.js';
import { ReportsService } from './reports.service.js';

@ApiTags('admin')
@Controller('admin')
export class ReportsAdminController {
  constructor(private readonly reports: ReportsService) {}

  /** Every admin opens the dashboard; the website shows each role only the queues it works on. */
  @Get('dashboard')
  @Can(AdminPolicy, 'any')
  dashboard() {
    return this.reports.dashboard();
  }

  @Get('reports')
  @Can(AdminPolicy, 'owner')
  report(@Query({ schema: reportQuerySchema }) query: { period: ReportPeriod }) {
    return this.reports.report(query.period);
  }
}
