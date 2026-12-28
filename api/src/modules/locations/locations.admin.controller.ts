import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiTags } from '@nestjs/swagger';
import { uuidParam } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AdminPolicy } from '../audit/admin.policy.js';
import {
  areaCreateSchema,
  areaUpdateSchema,
  cityNameSchema,
  cityStateSchema,
  type AreaCreateDto,
  type AreaUpdateDto,
  type CityNameDto,
  type CityStateDto,
} from './dto/location-admin.schema.js';
import { LocationsAdminService } from './locations-admin.service.js';

@ApiTags('admin')
@Can(AdminPolicy, 'owner')
@Controller('admin')
export class LocationsAdminController {
  constructor(private readonly locations: LocationsAdminService) {}

  @Get('cities')
  cities() {
    return this.locations.cities();
  }

  @Post('cities')
  addCity(@CurrentUser() admin: AuthUser, @Body({ schema: cityNameSchema }) body: CityNameDto) {
    return this.locations.addCity(admin, body);
  }

  @Patch('cities/:id')
  setState(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: cityStateSchema }) body: CityStateDto) {
    return this.locations.setState(admin, id, body);
  }

  @Post('cities/:id/areas')
  addArea(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: areaCreateSchema }) body: AreaCreateDto) {
    return this.locations.addArea(admin, id, body);
  }

  @Patch('areas/:id')
  updateArea(@CurrentUser() admin: AuthUser, @Param('id', { schema: uuidParam }) id: string, @Body({ schema: areaUpdateSchema }) body: AreaUpdateDto) {
    return this.locations.updateArea(admin, id, body);
  }
}
