import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { publicNumber } from '../../common/schemas.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { CashAdminService } from './cash-admin.service.js';

/** Money records: owner only. */
@ApiTags('admin')
@Can(AdminPolicy, 'owner')
@Controller('admin/cash')
export class CashAdminController {
  constructor(private readonly cash: CashAdminService) {}

  @Get()
  list() {
    return this.cash.list();
  }

  @Post(':number/remind')
  @HttpCode(204)
  remind(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.cash.remind(admin, number);
  }
}
