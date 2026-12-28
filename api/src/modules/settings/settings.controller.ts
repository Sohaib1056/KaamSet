import { Controller, Get, Header } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service.js';

/** What the public website shows from the admin's settings: contact details and plan prices. */
@ApiTags('public')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  async site() {
    const { contact, prices } = await this.settings.get();
    return { contact, prices };
  }
}
