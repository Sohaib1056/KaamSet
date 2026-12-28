import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { uuidParam } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { AuditService } from '../audit/audit.service.js';
import { settingsSchema, teamMemberSchema, type SettingsDto, type TeamMemberDto } from './dto/settings.schema.js';
import { SettingsService } from './settings.service.js';

/** Settings and team are for owners; every admin may read who they are. */
@ApiTags('admin')
@Controller('admin')
export class SettingsAdminController {
  constructor(
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
  ) {}

  @Get('me')
  @Can(AdminPolicy, 'any')
  me(@CurrentUser() user: AuthUser) {
    return this.settings.me(user);
  }

  @Get('settings')
  @Can(AdminPolicy, 'owner')
  get() {
    return this.settings.get();
  }

  @Put('settings')
  @Can(AdminPolicy, 'owner')
  save(@CurrentUser() admin: AuthUser, @Body({ schema: settingsSchema }) body: SettingsDto) {
    return this.settings.save(admin, body);
  }

  @Get('team')
  @Can(AdminPolicy, 'owner')
  team(@CurrentUser() admin: AuthUser) {
    return this.settings.team(admin);
  }

  @Post('team')
  @Can(AdminPolicy, 'owner')
  add(@CurrentUser() admin: AuthUser, @Body({ schema: teamMemberSchema }) body: TeamMemberDto) {
    return this.settings.addMember(admin, body);
  }

  @Delete('team/:id')
  @Can(AdminPolicy, 'owner')
  remove(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string) {
    return this.settings.removeMember(admin, id);
  }

  /** The latest admin actions. */
  @Get('audit')
  @Can(AdminPolicy, 'owner')
  latest() {
    return this.audit.latest();
  }
}
