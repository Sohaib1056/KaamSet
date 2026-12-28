import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { slug } from '../../common/schemas.js';
import { uuidParam } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { CategoriesAdminService } from './categories-admin.service.js';
import {
  categoryRequestSchema,
  categorySchema,
  categoryUpdateSchema,
  type CategoryDto,
  type CategoryRequestDto,
  type CategoryUpdateDto,
} from './dto/category-admin.schema.js';

@ApiTags('admin')
@Can(AdminPolicy, 'owner')
@Controller('admin/categories')
export class CategoriesAdminController {
  constructor(private readonly categories: CategoriesAdminService) {}

  @Get()
  list() {
    return this.categories.list();
  }

  @Post()
  create(@CurrentUser() admin: AuthUser, @Body({ schema: categorySchema }) body: CategoryDto) {
    return this.categories.create(admin, body);
  }

  @Get('requests')
  requests() {
    return this.categories.requests();
  }

  @Post('requests/:id')
  @HttpCode(204)
  closeRequest(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: categoryRequestSchema }) body: CategoryRequestDto) {
    return this.categories.closeRequest(admin, id, body);
  }

  @Patch(':slug')
  @HttpCode(204)
  update(@CurrentUser() admin: AuthUser, @Param('slug', { schema: slug }) s: string, @Body({ schema: categoryUpdateSchema }) body: CategoryUpdateDto) {
    return this.categories.update(admin, s, body);
  }
}
