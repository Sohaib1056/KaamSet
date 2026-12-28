import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { AreaCreateDto, AreaUpdateDto, CityNameDto, CityStateDto } from './dto/location-admin.schema.js';
import type { Point } from './dto/point.schema.js';

const stateLabel = { live: 'Live', coming_soon: 'Coming soon', paused: 'Paused' } as const;

/** Admin: cities KaamSet works in, and the areas customers pick. */
@Injectable()
export class LocationsAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async cities() {
    const rows = await this.db.city.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        state: true,
        areas: {
          orderBy: { name: 'asc' },
          select: { id: true, name: true, hidden: true, _count: { select: { vendors: true, residents: { where: { role: 'customer' } } } } },
        },
      },
    });
    // Which areas have a centre on the map: it is a PostGIS column, so it is read with SQL.
    const placed = new Set((await this.db.$queryRaw<{ id: string }[]>`SELECT id FROM areas WHERE location IS NOT NULL`).map((r) => r.id));
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      state: stateLabel[c.state],
      areas: c.areas.map((a) => ({ id: a.id, name: a.name, hidden: a.hidden, onMap: placed.has(a.id), vendors: a._count.vendors, customers: a._count.residents })),
    }));
  }

  async addCity(admin: AuthUser, dto: CityNameDto) {
    if (await this.db.city.findFirst({ where: { name: { equals: dto.name, mode: 'insensitive' } } })) throw new ConflictException('This city is already on the list.');
    await this.db.$transaction(async (tx) => {
      const c = await tx.city.create({ data: { name: dto.name, state: 'coming_soon' } });
      await this.audit.record(admin, { action: 'city.create', targetType: 'city', targetId: c.id, data: { name: dto.name } }, tx);
    });
    return this.cities();
  }

  /** Renames the city, changes its state (live, coming soon, paused), or both. */
  async setState(admin: AuthUser, id: string, dto: CityStateDto) {
    const c = await this.db.city.findUnique({ where: { id }, select: { _count: { select: { areas: { where: { hidden: false } } } } } });
    if (!c) throw new NotFoundException('City not found.');
    if (dto.state === 'live' && c._count.areas === 0) throw new ConflictException('Add at least one area before the city goes live.');
    if (dto.name && (await this.db.city.findFirst({ where: { name: { equals: dto.name, mode: 'insensitive' }, id: { not: id } } }))) {
      throw new ConflictException('This city is already on the list.');
    }
    await this.db.$transaction(async (tx) => {
      await tx.city.update({ where: { id }, data: dto });
      await this.audit.record(admin, { action: dto.name ? 'city.update' : 'city.state', targetType: 'city', targetId: id, data: dto }, tx);
    });
    return this.cities();
  }

  async addArea(admin: AuthUser, cityId: string, dto: AreaCreateDto) {
    if (!(await this.db.city.count({ where: { id: cityId } }))) throw new NotFoundException('City not found.');
    await this.areaFree(cityId, dto.name);
    await this.db.$transaction(async (tx) => {
      const a = await tx.area.create({ data: { cityId, name: dto.name } });
      if (dto.centre) await this.placeArea(tx, a.id, dto.centre);
      await this.audit.record(admin, { action: 'area.create', targetType: 'area', targetId: a.id, data: { name: dto.name } }, tx);
    });
    return this.cities();
  }

  async updateArea(admin: AuthUser, id: string, dto: AreaUpdateDto) {
    const a = await this.db.area.findUnique({ where: { id }, select: { cityId: true, hidden: true, city: { select: { state: true } } } });
    if (!a) throw new NotFoundException('Area not found.');
    if (dto.name) await this.areaFree(a.cityId, dto.name, id);
    if (dto.hidden && !a.hidden && a.city.state === 'live') {
      const shown = await this.db.area.count({ where: { cityId: a.cityId, hidden: false } });
      if (shown <= 1) throw new ConflictException('A live city needs at least one shown area.');
    }
    const { centre, ...fields } = dto;
    await this.db.$transaction(async (tx) => {
      if (Object.keys(fields).length) await tx.area.update({ where: { id }, data: fields });
      if (centre) await this.placeArea(tx, id, centre);
      await this.audit.record(admin, { action: 'area.update', targetType: 'area', targetId: id, data: dto }, tx);
    });
    return this.cities();
  }

  /** The area's centre: distances for "near me" and the job board start from it. */
  private async placeArea(tx: Prisma.TransactionClient, id: string, p: Point) {
    await tx.$executeRaw`UPDATE areas SET location = ST_SetSRID(ST_MakePoint(${p.lng}, ${p.lat}), 4326)::geography WHERE id = ${id}::uuid`;
  }

  private async areaFree(cityId: string, name: string, except?: string) {
    const taken = await this.db.area.findFirst({ where: { cityId, name: { equals: name, mode: 'insensitive' }, ...(except && { id: { not: except } }) } });
    if (taken) throw new ConflictException('This area is already in the city.');
  }
}
