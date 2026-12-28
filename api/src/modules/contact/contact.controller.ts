import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ContactService } from './contact.service.js';
import { contactSchema, type ContactDto } from './dto/contact.schema.js';

/** The public Contact Us form. Throttled, as anyone can send it. */
@ApiTags('contact')
@Controller('contact')
@UseGuards(ThrottlerGuard)
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  @Public()
  @Post()
  @HttpCode(204)
  @Throttle({ default: { limit: 3, ttl: 10 * 60_000 } })
  async send(@Body({ schema: contactSchema }) body: ContactDto) {
    await this.contact.send(body);
  }
}
