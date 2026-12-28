import { BadRequestException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import type { AuthUser } from '../auth/auth.types.js';
import { MAX_PHOTO, ownFolder, VIDEO_TYPES } from './upload-rules.js';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(@InjectDisk('photos') private readonly photos: StorageDisk) {}

  /** Checks a stored upload: present, and a photo within its own (smaller) limit. */
  async checkUpload(file: StoredUpload | undefined) {
    if (!file) throw new BadRequestException('Choose a photo or video to upload.');
    const kind = VIDEO_TYPES.includes(file.contentType) ? ('video' as const) : ('photo' as const);
    if (kind === 'photo' && file.size > MAX_PHOTO) {
      await this.photos.delete(file.key);
      throw new HttpException('This photo is too big. Choose one under 5 MB.', HttpStatus.PAYLOAD_TOO_LARGE);
    }
    return { key: file.key, kind };
  }

  /**
   * Photo keys someone sends with a form must be their own uploads that still exist.
   * `keep` are keys already saved on the record (sample photos included), which may stay as they are.
   */
  async assertOwn(user: Pick<AuthUser, 'id' | 'role'>, keys: string[], field: string, keep: readonly string[] = []) {
    for (const key of keys) {
      if (keep.includes(key)) continue;
      if (!key.startsWith(ownFolder(user)) || !(await this.photos.exists(key))) {
        throw new BadRequestException([`${field}: Upload this photo again.`]);
      }
    }
  }

  /** Deletes uploads that are no longer used. Sample photos and other people's files are left alone. */
  async discard(user: Pick<AuthUser, 'id' | 'role'>, keys: (string | null | undefined)[]) {
    const own = keys.filter((k): k is string => !!k && k.startsWith(ownFolder(user)));
    if (!own.length) return;
    // A file left behind is harmless, so a failed delete never fails the request.
    // Logged, so a photo that goes missing can be traced to the request that removed it.
    this.logger.log(`Deleting ${own.join(', ')}`);
    await this.photos.delete(own).catch((error: unknown) => this.logger.warn(`Could not delete ${own.join(', ')}: ${String(error)}`));
  }
}
