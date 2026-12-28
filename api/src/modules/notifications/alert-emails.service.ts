import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import type { NoticeKind, Prisma, Role } from '../../generated/prisma/client.js';
import type { Env } from '../../config/env.js';
import { PrismaService } from '../../database/prisma.service.js';

export type AlertNotice = { kind: NoticeKind; title: string; text: string; link?: string | null };

/** Which switch in user_settings turns each kind off. Kinds left out (plan, check, alert) always go: they are about the account. */
const switchFor: Partial<Record<NoticeKind, 'alertRequests' | 'alertMessages' | 'alertNearbyJobs' | 'alertReviews'>> = {
  booking: 'alertRequests',
  message: 'alertMessages',
  offer: 'alertNearbyJobs',
  review: 'alertReviews',
};

/** Where each kind of user turns their alerts on or off. */
const settingsPage: Record<Role, string> = { customer: '/dashboard/profile', vendor: '/vendor/settings', admin: '/admin/settings' };

/**
 * Email alerts: the same notice as the bell, emailed to users who left that alert on.
 * Never throws: a failed email cannot fail the change it reports.
 */
@Injectable()
export class AlertEmailsService {
  private readonly logger = new Logger(AlertEmailsService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async send(userIds: string[], notice: AlertNotice) {
    try {
      const key = switchFor[notice.kind];
      const where: Prisma.UserWhereInput = { id: { in: userIds }, status: 'active' };
      if (key) where.OR = [{ settings: { is: null } }, { settings: { is: { [key]: true } } }];
      const users = await this.db.user.findMany({ where, select: { name: true, email: true, role: true } });
      const site = this.config.get('WEB_ORIGIN', { infer: true });
      for (const u of users) {
        await this.mailer
          .send({
            to: u.email,
            subject: `${notice.title} | KaamSet`,
            text: [
              `Hi ${u.name.split(' ')[0]},`,
              '',
              notice.text,
              ...(notice.link ? ['', `Open it: ${site}${notice.link}`] : []),
              '',
              key ? `To stop these emails, turn this alert off: ${site}${settingsPage[u.role]}` : 'This is about your account, so it is always sent.',
            ].join('\n'),
          })
          .catch((e: unknown) => this.logger.error(`Could not email "${notice.title}"`, e instanceof Error ? e.stack : String(e)));
      }
    } catch (e) {
      this.logger.error(`Could not send the email alert "${notice.title}"`, e instanceof Error ? e.stack : String(e));
    }
  }
}
