import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { FilesService } from '../files/files.service.js';
import { LocationsService } from '../locations/locations.service.js';
import type { VendorProfileDto } from './dto/vendor-profile.schema.js';
import { defaultVisitTimes, possibleVisitTimes } from './visit-times.js';

/** "Imran Aslam" -> "imran-aslam". */
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'vendor';

/** The vendor's own profile, as the vendor portal edits it. */
@Injectable()
export class VendorProfileService {
  constructor(
    private readonly db: PrismaService,
    private readonly files: FilesService,
    private readonly links: PhotoLinks,
    private readonly locations: LocationsService,
  ) {}

  async get(user: AuthUser) {
    const [account, p, location] = await Promise.all([
      this.db.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true, phone: true, email: true } }),
      this.db.vendorProfile.findUnique({
        where: { userId: user.id },
        include: {
          category: { select: { slug: true } },
          area: { select: { name: true } },
          serviceAreas: { select: { area: { select: { name: true } } } },
        },
      }),
      this.locations.pin('vendor_profiles', user.id),
    ]);
    // A new vendor has no profile yet: the portal shows an empty form with sensible defaults.
    const opensAt = p?.opensAt ?? '09:00';
    const closesAt = p?.closesAt ?? '19:00';
    const visitHours = p?.visitHours ?? 2;
    return {
      /** The shop or work base pin, shown on the public profile with directions. */
      location,
      complete: !!p,
      slug: p?.slug ?? null,
      name: account.name,
      email: account.email,
      phone: account.phone,
      business: p?.businessName ?? null,
      teamSize: p?.teamSize ?? null,
      businessPlace: p?.businessPlace ?? null,
      registered: p?.registered ?? false,
      category: p?.category?.slug ?? null,
      experienceYears: p?.experienceYears ?? 0,
      about: p?.about ?? '',
      whatsapp: p?.whatsapp ?? null,
      areas: p ? [p.area.name, ...p.serviceAreas.map((s) => s.area.name).filter((a) => a !== p.area.name)] : [],
      workDays: p?.workDays ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      opensAt,
      closesAt,
      visitHours,
      visitTimes: p?.visitTimes.length ? p.visitTimes : defaultVisitTimes(opensAt, closesAt, visitHours),
      /** Every start the vendor could choose with these hours. */
      possibleVisitTimes: possibleVisitTimes(opensAt, closesAt, visitHours),
      photo: p?.photoKey ? { key: p.photoKey, url: this.links.url(p.photoKey) } : null,
      takingWork: p?.takingWork ?? true,
      plan: p?.plan ?? 'basic',
      planUntil: p?.planUntil ?? null,
      memberSince: p?.createdAt ?? null,
    };
  }

  async save(user: AuthUser, dto: VendorProfileDto) {
    const [current, category] = await Promise.all([
      this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { areaId: true, photoKey: true, area: { select: { cityId: true } } } }),
      this.db.category.findFirst({ where: { slug: dto.category }, select: { id: true, trade: true, name: true } }),
    ]);
    if (!category) throw new BadRequestException(['category: Choose your main service.']);
    if (dto.photo) await this.files.assertOwn(user, [dto.photo], 'photo', current?.photoKey ? [current.photoKey] : []);

    const areaIds = await this.locations.areaIds(dto.areas, current?.area.cityId, 'areas');
    // The home area stays the same while the vendor still works there.
    const areaId = current && areaIds.includes(current.areaId) ? current.areaId : areaIds[0]!;
    const data = {
      businessName: dto.business,
      // A person working alone has no business details.
      teamSize: dto.business ? dto.teamSize : null,
      businessPlace: dto.business ? dto.businessPlace : null,
      registered: !!dto.business && dto.registered,
      categoryId: category.id,
      trade: category.trade || category.name,
      experienceYears: dto.experienceYears,
      about: dto.about,
      whatsapp: dto.whatsapp,
      areaId,
      workDays: dto.workDays,
      opensAt: dto.opensAt,
      closesAt: dto.closesAt,
      visitHours: dto.visitHours,
      visitTimes: dto.visitTimes,
      photoKey: dto.photo,
      takingWork: dto.takingWork,
      ...(dto.takingWork && { backToWorkAt: null }), // turned on by hand: no timer left
    };

    await this.db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { name: dto.name } });
      if (current) {
        await tx.vendorProfile.update({ where: { userId: user.id }, data });
        // A new home area moves the vendor's map point to that area's centre.
        await tx.vendorServiceArea.deleteMany({ where: { vendorId: user.id } });
      } else {
        await tx.vendorProfile.create({ data: { ...data, userId: user.id, slug: await this.freeSlug(tx, dto.name) } });
      }
      await tx.vendorServiceArea.createMany({ data: areaIds.map((id) => ({ vendorId: user.id, areaId: id })) });
    });

    if (dto.location !== undefined) await this.locations.setPin('vendor_profiles', user.id, dto.location, areaId);
    if (current?.photoKey && current.photoKey !== dto.photo) await this.files.discard(user, [current.photoKey]);
    return this.get(user);
  }

  /** "imran-aslam", or "imran-aslam-2" when that address is taken. */
  private async freeSlug(tx: Pick<PrismaService, 'vendorProfile'>, name: string) {
    const base = slugify(name);
    const taken = new Set(
      (await tx.vendorProfile.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((v) => v.slug),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
  }
}
