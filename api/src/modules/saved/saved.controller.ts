import { Controller, Delete, Get, HttpCode, Param, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { slugParamSchema } from '../vendors/dto/vendor-search.schema.js';
import { SavedService } from './saved.service.js';

/** Professionals a customer saved to find again. */
@ApiTags('saved')
@Can(RolePolicy, 'customer')
@Controller('saved')
export class SavedController {
  constructor(private readonly saved: SavedService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.saved.list(user);
  }

  @Put(':slug')
  @HttpCode(204)
  async save(@CurrentUser() user: AuthUser, @Param('slug', { schema: slugParamSchema }) slug: string) {
    await this.saved.save(user, slug);
  }

  @Delete(':slug')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('slug', { schema: slugParamSchema }) slug: string) {
    await this.saved.remove(user, slug);
  }
}
