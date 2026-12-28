import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { vendorSettingsSchema, type VendorSettingsDto } from './dto/vendor-settings.schema.js';
import { VendorSettingsService } from './vendor-settings.service.js';

/** The vendor portal's Settings page. The password is changed through /auth/password. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/settings')
export class VendorSettingsController {
  constructor(private readonly settings: VendorSettingsService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.settings.get(user);
  }

  @Put()
  save(@CurrentUser() user: AuthUser, @Body({ schema: vendorSettingsSchema }) body: VendorSettingsDto) {
    return this.settings.save(user, body);
  }
}
