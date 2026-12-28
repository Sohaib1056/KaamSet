import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { slugParamSchema, vendorSearchSchema, type VendorSearchDto } from './dto/vendor-search.schema.js';
import { profileViewSchema, type ProfileViewDto } from './dto/analytics.schema.js';
import { VendorAnalyticsService } from './vendor-analytics.service.js';
import { VendorsService } from './vendors.service.js';

@ApiTags('public')
@Public()
@Controller('vendors')
export class VendorsController {
  constructor(
    private readonly vendors: VendorsService,
    private readonly analytics: VendorAnalyticsService,
  ) {}

  /** Search: by category, city and area; with lat and lng, nearest first. */
  @Get()
  search(@Query({ schema: vendorSearchSchema }) query: VendorSearchDto) {
    return this.vendors.search(query);
  }

  /** A public profile by its address, e.g. /vendors/imran-aslam. */
  @Get(':slug')
  profile(@Param('slug', { schema: slugParamSchema }) slug: string) {
    return this.vendors.profile(slug);
  }

  /** The website notes a profile or service page view for the vendor's Analytics. */
  @Post(':slug/views')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async view(@Param('slug', { schema: slugParamSchema }) slug: string, @Body({ schema: profileViewSchema }) body: ProfileViewDto) {
    await this.analytics.recordView(slug, body);
  }
}
