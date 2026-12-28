import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { BookingsService } from './bookings.service.js';
import { publicNumber, reasonSchema, type ReasonDto } from '../../common/schemas.js';
import { createBookingSchema, type CreateBookingDto } from './dto/booking.schema.js';

/** The customer portal's bookings. */
@ApiTags('bookings')
@Can(RolePolicy, 'customer')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.bookings.list(user);
  }

  @Get(':number')
  get(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.bookings.get(user, number);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createBookingSchema }) body: CreateBookingDto) {
    return this.bookings.create(user, body);
  }

  @Post(':number/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: reasonSchema }) body: ReasonDto) {
    return this.bookings.cancel(user, number, body);
  }
}
