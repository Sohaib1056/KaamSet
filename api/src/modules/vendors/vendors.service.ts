import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type PriceLevel } from '../../generated/prisma/client.js';
import { shortName } from '../../common/names.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import { LocationsService } from '../locations/locations.service.js';
import { workHoursText } from './work-hours.js';
import type { VendorSearchDto } from './dto/vendor-search.schema.js';

/** What each verification level shows on a public profile. */
export const badgeLabels: Record<number, string> = { 1: 'Phone verified', 2: 'CNIC verified', 3: 'Business verified', 4: 'Skills checked' };

/** A vendor is public while the account is active and at least one service is live. */
/** A service customers can see: approved, and in a category the admin shows. */
export const shownService = { status: 'live', category: { shown: true } } satisfies Prisma.ServiceWhereInput;

export const publicVendor = {
  user: { status: 'active' },
  services: { some: shownService },
} satisfies Prisma.VendorProfileWhereInput;

const cardInclude = {
  user: { select: { name: true } },
  area: { select: { name: true, city: { select: { name: true } } } },
  category: { select: { slug: true } },
  badges: { select: { level: true }, orderBy: { level: 'asc' } },
  services: {
    where: shownService,
    orderBy: { createdAt: 'asc' },
    select: { slug: true, title: true, priceLevel: true, category: { select: { slug: true } } },
  },
} satisfies Prisma.VendorProfileInclude;

type CardRow = Prisma.VendorProfileGetPayload<{ include: typeof cardInclude }>;

/** Featured first, then Verified, then the best rated. */
const planRank = { featured: 0, verified: 1, basic: 2 } as const;

/** The price level most of a vendor's live services have: a rough guide only, never a price. */
function usualPriceLevel(levels: PriceLevel[]): PriceLevel {
  const count = (l: PriceLevel) => levels.filter((x) => x === l).length;
  return (['standard', 'budget', 'premium'] as const).reduce((best, l) => (count(l) > count(best) ? l : best), 'standard');
}


function toCard(v: CardRow, url: (key: string | null) => string | null, distanceM?: number) {
  return {
    id: v.slug,
    name: v.user.name,
    business: v.businessName,
    trade: v.trade,
    category: v.category?.slug ?? v.services[0]?.category.slug ?? null,
    categories: [...new Set(v.services.map((s) => s.category.slug))],
    photo: url(v.photoKey),
    area: v.area.name,
    city: v.area.city.name,
    rating: Math.round(v.ratingAvg * 10) / 10,
    reviews: v.reviewCount,
    jobs: v.jobsDone,
    experience: v.experienceYears,
    replyMinutes: v.replyMinutes,
    available: v.takingWork,
    plan: v.plan,
    checks: v.badges.map((b) => badgeLabels[b.level]).filter((l): l is string => !!l),
    priceLevel: usualPriceLevel(v.services.map((s) => s.priceLevel)),
    services: v.services.map((s) => ({ id: s.slug, title: s.title })),
    ...(distanceM === undefined ? {} : { distanceKm: Math.round(distanceM / 100) / 10 }),
  };
}

@Injectable()
export class VendorsService {
  constructor(
    private readonly db: PrismaService,
    private readonly links: PhotoLinks,
    private readonly locations: LocationsService,
  ) {}

  private readonly url = (key: string | null) => this.links.url(key);

  async search(q: VendorSearchDto) {
    const where: Prisma.VendorProfileWhereInput = {
      ...publicVendor,
      ...(q.category && { services: { some: { status: 'live', category: { slug: q.category, shown: true } } } }),
      ...((q.city || q.area) && {
        area: { ...(q.area && { name: q.area }), ...(q.city && { city: { name: q.city } }) },
      }),
    };

    // Near me: distances from PostGIS, using the vendor's own point or else the centre of their area.
    let distances: Map<string, number> | undefined;
    if (q.lat !== undefined && q.lng !== undefined) {
      const rows = await this.db.$queryRaw<{ user_id: string; meters: number }[]>`
        SELECT v.user_id, ST_Distance(COALESCE(v.location, a.location), here.point) AS meters
        FROM vendor_profiles v
        JOIN areas a ON a.id = v.area_id,
             (SELECT ST_SetSRID(ST_MakePoint(${q.lng}, ${q.lat}), 4326)::geography AS point) here
        WHERE ST_DWithin(COALESCE(v.location, a.location), here.point, ${q.radiusKm * 1000})`;
      distances = new Map(rows.map((r) => [r.user_id, Number(r.meters)]));
      where.userId = { in: [...distances.keys()] };
    }

    const rows = await this.db.vendorProfile.findMany({
      where,
      include: cardInclude,
      orderBy: [{ ratingAvg: 'desc' }, { reviewCount: 'desc' }],
      take: q.limit,
    });
    // Shop pins are public: the search page shows them on its map.
    const pins = await this.locations.vendorPins(rows.map((v) => v.userId));
    const cards = rows.map((v) => ({ ...toCard(v, this.url, distances?.get(v.userId)), location: pins.get(v.userId) ?? null }));
    const km = (c: (typeof cards)[number]) => c.distanceKm ?? 0;
    if (distances && q.sort === 'best') {
      return cards.sort((a, b) => planRank[a.plan] - planRank[b.plan] || b.rating - a.rating || b.reviews - a.reviews || km(a) - km(b));
    }
    return distances
      ? cards.sort((a, b) => km(a) - km(b))
      : cards.sort((a, b) => planRank[a.plan] - planRank[b.plan]); // stable: keeps the rating order within a plan
  }

  /** Cards for public vendors matching `where`, best rated first: saved lists and the like. */
  async cards(where: Prisma.VendorProfileWhereInput) {
    const rows = await this.db.vendorProfile.findMany({ where: { AND: [publicVendor, where] }, include: cardInclude, orderBy: [{ ratingAvg: 'desc' }, { reviewCount: 'desc' }] });
    return rows.map((v) => toCard(v, this.url));
  }

  /** The full public profile: services, work photos and the latest reviews. */
  async profile(slug: string) {
    const v = await this.db.vendorProfile.findFirst({
      where: { slug, ...publicVendor },
      include: {
        ...cardInclude,
        services: {
          where: shownService,
          orderBy: { createdAt: 'asc' },
          select: {
            slug: true,
            title: true,
            description: true,
            duration: true,
            includes: true,
            workPlaces: true,
            priceLevel: true,
            imageKeys: true,
            category: { select: { slug: true, name: true } },
          },
        },
        serviceAreas: { select: { area: { select: { name: true } } } },
        portfolio: { orderBy: { createdAt: 'desc' }, take: 24, select: { fileKey: true, kind: true, caption: true } },
        reviews: {
          where: { state: { not: 'hidden' } }, // a reported review stays up until the team decides
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { rating: true, text: true, vendorReply: true, createdAt: true, customer: { select: { name: true } } },
        },
      },
    });
    if (!v) throw new NotFoundException('This professional was not found.');

    return {
      ...toCard(v, this.url),
      /** The shop or work base, so customers can visit or get directions. */
      location: await this.locations.pin('vendor_profiles', v.userId),
      about: v.about,
      /** Businesses only: team size, where it works from, and whether it says it is registered. */
      businessDetails: v.businessName ? { teamSize: v.teamSize, place: v.businessPlace, registered: v.registered } : null,
      workDays: workHoursText(v.workDays, v.opensAt, v.closesAt),
      serviceAreas: v.serviceAreas.map((s) => s.area.name).sort(),
      services: v.services.map((s) => ({
        id: s.slug,
        title: s.title,
        description: s.description,
        duration: s.duration,
        includes: s.includes,
        workPlaces: s.workPlaces,
        priceLevel: s.priceLevel,
        images: s.imageKeys.map((k) => this.links.url(k)),
        category: s.category,
      })),
      // Work photos are a paid-plan feature.
      portfolio: v.plan === 'basic' ? [] : v.portfolio.map((p) => ({ file: this.links.url(p.fileKey), kind: p.kind, caption: p.caption })),
      reviewList: v.reviews.map((r) => ({
        name: shortName(r.customer.name),
        rating: r.rating,
        text: r.text,
        reply: r.vendorReply,
        createdAt: r.createdAt,
      })),
    };
  }
}
