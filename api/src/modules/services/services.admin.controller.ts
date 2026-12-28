import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { uuidParam } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { serviceDecisionSchema, type ServiceDecisionDto } from './dto/service-admin.schema.js';
import { ServicesAdminService } from './services-admin.service.js';

@ApiTags('admin')
@Can(AdminPolicy, 'checks')
@Controller('admin/services')
export class ServicesAdminController {
  constructor(private readonly services: ServicesAdminService) {}

  @Get()
  queue() {
    return this.services.queue();
  }

  @Post(':id/decision')
  @HttpCode(204)
  decide(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: serviceDecisionSchema }) body: ServiceDecisionDto) {
    return this.services.decide(admin, id, body);
  }
}
