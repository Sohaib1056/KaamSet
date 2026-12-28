import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ReviewsAdminController } from './reviews.admin.controller.js';
import { ReviewsAdminService } from './reviews-admin.service.js';
import { ReviewsController, VendorReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [ReviewsController, VendorReviewsController, ReviewsAdminController],
  providers: [ReviewsService, ReviewsAdminService],
})
export class ReviewsModule {}
