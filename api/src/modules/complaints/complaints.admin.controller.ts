import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { publicNumber } from '../../common/schemas.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { ComplaintsAdminService } from './complaints-admin.service.js';
import { complaintNoteSchema, resolveSchema, type ComplaintNoteDto, type ResolveDto } from './dto/complaint-admin.schema.js';

/** Complaints are addressed by their number: R-51 is /admin/complaints/51. */
@ApiTags('admin')
@Can(AdminPolicy, 'support')
@Controller('admin/complaints')
export class ComplaintsAdminController {
  constructor(private readonly complaints: ComplaintsAdminService) {}

  @Get()
  list() {
    return this.complaints.list();
  }

  @Post(':number/review')
  review(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.complaints.review(admin, number);
  }

  @Post(':number/notes')
  note(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: complaintNoteSchema }) body: ComplaintNoteDto) {
    return this.complaints.note(admin, number, body);
  }

  @Post(':number/resolve')
  resolve(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: resolveSchema }) body: ResolveDto) {
    return this.complaints.resolve(admin, number, body);
  }

  @Post(':number/reopen')
  reopen(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.complaints.reopen(admin, number);
  }
}
