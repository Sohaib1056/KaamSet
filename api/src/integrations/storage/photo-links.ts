import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';

/** Turns a stored photo key into the address the website shows. */
@Injectable()
export class PhotoLinks {
  private readonly base: string;

  constructor(config: ConfigService<Env, true>) {
    this.base = config.get('PHOTOS_PUBLIC_URL', { infer: true }).replace(/\/+$/, '');
  }

  url(key: string): string;
  url(key: string | null): string | null;
  url(key: string | null) {
    if (!key) return null;
    // Sample data: a site image ("/images/x.jpg") or a stock photo id, both shown as they are.
    if (key.startsWith('/') || !key.includes('/')) return key;
    return `${this.base}/${key.split('/').map(encodeURIComponent).join('/')}`;
  }
}
