import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { LocationsModule } from '../locations/locations.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { JobBoardService } from './job-board.service.js';
import { JobBoardController, JobPostsController } from './job-posts.controller.js';
import { JobPostsService } from './job-posts.service.js';

@Module({
  imports: [FilesModule, LocationsModule, NotificationsModule],
  controllers: [JobPostsController, JobBoardController],
  providers: [JobPostsService, JobBoardService],
})
export class JobPostsModule {}
