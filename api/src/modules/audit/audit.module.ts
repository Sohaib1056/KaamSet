import { Global, Module } from '@nestjs/common';
import { AdminPolicy } from './admin.policy.js';
import { AuditService } from './audit.service.js';

/** The audit log and the admin role checks, used by every module's admin routes. */
@Global()
@Module({
  providers: [AuditService, AdminPolicy],
  exports: [AuditService, AdminPolicy],
})
export class AuditModule {}
