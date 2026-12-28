import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { vendorProfileSchema, type VendorProfileDto } from './dto/vendor-profile.schema.js';
import { VendorProfileService } from './vendor-profile.service.js';

/** The vendor portal's profile page. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/profile')
export class VendorProfileController {
  constructor(private readonly profile: VendorProfileService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.profile.get(user);
  }

  @Put()
  save(@CurrentUser() user: AuthUser, @Body({ schema: vendorProfileSchema }) body: VendorProfileDto) {
    return this.profile.save(user, body);
  }
}
