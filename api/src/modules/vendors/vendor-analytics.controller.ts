import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { analyticsQuerySchema, type AnalyticsQuery } from './dto/analytics.schema.js';
import { VendorAnalyticsService } from './vendor-analytics.service.js';

/** The vendor portal's home cards and Analytics page. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor')
export class VendorAnalyticsController {
  constructor(private readonly analytics: VendorAnalyticsService) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUser) {
    return this.analytics.dashboard(user);
  }

  @Get('analytics')
  get(@CurrentUser() user: AuthUser, @Query({ schema: analyticsQuerySchema }) query: AnalyticsQuery) {
    return this.analytics.analytics(user, query.days);
  }
}
