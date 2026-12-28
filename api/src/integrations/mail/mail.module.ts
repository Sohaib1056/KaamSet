import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LogMailTransport, MailModule as NestMailModule, SmtpTransport } from '@nestjs/mail';
import type { Env } from '../../config/env.js';

/**
 * Email through any SMTP service (Brevo, Resend, Zoho, ...): set SMTP_URL and MAIL_FROM.
 * Without SMTP_URL, development prints each email to the log. Production refuses to start
 * without it, so reset codes never end up in production logs.
 * Inject `Mailer` from '@nestjs/mail' to send.
 */
@Module({
  imports: [
    NestMailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const url = config.get('SMTP_URL', { infer: true });
        if (!url && config.get('NODE_ENV', { infer: true }) === 'production') {
          throw new Error('SMTP_URL is not set: emails (password reset codes) cannot be sent.');
        }
        return {
          transport: url ? new SmtpTransport({ url, pool: true }) : new LogMailTransport(),
          from: config.get('MAIL_FROM', { infer: true }),
        };
      },
    }),
  ],
})
export class MailModule {}
