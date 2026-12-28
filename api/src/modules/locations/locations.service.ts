import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { Point } from './dto/point.schema.js';

/** Tables with a map pin: a customer's home (users) and a vendor's shop (vendor_profiles). */
type PinTable = 'users' | 'vendor_profiles';
const idColumn: Record<PinTable, string> = { users: 'id', vendor_profiles: 'user_id' };

@Injectable()
export class LocationsService {
  constructor(private readonly db: PrismaService) {}

  /** Live and coming-soon cities with their visible areas, for search and address forms. */
  async cities() {
    const cities = await this.db.city.findMany({
      where: { state: { not: 'paused' } },
      orderBy: [{ state: 'asc' }, { name: 'asc' }],
      select: { name: true, state: true, areas: { where: { hidden: false }, orderBy: { name: 'asc' }, select: { name: true } } },
    });
    return cities.map((c) => ({ name: c.name, live: c.state === 'live', areas: c.areas.map((a) => a.name) }));
  }

  /**
   * The ids of areas a vendor or customer named, in order. A name that is not on the list yet becomes
   * a new area of their city (`cityId`, else the live city), which the team sees in Cities and areas.
   * `field` is the form field errors are reported on.
   */
  async areaIds(names: string[], cityId: string | undefined, field: string) {
    cityId ??= (await this.db.city.findFirst({ where: { state: 'live' }, orderBy: { name: 'asc' }, select: { id: true } }))?.id;
    if (!cityId) throw new BadRequestException([`${field}: KaamSet is not open in any city yet.`]);
    const known = await this.db.area.findMany({ where: { cityId }, select: { id: true, name: true, hidden: true } });
    const byName = new Map(known.map((a) => [a.name.toLowerCase(), a]));

    const ids: string[] = [];
    for (const name of new Set(names.map(tidyAreaName))) {
      const found = byName.get(name.toLowerCase());
      if (found?.hidden) throw new BadRequestException([`${field}: ${found.name} is not available. Choose another area.`]);
      // upsert: two people adding the same new area at once get the same row.
      const id = found?.id ?? (await this.db.area.upsert({ where: { cityId_name: { cityId, name } }, update: {}, create: { cityId, name }, select: { id: true } })).id;
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  /** The pin of a customer's home or a vendor's shop, or null when none is set. */
  async pin(table: PinTable, id: string): Promise<Point | null> {
    const [row] = await this.db.$queryRaw<{ lat: number | null; lng: number | null }[]>`
      SELECT ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng
      FROM ${Prisma.raw(`"${table}"`)} WHERE ${Prisma.raw(idColumn[table])} = ${id}::uuid`;
    return row?.lat != null && row.lng != null ? { lat: Number(row.lat), lng: Number(row.lng) } : null;
  }

  /** Shop pins of many vendors at once, by vendor id: for the map on the search page. Vendors without one are left out. */
  async vendorPins(vendorIds: string[]): Promise<Map<string, Point>> {
    if (!vendorIds.length) return new Map();
    const rows = await this.db.$queryRaw<{ user_id: string; lat: number; lng: number }[]>`
      SELECT user_id, ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng
      FROM vendor_profiles WHERE location IS NOT NULL AND user_id = ANY(${vendorIds}::uuid[])`;
    return new Map(rows.map((r) => [r.user_id, { lat: Number(r.lat), lng: Number(r.lng) }]));
  }

  /**
   * Saves or clears a pin. An area that has no centre yet (one somebody typed in) takes the
   * first pin set in it, so "near me" search finds everyone there.
   */
  async setPin(table: PinTable, id: string, point: Point | null, areaId?: string | null) {
    const value = point ? Prisma.sql`ST_SetSRID(ST_MakePoint(${point.lng}, ${point.lat}), 4326)::geography` : Prisma.sql`NULL`;
    await this.db.$executeRaw`UPDATE ${Prisma.raw(`"${table}"`)} SET location = ${value} WHERE ${Prisma.raw(idColumn[table])} = ${id}::uuid`;
    if (point && areaId) await this.db.$executeRaw`UPDATE areas SET location = ${value} WHERE id = ${areaId}::uuid AND location IS NULL`;
  }

  /** One area, as `areaIds`. */
  async areaId(name: string, cityId: string | undefined, field: string) {
    return (await this.areaIds([name], cityId, field))[0]!;
  }
}

/** "  gulshan   colony " → "Gulshan Colony": one space between words, each word starting with a capital. */
export function tidyAreaName(name: string) {
  return name.trim().replace(/\s+/g, ' ').replace(/(^|\s)(\p{Ll})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase());
}
