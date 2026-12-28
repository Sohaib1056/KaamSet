import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalDisk, S3Disk, StorageModule } from '@nestjs/storage';
import { resolve } from 'node:path';
import type { Env } from '../../config/env.js';
import { PhotoLinks } from './photo-links.js';

/**
 * Two disks: `photos` (profile photos, service and work photos, shown to everyone) and
 * `private` (verification documents, seen only by our team).
 * With R2 keys they are the two R2 buckets; without them, folders in STORAGE_DIR (development).
 */
@Global()
@Module({
  imports: [
    StorageModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const get = <K extends keyof Env>(key: K) => config.get(key, { infer: true });
        const account = get('R2_ACCOUNT_ID');
        const accessKeyId = get('R2_ACCESS_KEY_ID');
        const secretAccessKey = get('R2_SECRET_ACCESS_KEY');

        if (account && accessKeyId && secretAccessKey) {
          const r2 = { endpoint: `https://${account}.r2.cloudflarestorage.com`, region: 'auto', credentials: { accessKeyId, secretAccessKey } };
          return {
            default: 'private',
            disks: {
              photos: new S3Disk({ ...r2, bucket: get('R2_PHOTOS_BUCKET') }),
              private: new S3Disk({ ...r2, bucket: get('R2_PRIVATE_BUCKET') }),
            },
          };
        }
        if (get('NODE_ENV') === 'production') {
          throw new Error('No file storage is set up: add the R2 keys (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).');
        }
        const root = resolve(get('STORAGE_DIR'));
        new Logger('Storage').log(`Files are kept in ${root} (no R2 keys set)`);
        return {
          default: 'private',
          disks: {
            photos: new LocalDisk({ root: `${root}/photos` }),
            private: new LocalDisk({ root: `${root}/private` }),
          },
        };
      },
    }),
  ],
  providers: [PhotoLinks],
  exports: [PhotoLinks],
})
export class FileStorageModule {}
