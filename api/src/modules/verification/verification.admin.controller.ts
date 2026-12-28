import { Body, Controller, Get, HttpCode, Param, Post, Req, Res } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { InjectDisk, serveFile, StorageDisk } from '@nestjs/storage';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { adminReasonSchema, uuidParam, type AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import { VerificationAdminService } from './verification-admin.service.js';

@ApiTags('admin')
@Can(AdminPolicy, 'checks')
@Controller('admin/verification')
export class VerificationAdminController {
  constructor(
    private readonly checks: VerificationAdminService,
    @InjectDisk('private') private readonly documents: StorageDisk,
  ) {}

  @Get()
  queue() {
    return this.checks.queue();
  }

  /** Opens a private document for an admin; never cached, never public. */
  @Get('files/:fileId')
  async file(@Param('fileId', { schema: uuidParam }) fileId: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const key = await this.checks.fileKey(fileId);
    return serveFile(this.documents, key, { req, res, disposition: 'inline', cacheControl: 'private, no-store' });
  }

  @Post(':id/approve')
  @HttpCode(204)
  approve(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string) {
    return this.checks.approve(admin, id);
  }

  @Post(':id/reject')
  @HttpCode(204)
  reject(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: adminReasonSchema }) body: AdminReasonDto) {
    return this.checks.reject(admin, id, body);
  }
}
