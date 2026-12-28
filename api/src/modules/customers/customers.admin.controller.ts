import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { adminReasonSchema, uuidParam, type AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { CustomersAdminService } from './customers-admin.service.js';

@ApiTags('admin')
@Can(AdminPolicy, 'support')
@Controller('admin/customers')
export class CustomersAdminController {
  constructor(private readonly customers: CustomersAdminService) {}

  @Get()
  list() {
    return this.customers.list();
  }

  @Get(':id')
  get(@Param('id', { schema: uuidParam }) id: string) {
    return this.customers.get(id);
  }

  @Post(':id/block')
  @HttpCode(200)
  block(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: adminReasonSchema }) body: AdminReasonDto) {
    return this.customers.block(admin, id, body);
  }

  @Post(':id/unblock')
  @HttpCode(200)
  unblock(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string) {
    return this.customers.unblock(admin, id);
  }
}
