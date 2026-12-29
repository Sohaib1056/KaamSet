import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LogMailTransport, MailModule as NestMailModule, SmtpTransport } from '@nestjs/mail';
import type { Env } from '../../config/env.js';
import { BrevoTransport } from './brevo.transport.js';

/**
 * Email through Brevo's HTTPS API (BREVO_API_KEY) or any SMTP service (SMTP_URL), from MAIL_FROM.
 * Brevo goes first: hosts such as Railway block SMTP ports. Without either, development prints
 * each email to the log; production refuses to start, so reset codes never end up in its logs.
 * Inject `Mailer` from '@nestjs/mail' to send.
 */
@Module({
  imports: [
    NestMailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const brevoKey = config.get('BREVO_API_KEY', { infer: true });
        const url = config.get('SMTP_URL', { infer: true });
        if (!brevoKey && !url && config.get('NODE_ENV', { infer: true }) === 'production') {
          throw new Error('Neither BREVO_API_KEY nor SMTP_URL is set: emails (password reset codes) cannot be sent.');
        }
        return {
          transport: brevoKey
            ? new BrevoTransport(brevoKey)
            : url
              ? new SmtpTransport({ url, pool: true })
              : new LogMailTransport(),
          from: config.get('MAIL_FROM', { infer: true }),
        };
      },
    }),
  ],
})
export class MailModule {}
