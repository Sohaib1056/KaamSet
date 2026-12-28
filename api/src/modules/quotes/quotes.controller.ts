import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import { publicNumber, reasonSchema, type ReasonDto } from '../../common/schemas.js';
import type { AuthUser } from '../auth/auth.types.js';
import { quoteReplySchema, quoteRequestSchema, type QuoteReplyDto, type QuoteRequestDto } from './dto/quote.schema.js';
import { QuotesService } from './quotes.service.js';

/** The customer's quote requests. */
@ApiTags('quotes')
@Can(RolePolicy, 'customer')
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotes: QuotesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.quotes.list(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: quoteRequestSchema }) body: QuoteRequestDto) {
    return this.quotes.create(user, body);
  }
}

/** Quote requests a vendor has received. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/quotes')
export class VendorQuotesController {
  constructor(private readonly quotes: QuotesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.quotes.inbox(user);
  }

  @Post(':number/reply')
  @HttpCode(200)
  reply(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: quoteReplySchema }) body: QuoteReplyDto) {
    return this.quotes.reply(user, number, body);
  }

  @Post(':number/decline')
  @HttpCode(200)
  decline(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: reasonSchema }) body: ReasonDto) {
    return this.quotes.decline(user, number, body);
  }
}
