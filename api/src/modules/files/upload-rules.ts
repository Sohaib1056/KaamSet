import { randomUUID } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import type { UploadFileInfo } from '@nestjs/storage';
import type { AuthUser } from '../auth/auth.types.js';

export const MB = 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm'];
export const DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
export const MAX_PHOTO = 5 * MB;
export const MAX_VIDEO = 50 * MB;
export const MAX_DOCUMENT = 8 * MB;

/** Photos never change at their key (a new photo gets a new key), so browsers may keep them. */
export const PHOTO_CACHE = 'public, max-age=31536000, immutable';

/** MP4 and WebM by their first bytes; storage already knows the image types. */
export function detectVideo(bytes: Buffer): string | undefined {
  if (bytes.length >= 12 && bytes.toString('latin1', 4, 8) === 'ftyp') return 'video/mp4';
  if (bytes.length >= 4 && bytes.readUInt32BE(0) === 0x1a45dfa3) return 'video/webm';
  return undefined;
}

/** Every file a person uploads lives under their own folder: `vendors/<user id>/<random>.jpg` or `customers/...`. */
export function ownFolder(user: Pick<AuthUser, 'id' | 'role'>) {
  return `${user.role === 'customer' ? 'customers' : 'vendors'}/${user.id}/`;
}

export function keyFor(file: UploadFileInfo, req: { user?: AuthUser | null }) {
  if (!req.user) throw new UnauthorizedException();
  const extension = file.extension.replace(/^\./, '');
  return `${ownFolder(req.user)}${randomUUID()}${extension ? `.${extension}` : ''}`;
}
