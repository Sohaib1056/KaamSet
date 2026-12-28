import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { serviceIdSchema, serviceSchema, type ServiceDto } from './dto/service.schema.js';
import { ServicesService } from './services.service.js';

/** The vendor portal's "My services". */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.services.list(user);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', { schema: serviceIdSchema }) id: string) {
    return this.services.get(user, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: serviceSchema }) body: ServiceDto) {
    return this.services.create(user, body);
  }

  @Put(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', { schema: serviceIdSchema }) id: string, @Body({ schema: serviceSchema }) body: ServiceDto) {
    return this.services.update(user, id, body);
  }

  @Post(':id/pause')
  @HttpCode(200)
  pause(@CurrentUser() user: AuthUser, @Param('id', { schema: serviceIdSchema }) id: string) {
    return this.services.pause(user, id);
  }

  @Post(':id/resume')
  @HttpCode(200)
  resume(@CurrentUser() user: AuthUser, @Param('id', { schema: serviceIdSchema }) id: string) {
    return this.services.resume(user, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: serviceIdSchema }) id: string) {
    return this.services.remove(user, id);
  }
}
