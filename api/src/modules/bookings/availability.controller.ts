import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { slugParamSchema } from '../vendors/dto/vendor-search.schema.js';
import { AvailabilityService } from './availability.service.js';

/** Free visit times on a public profile, so customers pick one before they sign in to book. */
@ApiTags('bookings')
@Public()
@Controller('vendors')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get(':slug/availability')
  get(@Param('slug', { schema: slugParamSchema }) slug: string) {
    return this.availability.forVendor(slug);
  }
}
