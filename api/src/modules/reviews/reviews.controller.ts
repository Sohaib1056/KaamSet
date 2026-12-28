import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import { publicNumber } from '../../common/schemas.js';
import type { AuthUser } from '../auth/auth.types.js';
import { replySchema, reportSchema, reviewSchema, type ReplyDto, type ReportDto, type ReviewDto } from './dto/review.schema.js';
import { ReviewsService } from './reviews.service.js';

/** A customer reviews a finished booking. */
@ApiTags('bookings')
@Can(RolePolicy, 'customer')
@Controller('bookings')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post(':number/review')
  create(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: reviewSchema }) body: ReviewDto) {
    return this.reviews.create(user, number, body);
  }
}

/** The vendor portal's reviews: reply, or ask the team to check one. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/reviews')
export class VendorReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.reviews.vendorList(user);
  }

  @Post(':id/reply')
  @HttpCode(200)
  reply(@CurrentUser() user: AuthUser, @Param('id', { schema: z.uuid() }) id: string, @Body({ schema: replySchema }) body: ReplyDto) {
    return this.reviews.reply(user, id, body);
  }

  @Post(':id/report')
  @HttpCode(200)
  report(@CurrentUser() user: AuthUser, @Param('id', { schema: z.uuid() }) id: string, @Body({ schema: reportSchema }) body: ReportDto) {
    return this.reviews.report(user, id, body);
  }
}
