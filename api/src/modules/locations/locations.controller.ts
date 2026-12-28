import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { LocationsService } from './locations.service.js';

@ApiTags('public')
@Public()
@Controller('cities')
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}

  @Get()
  cities() {
    return this.locations.cities();
  }
}
