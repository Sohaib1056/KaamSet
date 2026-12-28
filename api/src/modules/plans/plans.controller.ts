import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { planRequestSchema, type PlanRequestDto } from './dto/plan-request.schema.js';
import { PlansService } from './plans.service.js';

/** The vendor portal's "Plan": the current plan, and asking for an upgrade or a boost. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/plan')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Get()
  overview(@CurrentUser() user: AuthUser) {
    return this.plans.overview(user);
  }

  @Post('requests')
  request(@CurrentUser() user: AuthUser, @Body({ schema: planRequestSchema }) body: PlanRequestDto) {
    return this.plans.request(user, body);
  }
}
