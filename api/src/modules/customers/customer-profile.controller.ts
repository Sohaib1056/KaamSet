import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CustomerProfileService } from './customer-profile.service.js';
import { customerProfileSchema, type CustomerProfileDto } from './dto/customer-profile.schema.js';

/** The customer dashboard's My Profile page. */
@ApiTags('customer')
@Can(RolePolicy, 'customer')
@Controller('customer/profile')
export class CustomerProfileController {
  constructor(private readonly profile: CustomerProfileService) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.profile.get(user);
  }

  @Put()
  save(@CurrentUser() user: AuthUser, @Body({ schema: customerProfileSchema }) body: CustomerProfileDto) {
    return this.profile.save(user, body);
  }
}
