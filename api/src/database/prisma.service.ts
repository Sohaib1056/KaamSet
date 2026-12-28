import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { PoolConfig } from 'pg';
import { PrismaClient } from '../generated/prisma/client.js';
import type { Env } from '../config/env.js';

/**
 * Connection settings. A hosted database (Supabase) asks for SSL with ?sslmode=require: the connection is then
 * encrypted, and checked against DATABASE_CA (the host's certificate) when that is set.
 */
export function poolConfig(url: string, ca?: string): PoolConfig {
  const u = new URL(url);
  if (!u.searchParams.has('sslmode') && !ca) return { connectionString: url };
  // pg lets the address's sslmode override the ssl option, so it is taken out and set here instead.
  u.searchParams.delete('sslmode');
  return { connectionString: u.toString(), ssl: ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false } };
}

/** The one database client for the whole API. It connects on the first query. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService<Env, true>) {
    super({ adapter: new PrismaPg(poolConfig(config.get('DATABASE_URL', { infer: true }), config.get('DATABASE_CA', { infer: true }))) });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
