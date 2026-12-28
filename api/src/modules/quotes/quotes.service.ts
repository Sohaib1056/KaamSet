import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { shortName } from '../../common/names.js';
import type { ReasonDto } from '../../common/schemas.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { FilesService } from '../files/files.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { publicVendor } from '../vendors/vendors.service.js';
import type { QuoteReplyDto, QuoteRequestDto } from './dto/quote.schema.js';

const include = {
  customer: { select: { name: true } },
  vendor: { select: { slug: true, trade: true, photoKey: true, user: { select: { name: true } } } },
  service: { select: { slug: true, title: true } },
  area: { select: { name: true } },
} satisfies Prisma.QuoteRequestInclude;

type Row = Prisma.QuoteRequestGetPayload<{ include: typeof include }>;

/** Quote requests: a customer asks a vendor for a rough price; the final price is agreed after the visit. */
@Injectable()
export class QuotesService {
  constructor(
    private readonly db: PrismaService,
    private readonly files: FilesService,
    private readonly links: PhotoLinks,
    private readonly notifications: NotificationsService,
  ) {}

  private view(q: Row) {
    return {
      id: q.number,
      ref: `Q-${q.number}`,
      state: q.state,
      service: q.service && { id: q.service.slug, title: q.service.title },
      area: q.area.name,
      whenNeeded: q.whenNeeded,
      details: q.details,
      photos: q.photoKeys.map((key) => this.links.url(key)),
      reply: q.state === 'replied' ? { from: q.replyFrom, to: q.replyTo, message: q.replyMessage, needsVisit: q.needsVisit, at: q.answeredAt } : null,
      declineReason: q.declineReason,
      createdAt: q.createdAt,
    };
  }

  // Customer

  async list(user: AuthUser) {
    const rows = await this.db.quoteRequest.findMany({ where: { customerId: user.id }, include, orderBy: { createdAt: 'desc' } });
    return rows.map((q) => this.customerView(q));
  }

  private customerView(q: Row) {
    return { ...this.view(q), vendor: { id: q.vendor.slug, name: q.vendor.user.name, trade: q.vendor.trade, photo: this.links.url(q.vendor.photoKey) } };
  }

  async create(user: AuthUser, dto: QuoteRequestDto) {
    const vendor = await this.db.vendorProfile.findFirst({
      where: { slug: dto.vendor, ...publicVendor },
      select: { userId: true, user: { select: { name: true } }, services: { where: { status: 'live', category: { shown: true } }, select: { id: true, slug: true } } },
    });
    if (!vendor) throw new NotFoundException('This professional is not on KaamSet any more.');
    const serviceId = dto.service ? vendor.services.find((s) => s.slug === dto.service)?.id : null;
    if (serviceId === undefined) throw new BadRequestException(['service: Choose a service from the list.']);
    const area = await this.db.area.findFirst({ where: { name: dto.area, hidden: false, city: { state: 'live' } }, select: { id: true } });
    if (!area) throw new BadRequestException(['area: Choose your area from the list.']);
    await this.files.assertOwn(user, dto.photos, 'photos');

    const open = await this.db.quoteRequest.findFirst({ where: { customerId: user.id, vendorId: vendor.userId, state: 'new' }, select: { id: true } });
    if (open) throw new ConflictException(`You already asked ${vendor.user.name} for a quote. Wait for the reply, or send a message.`);

    const q = await this.db.quoteRequest.create({
      data: {
        customerId: user.id,
        vendorId: vendor.userId,
        serviceId,
        areaId: area.id,
        whenNeeded: dto.whenNeeded,
        details: dto.details,
        photoKeys: dto.photos,
      },
      include,
    });
    await this.notifications.notify(vendor.userId, {
      kind: 'offer',
      title: 'New quote request',
      text: `${shortName(user.name)} asked for a price${q.service ? ` for ${q.service.title}` : ''} in ${q.area.name}.`,
      link: '/vendor/quotes',
    });
    return this.customerView(q);
  }

  // Vendor

  async inbox(user: AuthUser) {
    const rows = await this.db.quoteRequest.findMany({ where: { vendorId: user.id }, include, orderBy: { createdAt: 'desc' } });
    return rows.map((q) => ({ ...this.view(q), customer: shortName(q.customer.name) }));
  }

  reply(user: AuthUser, number: number, dto: QuoteReplyDto) {
    return this.answer(user, number, {
      state: 'replied',
      replyFrom: dto.from,
      replyTo: dto.to,
      replyMessage: dto.message,
      needsVisit: dto.needsVisit,
      answeredAt: new Date(),
    });
  }

  decline(user: AuthUser, number: number, dto: ReasonDto) {
    return this.answer(user, number, { state: 'declined', declineReason: dto.reason, answeredAt: new Date() });
  }

  /** Each request is answered once. */
  private async answer(user: AuthUser, number: number, data: Prisma.QuoteRequestUpdateManyMutationInput) {
    const moved = await this.db.quoteRequest.updateMany({ where: { number, vendorId: user.id, state: 'new' }, data });
    if (!moved.count) {
      const exists = await this.db.quoteRequest.count({ where: { number, vendorId: user.id } });
      if (!exists) throw new NotFoundException('Quote request not found.');
      throw new ConflictException('You already answered this request.');
    }
    const q = await this.db.quoteRequest.findFirstOrThrow({ where: { number, vendorId: user.id }, include });
    const vendor = q.vendor.user.name;
    await this.notifications.notify(q.customerId, {
      kind: 'offer',
      ...(q.state === 'replied'
        ? { title: 'Quotation received', text: `${vendor} replied with a price for your request ${'Q-' + q.number}.` }
        : { title: 'Quotation declined', text: `${vendor} cannot take your request ${'Q-' + q.number}: ${q.declineReason ?? ''}` }),
      link: '/dashboard/quotes',
    });
    return { ...this.view(q), customer: shortName(q.customer.name) };
  }
}
