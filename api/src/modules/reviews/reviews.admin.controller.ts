import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { uuidParam } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { hideSchema, type HideDto } from './dto/review-admin.schema.js';
import { ReviewsAdminService } from './reviews-admin.service.js';

@ApiTags('admin')
@Can(AdminPolicy, 'support')
@Controller('admin/reviews')
export class ReviewsAdminController {
  constructor(private readonly reviews: ReviewsAdminService) {}

  @Get()
  list() {
    return this.reviews.list();
  }

  @Post(':id/hide')
  @HttpCode(204)
  hide(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: hideSchema }) body: HideDto) {
    return this.reviews.hide(admin, id, body);
  }

  @Post(':id/keep')
  @HttpCode(204)
  keep(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string) {
    return this.reviews.keep(admin, id);
  }

  @Post(':id/show')
  @HttpCode(204)
  show(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string) {
    return this.reviews.show(admin, id);
  }
}
