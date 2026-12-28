import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { adminReasonSchema, uuidParam, type AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { setPlanSchema, type SetPlanDto } from './dto/vendor-admin.schema.js';
import { VendorsAdminService } from './vendors-admin.service.js';

@ApiTags('admin')
@Can(AdminPolicy, 'support')
@Controller('admin/vendors')
export class VendorsAdminController {
  constructor(private readonly vendors: VendorsAdminService) {}

  @Get()
  list() {
    return this.vendors.list();
  }

  @Get(':id')
  get(@Param('id', { schema: uuidParam }) id: string) {
    return this.vendors.get(id);
  }

  @Post(':id/suspend')
  @HttpCode(200)
  suspend(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: adminReasonSchema }) body: AdminReasonDto) {
    return this.vendors.suspend(admin, id, body);
  }

  @Post(':id/restore')
  @HttpCode(200)
  restore(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string) {
    return this.vendors.restore(admin, id);
  }

  /** Plans and money: owner only. */
  @Post(':id/plan')
  @HttpCode(200)
  @Can(AdminPolicy, 'owner')
  plan(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: setPlanSchema }) body: SetPlanDto) {
    return this.vendors.setPlan(admin, id, body);
  }
}
