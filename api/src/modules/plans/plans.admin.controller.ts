import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { uuidParam } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { paymentSchema, requestStateSchema, type PaymentDto, type RequestStateDto } from './dto/plan-admin.schema.js';
import { PlansAdminService } from './plans-admin.service.js';

/** Plans, boosts and the fees paid for them: owner only. */
@ApiTags('admin')
@Can(AdminPolicy, 'owner')
@Controller('admin')
export class PlansAdminController {
  constructor(private readonly plans: PlansAdminService) {}

  @Get('plan-requests')
  requests() {
    return this.plans.requests();
  }

  @Get('paid-plans')
  paid() {
    return this.plans.paid();
  }

  @Post('plan-requests/:id')
  setRequest(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: requestStateSchema }) body: RequestStateDto) {
    return this.plans.setRequest(admin, id, body);
  }

  @Get('payments')
  payments() {
    return this.plans.payments();
  }

  @Post('payments')
  addPayment(@CurrentUser() admin: AuthUser, @Body({ schema: paymentSchema }) body: PaymentDto) {
    return this.plans.addPayment(admin, body);
  }
}
