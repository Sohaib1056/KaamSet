import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { BookingStatus, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { shortName } from '../../common/names.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AvailabilityService, busyStatuses, scheduleSelect, visitTimesOf } from './availability.service.js';
import { bookingInclude, customerView } from './booking-view.js';
import type { ReasonDto } from '../../common/schemas.js';
import type { CreateBookingDto } from './dto/booking.schema.js';
import { bookable, pkDay, visitLabel, visitWindow } from './visit-slots.js';

/** A customer's bookings: ask for a visit, follow it, and cancel until the work starts. */
@Injectable()
export class BookingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly links: PhotoLinks,
    private readonly notifications: NotificationsService,
  ) {}

  private readonly view = (b: Parameters<typeof customerView>[0]) => customerView(b, (key) => this.links.url(key));

  async list(user: AuthUser) {
    const rows = await this.db.booking.findMany({ where: { customerId: user.id }, include: bookingInclude, orderBy: { visitStart: 'desc' } });
    return rows.map(this.view);
  }

  async get(user: AuthUser, number: number) {
    return this.view(await this.find(user, number));
  }

  async create(user: AuthUser, dto: CreateBookingDto) {
    const service = await this.db.service.findFirst({
      where: { slug: dto.service, status: 'live', category: { shown: true }, vendor: { slug: dto.vendor, user: { status: 'active' } } },
      select: { id: true, vendor: { select: { ...scheduleSelect, user: { select: { name: true } } } } },
    });
    if (!service) throw new NotFoundException('This service is not available any more.');
    const vendor = service.vendor;
    const name = vendor.user.name;
    if (!vendor.takingWork) throw new ConflictException(`${name} is not taking new work right now.`);

    const area = await this.db.area.findFirst({ where: { name: dto.area, hidden: false, city: { state: 'live' } }, select: { id: true } });
    if (!area) throw new BadRequestException(['area: Choose your area from the list.']);

    const { start, end } = visitWindow(dto.date, dto.time, vendor.visitHours);
    if (!vendor.workDays.includes(pkDay(start).weekDay) || !visitTimesOf(vendor).includes(dto.time)) {
      throw new BadRequestException([`time: ${name} does not visit at this time. Choose another.`]);
    }
    if (!bookable(start, new Date())) throw new BadRequestException(['time: Choose a time at least an hour from now, within the next 2 weeks.']);

    const created = await this.db.$transaction(async (tx) => {
      // One booking at a time per vendor, so the monthly count and the free time cannot change under us.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${vendor.userId}))`;
      if (await this.availability.fullyBooked(vendor, tx)) {
        throw new ConflictException(`${name} has no booking requests left this month. Choose another professional, or ask for a quote.`);
      }
      const clash = await tx.booking.findFirst({
        where: { vendorId: vendor.userId, status: { in: [...busyStatuses] }, visitStart: { lt: end }, visitEnd: { gt: start } },
        select: { id: true },
      });
      if (clash) throw new ConflictException('This time was just taken. Choose another time.');
      const again = await tx.booking.findFirst({
        where: { customerId: user.id, vendorId: vendor.userId, visitStart: start, status: { in: ['requested', 'confirmed'] } },
        select: { id: true },
      });
      if (again) throw new ConflictException('You already asked for this visit.');

      return tx.booking.create({
        data: {
          customerId: user.id,
          vendorId: vendor.userId,
          serviceId: service.id,
          areaId: area.id,
          address: dto.address,
          pinLat: dto.location?.lat ?? null,
          pinLng: dto.location?.lng ?? null,
          details: dto.details,
          visitStart: start,
          visitEnd: end,
          events: { create: { text: 'Booking requested.', byId: user.id } },
        },
        include: bookingInclude,
      });
    });
    await this.notifications.notify(created.vendorId, {
      kind: 'booking',
      title: 'New booking request',
      text: `${shortName(user.name)} asked for ${created.service.title} on ${visitLabel(created.visitStart)}. Reply soon.`,
      link: `/vendor/requests/${created.number}`,
    });
    return this.view(created);
  }

  /** The customer may cancel until the vendor starts the work. */
  async cancel(user: AuthUser, number: number, dto: ReasonDto) {
    const booking = await this.find(user, number);
    const open: BookingStatus[] = ['requested', 'confirmed'];
    if (!open.includes(booking.status)) {
      throw new ConflictException(
        booking.status === 'in_progress' ? 'The work has started, so it cannot be cancelled here. Talk to the professional.' : 'This booking is already closed.',
      );
    }
    await this.db.$transaction(async (tx) => {
      const moved = await tx.booking.updateMany({
        where: { id: booking.id, status: { in: open } },
        data: { status: 'cancelled', cancelReason: dto.reason, cancelledById: user.id },
      });
      if (!moved.count) throw new ConflictException('This booking just changed. Refresh to see it.');
      await tx.bookingEvent.create({ data: { bookingId: booking.id, text: `Cancelled by the customer: ${dto.reason}`, byId: user.id } });
    });
    await this.notifications.notify(booking.vendorId, {
      kind: 'booking',
      title: 'Booking cancelled',
      text: `${shortName(user.name)} cancelled ${booking.service.title} on ${visitLabel(booking.visitStart)}: ${dto.reason}`,
      link: `/vendor/requests/${booking.number}`,
    });
    return this.get(user, number);
  }

  private async find(user: AuthUser, number: number) {
    const where: Prisma.BookingWhereInput = { number, customerId: user.id };
    const booking = await this.db.booking.findFirst({ where, include: bookingInclude });
    if (!booking) throw new NotFoundException('Booking not found.');
    return booking;
  }
}
