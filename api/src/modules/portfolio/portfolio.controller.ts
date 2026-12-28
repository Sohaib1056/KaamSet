import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { addPortfolioSchema, editPortfolioSchema, portfolioIdSchema, type AddPortfolioDto, type EditPortfolioDto } from './dto/portfolio.schema.js';
import { PortfolioService } from './portfolio.service.js';

/** The vendor portal's "Portfolio": upload the file to POST /files first, then add its key here. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/portfolio')
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.portfolio.list(user);
  }

  @Post()
  add(@CurrentUser() user: AuthUser, @Body({ schema: addPortfolioSchema }) body: AddPortfolioDto) {
    return this.portfolio.add(user, body);
  }

  @Patch(':id')
  edit(@CurrentUser() user: AuthUser, @Param('id', { schema: portfolioIdSchema }) id: string, @Body({ schema: editPortfolioSchema }) body: EditPortfolioDto) {
    return this.portfolio.edit(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: portfolioIdSchema }) id: string) {
    return this.portfolio.remove(user, id);
  }
}
