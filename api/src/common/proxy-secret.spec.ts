import type { IncomingMessage } from 'node:http';
import { describe, expect, it } from 'vitest';
import { poolConfig } from '../database/prisma.service.js';
import { fromWebsite } from './proxy-secret.js';

const req = (headers: Record<string, string>) => ({ headers }) as unknown as IncomingMessage;
const secret = 'a'.repeat(40);

describe('fromWebsite', () => {
  it('lets everything through when no secret is set', () => {
    expect(fromWebsite(req({}), undefined)).toBe(true);
  });

  it('takes only the right secret', () => {
    expect(fromWebsite(req({ 'x-kaamset-proxy': secret }), secret)).toBe(true);
    expect(fromWebsite(req({}), secret)).toBe(false);
    expect(fromWebsite(req({ 'x-kaamset-proxy': 'a'.repeat(39) + 'b' }), secret)).toBe(false);
    expect(fromWebsite(req({ 'x-kaamset-proxy': 'short' }), secret)).toBe(false);
  });
});

describe('poolConfig', () => {
  it('keeps a local address as it is', () => {
    expect(poolConfig('postgresql://u:p@localhost:5432/db')).toEqual({ connectionString: 'postgresql://u:p@localhost:5432/db' });
  });

  it('turns sslmode into an encrypted connection, checked when a certificate is given', () => {
    const url = 'postgresql://u:p@pooler.example.com:5432/postgres?sslmode=require';
    expect(poolConfig(url)).toEqual({ connectionString: 'postgresql://u:p@pooler.example.com:5432/postgres', ssl: { rejectUnauthorized: false } });
    expect(poolConfig(url, 'CERT')).toMatchObject({ ssl: { ca: 'CERT', rejectUnauthorized: true } });
  });
});
