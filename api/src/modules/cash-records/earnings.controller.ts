import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { EarningsService } from './earnings.service.js';

@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/earnings')
export class EarningsController {
  constructor(private readonly earnings: EarningsService) {}

  /** Cash records from the last 30 days, newest first. */
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.earnings.list(user);
  }
}
