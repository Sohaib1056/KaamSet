import { z } from 'zod';

/** An optional value where an empty line in .env (KEY=) counts as not set. */
const optional = z.string().trim().optional().transform((v) => v || undefined);

/** Every environment variable the API reads. A missing or wrong value stops the app at startup. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** The database host's SSL certificate (PEM), e.g. Supabase's, so the API checks it is talking to the real database. */
  DATABASE_CA: optional,
  /** How many proxies sit in front of the API (Caddy: 1; Vercel + Railway: 2), so rate limits see the visitor's address. 0 in development. */
  TRUST_PROXY: z.coerce.number().int().min(0).max(3).default(0),
  /**
   * A long random secret shared with the website (Vercel). When set, the API answers only requests that carry it,
   * so it cannot be called directly from the internet. Empty on the one-server Docker setup.
   */
  PROXY_SECRET: optional.pipe(z.string().min(32, 'PROXY_SECRET must be at least 32 characters.').optional()),
  /** The website's address, allowed by CORS. Comma-separated for more than one. */
  WEB_ORIGIN: z.string().min(1).default('http://localhost:3000'),

  // Files. Without R2 keys they are kept in STORAGE_DIR on this computer (development only).
  STORAGE_DIR: z.string().min(1).default('storage'),
  /** Where photos are served from: the API's own /files/photos route, or the R2 public bucket's address. */
  PHOTOS_PUBLIC_URL: z.string().min(1).default('/api/v1/files/photos'),
  R2_ACCOUNT_ID: optional,
  R2_ACCESS_KEY_ID: optional,
  R2_SECRET_ACCESS_KEY: optional,
  R2_PHOTOS_BUCKET: z.string().min(1).default('kaamset-photos'),
  R2_PRIVATE_BUCKET: z.string().min(1).default('kaamset-private'),

  // Email: BREVO_API_KEY (Brevo over HTTPS, for hosts that block SMTP such as Railway) or SMTP_URL
  // (smtp://user:password@host:587). Production needs one; without either, emails go to the log.
  BREVO_API_KEY: optional,
  SMTP_URL: optional.pipe(z.url({ protocol: /^smtps?$/ }).optional()),
  MAIL_FROM: z.string().min(3).default('KaamSet <no-reply@kaamset.pk>'),
  /** Where Contact Us messages go. */
  SUPPORT_EMAIL: z.email().default('support@kaamset.pk'),

  /** Sentry error reports: off when empty. */
  SENTRY_DSN: optional.pipe(z.url().optional()),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  ');
    throw new Error(`Invalid environment variables:\n  ${problems}`);
  }
  return result.data;
}
