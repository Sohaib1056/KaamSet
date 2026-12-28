import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { publicNumber, reasonSchema, type ReasonDto } from '../../common/schemas.js';
import { cashSchema, priceSchema, type CashDto, type PriceDto } from './dto/booking.schema.js';
import { VendorBookingsService } from './vendor-bookings.service.js';

/** The vendor portal's booking requests and jobs. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/bookings')
export class VendorBookingsController {
  constructor(private readonly bookings: VendorBookingsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.bookings.list(user);
  }

  @Get(':number')
  get(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.bookings.get(user, number);
  }

  @Post(':number/accept')
  @HttpCode(200)
  accept(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.bookings.accept(user, number);
  }

  @Post(':number/decline')
  @HttpCode(200)
  decline(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: reasonSchema }) body: ReasonDto) {
    return this.bookings.decline(user, number, body);
  }

  @Post(':number/start')
  @HttpCode(200)
  start(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.bookings.start(user, number);
  }

  @Post(':number/price')
  @HttpCode(200)
  price(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: priceSchema }) body: PriceDto) {
    return this.bookings.price(user, number, body);
  }

  @Post(':number/complete')
  @HttpCode(200)
  complete(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: cashSchema }) body: CashDto) {
    return this.bookings.complete(user, number, body);
  }

  @Post(':number/cash')
  @HttpCode(200)
  cash(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: cashSchema }) body: CashDto) {
    return this.bookings.cash(user, number, body);
  }

  @Post(':number/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: reasonSchema }) body: ReasonDto) {
    return this.bookings.cancel(user, number, body);
  }
}
