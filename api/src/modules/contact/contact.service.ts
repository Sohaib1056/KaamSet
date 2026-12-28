import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import type { Env } from '../../config/env.js';
import type { ContactDto } from './dto/contact.schema.js';

/** The Contact Us form: each message is emailed to the support inbox (SUPPORT_EMAIL). */
@Injectable()
export class ContactService {
  constructor(
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async send(dto: ContactDto) {
    await this.mailer.send({
      to: this.config.get('SUPPORT_EMAIL', { infer: true }),
      subject: `Contact form: ${dto.topic} (${dto.name})`,
      text: [`Name: ${dto.name}`, `Mobile: ${dto.phone}`, `Topic: ${dto.topic}`, '', dto.message].join('\n'),
    });
  }
}
