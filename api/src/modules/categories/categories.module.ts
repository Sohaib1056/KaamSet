import { Module } from '@nestjs/common';
import { CategoriesAdminController } from './categories.admin.controller.js';
import { CategoriesAdminService } from './categories-admin.service.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesVendorController } from './categories.vendor.controller.js';
import { CategoriesService } from './categories.service.js';

@Module({
  controllers: [CategoriesController, CategoriesAdminController, CategoriesVendorController],
  providers: [CategoriesService, CategoriesAdminService],
})
export class CategoriesModule {}
