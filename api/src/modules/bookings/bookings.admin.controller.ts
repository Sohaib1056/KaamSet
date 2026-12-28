import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { publicNumber } from '../../common/schemas.js';
import { adminReasonSchema, type AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { BookingsAdminService } from './bookings-admin.service.js';
import { remindSchema, type RemindDto } from './dto/booking-admin.schema.js';

@ApiTags('admin')
@Can(AdminPolicy, 'support')
@Controller('admin/bookings')
export class BookingsAdminController {
  constructor(private readonly bookings: BookingsAdminService) {}

  @Get()
  list() {
    return this.bookings.list();
  }

  @Post(':number/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: adminReasonSchema }) body: AdminReasonDto) {
    return this.bookings.cancel(admin, number, body);
  }

  @Post(':number/remind')
  @HttpCode(200)
  remind(@CurrentUser() admin: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: remindSchema }) body: RemindDto) {
    return this.bookings.remind(admin, number, body);
  }
}
