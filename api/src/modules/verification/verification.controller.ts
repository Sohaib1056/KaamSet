import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post, Req, Res, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { FilesInterceptor } from '@nestjs/platform-express';
import { InjectDisk, serveFile, StorageDisk, uploadToDisk, type StoredUpload, type UploadFileInfo } from '@nestjs/storage';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { AuthUser } from '../auth/auth.types.js';
import { DOCUMENT_TYPES, keyFor, MAX_DOCUMENT } from '../files/upload-rules.js';
import { VerificationService, type SubmitFields } from './verification.service.js';

const MAX_FILES = 4;
const levelSchema = z.coerce.number().int().min(1).max(4);

/** Checks the level before any document is written, so a wrong address leaves nothing behind. */
function documentKey(file: UploadFileInfo, req: { params?: Record<string, string>; user?: AuthUser | null }) {
  if (!levelSchema.safeParse(req.params?.level).success) throw new BadRequestException('There is no such verification level.');
  return keyFor(file, req);
}

/** The vendor portal's "Verification". Documents go to the private store; only our team opens them. */
@ApiTags('vendor')
@Can(RolePolicy, 'vendor')
@Controller('vendor/verification')
export class VerificationController {
  constructor(
    private readonly verification: VerificationService,
    @InjectDisk('private') private readonly documents: StorageDisk,
  ) {}

  @Get()
  overview(@CurrentUser() user: AuthUser) {
    return this.verification.overview(user);
  }

  /** Opens one of the vendor's own documents again; never cached. */
  @Get('files/:fileId')
  async file(@CurrentUser() user: AuthUser, @Param('fileId', { schema: z.uuid() }) fileId: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const key = await this.verification.ownFileKey(user, fileId);
    return serveFile(this.documents, key, { req, res, disposition: 'inline', cacheControl: 'private, no-store' });
  }

  /**
   * Form fields: `files` (up to 4 photos or PDFs of up to 8 MB each), one `labels` entry per file
   * naming the document ("CNIC front"), and `note` for typed text. Level 1 needs none.
   */
  @Post(':level')
  @HttpCode(200)
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES, {
      storage: uploadToDisk({ disk: 'private', contentTypes: DOCUMENT_TYPES, key: documentKey }),
      limits: { fileSize: MAX_DOCUMENT, files: MAX_FILES },
    }),
  )
  submit(
    @CurrentUser() user: AuthUser,
    @Param('level', { schema: levelSchema }) level: number,
    @UploadedFiles() files: StoredUpload[] | undefined,
    // Checked in the service, so a bad field still deletes the documents just stored.
    @Body() fields: SubmitFields,
  ) {
    return this.verification.submit(user, level, files ?? [], fields);
  }
}
