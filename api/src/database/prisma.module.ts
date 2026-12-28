import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** Global on purpose: every feature module needs the same database client. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
