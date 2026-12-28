import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { complaintSchema, type ComplaintDto } from './dto/complaint.schema.js';
import { ComplaintsService } from './complaints.service.js';

/** "Report a problem" from a booking, for customers and vendors. */
@ApiTags('complaints')
@Can(RolePolicy, 'member')
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.complaints.list(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: complaintSchema }) body: ComplaintDto) {
    return this.complaints.create(user, body);
  }
}
