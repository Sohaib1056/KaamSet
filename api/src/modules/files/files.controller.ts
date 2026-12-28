import { Controller, Get, HttpCode, NotFoundException, Param, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectDisk, LocalDisk, serveFile, StorageDisk, uploadToDisk, type StoredUpload } from '@nestjs/storage';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { RolePolicy } from '../../common/policies/role.policy.js';
import type { Env } from '../../config/env.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import { detectVideo, keyFor, MAX_VIDEO, PHOTO_CACHE, PHOTO_TYPES, VIDEO_TYPES } from './upload-rules.js';
import { FilesService } from './files.service.js';

@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(
    @InjectDisk('photos') private readonly photos: StorageDisk,
    private readonly links: PhotoLinks,
    private readonly files: FilesService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * A customer or vendor uploads one photo (JPEG, PNG or WebP, up to 5 MB) or video (MP4 or WebM, up to 50 MB)
   * as the form field `file`, then uses the returned key on a profile, service, portfolio, quote request or job post.
   */
  @Post()
  @Can(RolePolicy, 'member')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: uploadToDisk({ disk: 'photos', contentTypes: [...PHOTO_TYPES, ...VIDEO_TYPES], detectContentType: detectVideo, cacheControl: PHOTO_CACHE, key: keyFor }),
      limits: { fileSize: MAX_VIDEO, files: 1 },
    }),
  )
  async upload(@UploadedFile() file: StoredUpload | undefined) {
    const stored = await this.files.checkUpload(file);
    return { key: stored.key, url: this.links.url(stored.key), kind: stored.kind };
  }

  /**
   * Photos through the API: those kept on this computer, and in development also those on R2.
   * In production with R2 they come straight from the public bucket (PHOTOS_PUBLIC_URL).
   */
  @Public()
  @Get('photos/*key')
  @HttpCode(200)
  photo(@Param('key') key: string[], @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const viaApi = this.photos instanceof LocalDisk || this.config.get('NODE_ENV', { infer: true }) !== 'production';
    if (!viaApi) throw new NotFoundException();
    return serveFile(this.photos, key.join('/'), { req, res, disposition: 'inline', cacheControl: PHOTO_CACHE });
  }
}
