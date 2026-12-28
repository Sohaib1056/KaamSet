import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import { publicNumber } from '../../common/schemas.js';
import type { AuthUser } from '../auth/auth.types.js';
import { jobPostSchema, offerIdSchema, offerSchema, type JobPostDto, type OfferDto } from './dto/job-post.schema.js';
import { JobBoardService } from './job-board.service.js';
import { JobPostsService } from './job-posts.service.js';

/** The customer's job posts and the offers on them. */
@ApiTags('job-posts')
@Can(RolePolicy, 'customer')
@Controller('job-posts')
export class JobPostsController {
  constructor(private readonly posts: JobPostsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.posts.list(user);
  }

  @Get(':number')
  get(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.posts.get(user, number);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: jobPostSchema }) body: JobPostDto) {
    return this.posts.create(user, body);
  }

  @Post(':number/close')
  @HttpCode(200)
  close(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number) {
    return this.posts.close(user, number);
  }

  @Post(':number/offers/:offerId/accept')
  @HttpCode(200)
  accept(
    @CurrentUser() user: AuthUser,
    @Param('number', { schema: publicNumber }) number: number,
    @Param('offerId', { schema: offerIdSchema }) offerId: string,
  ) {
    return this.posts.accept(user, number, offerId);
  }
}

/** Open jobs for vendors, and their offers. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/job-board')
export class JobBoardController {
  constructor(private readonly board: JobBoardService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.board.board(user);
  }

  @Post(':number/offer')
  offer(@CurrentUser() user: AuthUser, @Param('number', { schema: publicNumber }) number: number, @Body({ schema: offerSchema }) body: OfferDto) {
    return this.board.offer(user, number, body);
  }
}
