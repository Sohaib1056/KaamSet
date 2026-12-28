import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { ComplaintNoteDto, ResolveDto } from './dto/complaint-admin.schema.js';

const person = { select: { id: true, name: true, phone: true, role: true } } as const;
const include = {
  raisedBy: person,
  against: person,
  booking: { select: { id: true, number: true, service: { select: { title: true } } } },
  notes: { orderBy: { createdAt: 'asc' }, select: { text: true, createdAt: true, by: { select: { name: true } } } },
} satisfies Prisma.ComplaintInclude;

type Row = Prisma.ComplaintGetPayload<{ include: typeof include }>;

const stateLabel = { open: 'Open', in_review: 'In review', resolved: 'Resolved' } as const;

const view = (c: Row) => ({
  id: `R-${c.number}`,
  number: c.number,
  from: c.raisedBy.role === 'vendor' ? ('Vendor' as const) : ('Customer' as const),
  name: c.raisedBy.name,
  phone: c.raisedBy.phone ?? '',
  fromId: c.raisedBy.id,
  against: c.against?.name ?? 'Not named',
  againstPhone: c.against?.phone ?? '',
  againstId: c.against?.id ?? null,
  againstRole: c.against?.role ?? null,
  bookingId: c.booking ? `J-${c.booking.number}` : null,
  booking: c.booking?.number ?? null,
  service: c.booking?.service.title ?? '',
  reason: c.reason,
  text: c.text,
  date: c.createdAt,
  urgent: c.urgent,
  state: stateLabel[c.state],
  notes: c.notes.map((n) => ({ by: n.by.name, time: n.createdAt, text: n.text })),
  outcome: c.outcome,
});

/** Admin: complaints from customers and vendors. Call both sides, note what you find, then decide. */
@Injectable()
export class ComplaintsAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list() {
    const rows = await this.db.complaint.findMany({ include, orderBy: [{ urgent: 'desc' }, { createdAt: 'desc' }], take: 300 });
    return rows.map(view);
  }

  async review(admin: AuthUser, number: number) {
    const c = await this.find(number);
    if (c.state !== 'open') throw new ConflictException('This complaint is not new.');
    await this.change(admin, c, { state: 'in_review' }, 'Started looking into this.', 'complaint.review');
    return this.get(number);
  }

  async note(admin: AuthUser, number: number, dto: ComplaintNoteDto) {
    const c = await this.find(number);
    await this.db.complaintNote.create({ data: { complaintId: c.id, byId: admin.id, text: dto.text } });
    return this.get(number);
  }

  async resolve(admin: AuthUser, number: number, dto: ResolveDto) {
    const c = await this.find(number);
    if (c.state === 'resolved') throw new ConflictException('This complaint is already decided.');
    await this.change(admin, c, { state: 'resolved', outcome: dto.outcome, resolvedById: admin.id, resolvedAt: new Date() }, dto.note, 'complaint.resolve', async (tx) => {
      // A disputed payment is settled by the decision.
      if (c.booking) await tx.cashRecord.updateMany({ where: { bookingId: c.booking.id, state: 'disputed' }, data: { state: 'recorded' } });
    });
    const link = (role: string | null) => (c.booking ? (role === 'vendor' ? `/vendor/requests/${c.booking.number}` : `/dashboard/bookings/${c.booking.number}`) : null);
    const text = `Problem R-${number} is decided: ${dto.outcome}.`;
    await this.notifications.notify(c.raisedBy.id, { kind: 'alert', title: 'Problem decided', text, link: link(c.raisedBy.role) });
    if (c.against) await this.notifications.notify(c.against.id, { kind: 'alert', title: 'Problem decided', text, link: link(c.against.role) });
    return this.get(number);
  }

  async reopen(admin: AuthUser, number: number) {
    const c = await this.find(number);
    if (c.state !== 'resolved') throw new ConflictException('This complaint is still open.');
    await this.change(admin, c, { state: 'in_review', outcome: null, resolvedById: null, resolvedAt: null }, 'Opened again.', 'complaint.reopen');
    return this.get(number);
  }

  private async get(number: number) {
    return view(await this.find(number));
  }

  private async find(number: number) {
    const c = await this.db.complaint.findUnique({ where: { number }, include });
    if (!c) throw new NotFoundException('Complaint not found.');
    return c;
  }

  private async change(
    admin: AuthUser,
    c: Row,
    data: Prisma.ComplaintUncheckedUpdateManyInput,
    note: string,
    action: string,
    also?: (tx: Prisma.TransactionClient) => Promise<unknown>,
  ) {
    await this.db.$transaction(async (tx) => {
      const moved = await tx.complaint.updateMany({ where: { id: c.id, state: c.state }, data });
      if (!moved.count) throw new ConflictException('This complaint just changed. Refresh to see it.');
      await tx.complaintNote.create({ data: { complaintId: c.id, byId: admin.id, text: note } });
      await also?.(tx);
      await this.audit.record(admin, { action, targetType: 'complaint', targetId: c.id, reason: note }, tx);
    });
  }
}
