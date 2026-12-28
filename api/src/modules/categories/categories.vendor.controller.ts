import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { RolePolicy } from '../../common/policies/role.policy.js';
import { CategoriesService } from './categories.service.js';

/** Categories for the vendor portal's forms, including new ones still hidden from customers. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/categories')
export class CategoriesVendorController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list() {
    return this.categories.forVendors();
  }
}
