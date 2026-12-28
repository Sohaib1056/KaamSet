import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Message, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { shortName } from '../../common/names.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AlertEmailsService } from '../notifications/alert-emails.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { acceptedStatuses, hasPhoneNumber } from './chat-rules.js';
import type { MessageDto, OlderDto, OpenChatDto } from './dto/chat.schema.js';

/** Messages per page in a chat. */
const PAGE = 50;

const include = {
  customer: { select: { name: true } },
  vendor: { select: { slug: true, trade: true, photoKey: true, user: { select: { name: true } } } },
  booking: { select: { number: true, status: true } },
  messages: { orderBy: { createdAt: 'desc' }, take: 1 },
} satisfies Prisma.ConversationInclude;

type Row = Prisma.ConversationGetPayload<{ include: typeof include }>;

/**
 * Chat between one customer and one vendor. Rules (decided by the owner):
 * a vendor on the free plan chats only with customers who booked them or asked them for a quotation,
 * and nobody sends a phone number until a booking between them is accepted.
 */
@Injectable()
export class ChatService {
  constructor(
    private readonly db: PrismaService,
    private readonly links: PhotoLinks,
    private readonly realtime: RealtimeGateway,
    private readonly emails: AlertEmailsService,
  ) {}

  async list(user: AuthUser) {
    const rows = await this.db.conversation.findMany({ where: this.mine(user), include, orderBy: { lastMessageAt: 'desc' } });
    const unread = await this.db.message.groupBy({
      by: ['conversationId'],
      where: { conversationId: { in: rows.map((c) => c.id) }, senderId: { not: user.id }, readAt: null },
      _count: { _all: true },
    });
    const count = new Map(unread.map((u) => [u.conversationId, u._count._all]));
    return rows.map((c) => this.view(user, c, count.get(c.id) ?? 0));
  }

  /** The chat with one vendor (for a customer) or about one booking or quote request (for a vendor), started if new. */
  async open(user: AuthUser, dto: OpenChatDto) {
    const { customerId, vendorId } = user.role === 'customer' ? await this.vendorFor(user, dto) : await this.customerFor(user, dto);
    await this.assertCanChat(customerId, vendorId, user);
    const latest = await this.db.booking.findFirst({ where: { customerId, vendorId }, orderBy: { createdAt: 'desc' }, select: { id: true } });
    const chat = await this.db.conversation.upsert({
      where: { customerId_vendorId: { customerId, vendorId } },
      create: { customerId, vendorId, bookingId: latest?.id },
      update: latest ? { bookingId: latest.id } : {},
      include,
    });
    const unread = await this.db.message.count({ where: { conversationId: chat.id, senderId: { not: user.id }, readAt: null } });
    return this.view(user, chat, unread);
  }

  /** Newest page first, shown oldest to newest; `before` pages back. */
  async messages(user: AuthUser, id: string, { before }: OlderDto) {
    await this.find(user, id);
    const rows = await this.db.message.findMany({
      where: { conversationId: id, ...(before && { createdAt: { lt: new Date(before) } }) },
      orderBy: { createdAt: 'desc' },
      take: PAGE + 1,
    });
    return { more: rows.length > PAGE, messages: rows.slice(0, PAGE).reverse().map((m) => this.message(user, m)) };
  }

  async send(user: AuthUser, id: string, dto: MessageDto) {
    const chat = await this.find(user, id);
    await this.assertCanChat(chat.customerId, chat.vendorId, user);
    if (hasPhoneNumber(dto.text)) {
      const accepted = await this.db.booking.count({ where: { customerId: chat.customerId, vendorId: chat.vendorId, status: { in: [...acceptedStatuses] } } });
      if (!accepted) throw new BadRequestException(['text: Phone numbers can be shared once a booking is accepted. Until then, keep the talk here.']);
    }
    const message = await this.db.$transaction(async (tx) => {
      const m = await tx.message.create({ data: { conversationId: id, senderId: user.id, text: dto.text } });
      await tx.conversation.update({ where: { id }, data: { lastMessageAt: m.createdAt } });
      return m;
    });
    // Both sides: the other person, and the sender's own other tabs.
    for (const userId of [chat.customerId, chat.vendorId]) this.realtime.toUser(userId, 'message:new', { conversationId: id });
    await this.emailIfFirst(user, chat, id);
    return this.message(user, message);
  }

  /**
   * One email per batch of unread messages: only the first message the other person has not read
   * yet sends one, so a quick back-and-forth does not fill their inbox.
   */
  private async emailIfFirst(user: AuthUser, chat: { customerId: string; vendorId: string }, id: string) {
    const unread = await this.db.message.count({ where: { conversationId: id, senderId: user.id, readAt: null } });
    if (unread !== 1) return;
    const toCustomer = user.id !== chat.customerId;
    const sender = await this.db.user.findUnique({ where: { id: user.id }, select: { name: true } });
    void this.emails.send([toCustomer ? chat.customerId : chat.vendorId], {
      kind: 'message',
      title: 'New message',
      text: `${shortName(sender?.name ?? 'Someone')} sent you a message on KaamSet.`,
      link: toCustomer ? '/dashboard/messages' : '/vendor/messages',
    });
  }

  /** Marks the other person's messages in this chat as read. */
  async read(user: AuthUser, id: string) {
    await this.find(user, id);
    await this.db.message.updateMany({ where: { conversationId: id, senderId: { not: user.id }, readAt: null }, data: { readAt: new Date() } });
  }

  private async vendorFor(user: AuthUser, dto: OpenChatDto) {
    if (!dto.vendor) throw new BadRequestException('Choose the professional to message.');
    const vendor = await this.db.vendorProfile.findFirst({ where: { slug: dto.vendor, user: { status: 'active' } }, select: { userId: true } });
    if (!vendor) throw new NotFoundException('Professional not found.');
    return { customerId: user.id, vendorId: vendor.userId };
  }

  private async customerFor(user: AuthUser, dto: OpenChatDto) {
    const record = dto.booking
      ? await this.db.booking.findFirst({ where: { number: dto.booking, vendorId: user.id }, select: { customerId: true } })
      : dto.quote
        ? await this.db.quoteRequest.findFirst({ where: { number: dto.quote, vendorId: user.id }, select: { customerId: true } })
        : null;
    if (!dto.booking && !dto.quote) throw new BadRequestException('Choose the booking or quote request to reply to.');
    if (!record) throw new NotFoundException(dto.booking ? 'Booking not found.' : 'Quote request not found.');
    return { customerId: record.customerId, vendorId: user.id };
  }

  /** Free-plan vendors chat only with customers who booked them or asked them for a quotation. */
  private async assertCanChat(customerId: string, vendorId: string, user: AuthUser) {
    const vendor = await this.db.vendorProfile.findUnique({ where: { userId: vendorId }, select: { plan: true } });
    if (vendor?.plan !== 'basic') return;
    const [bookings, quotes] = await Promise.all([
      this.db.booking.count({ where: { customerId, vendorId } }),
      this.db.quoteRequest.count({ where: { customerId, vendorId } }),
    ]);
    if (bookings + quotes) return;
    throw new ForbiddenException(
      user.role === 'customer'
        ? 'This professional chats only about bookings and quotations. Book a visit or ask for a quotation first.'
        : 'On the free plan you can chat only with customers who booked you or asked you for a quotation. Upgrade to chat with everyone.',
    );
  }

  private mine(user: AuthUser): Prisma.ConversationWhereInput {
    return user.role === 'vendor' ? { vendorId: user.id } : { customerId: user.id };
  }

  private async find(user: AuthUser, id: string) {
    const chat = await this.db.conversation.findFirst({ where: { id, ...this.mine(user) } });
    if (!chat) throw new NotFoundException('Chat not found.');
    return chat;
  }

  private view(user: AuthUser, c: Row, unread: number) {
    const last = c.messages[0];
    const person =
      user.role === 'customer'
        ? { name: c.vendor.user.name, photo: this.links.url(c.vendor.photoKey), sub: c.vendor.trade ?? 'Professional', slug: c.vendor.slug }
        : { name: shortName(c.customer.name), photo: null, sub: 'Customer', slug: null };
    return {
      id: c.id,
      person,
      booking: c.booking ? { number: c.booking.number, ref: `J-${c.booking.number}`, status: c.booking.status } : null,
      last: last ? { text: last.text, mine: last.senderId === user.id, at: last.createdAt } : null,
      unread,
      updatedAt: c.lastMessageAt,
    };
  }

  private message(user: AuthUser, m: Message) {
    return { id: m.id, text: m.text, mine: m.senderId === user.id, at: m.createdAt, read: m.readAt !== null };
  }
}
