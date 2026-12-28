import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.js';
import { PrismaModule } from './database/prisma.module.js';
import { MailModule } from './integrations/mail/mail.module.js';
import { FileStorageModule } from './integrations/storage/storage.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { SentryModule } from '@sentry/nestjs/setup';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { ChatModule } from './modules/chat/chat.module.js';
import { ContactModule } from './modules/contact/contact.module.js';
import { CashRecordsModule } from './modules/cash-records/cash-records.module.js';
import { ComplaintsModule } from './modules/complaints/complaints.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { FilesModule } from './modules/files/files.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { JobPostsModule } from './modules/job-posts/job-posts.module.js';
import { LocationsModule } from './modules/locations/locations.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PlansModule } from './modules/plans/plans.module.js';
import { PortfolioModule } from './modules/portfolio/portfolio.module.js';
import { QuotesModule } from './modules/quotes/quotes.module.js';
import { RemindersModule } from './modules/reminders/reminders.module.js';
import { SavedModule } from './modules/saved/saved.module.js';
import { ServicesModule } from './modules/services/services.module.js';
import { VendorsModule } from './modules/vendors/vendors.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    SentryModule.forRoot(),
    ScheduleModule.forRoot(),
    PrismaModule,
    MailModule,
    FileStorageModule,
    AuthModule,
    AuditModule,
    HealthModule,
    LocationsModule,
    CategoriesModule,
    VendorsModule,
    FilesModule,
    ServicesModule,
    PortfolioModule,
    VerificationModule,
    PlansModule,
    BookingsModule,
    QuotesModule,
    JobPostsModule,
    SavedModule,
    NotificationsModule,
    ChatModule,
    ContactModule,
    ReviewsModule,
    CashRecordsModule,
    ComplaintsModule,
    RemindersModule,
    CustomersModule,
    ReportsModule,
    SettingsModule,
  ],
})
export class AppModule {}
