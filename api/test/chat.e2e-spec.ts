import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { SOCKET_PATH } from '../src/modules/realtime/web-io.adapter.js';
import { RemindersService } from '../src/modules/reminders/reminders.service.js';
import { setupApp } from '../src/setup.js';

// Runs against the local database with files kept in memory.
// Every account it makes uses this domain, and it all is deleted afterwards.
const DOMAIN = '@chat-e2e.test';
const ORIGIN = 'http://localhost:3000';
const run = Date.now().toString(36);
const HOUR = 3600 * 1000;

type Notice = { id: string; title: string; text: string; link: string | null; read: boolean };

describe('Chat, notifications and reminders (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let url: string;
  let vendor: string; // session cookies
  let ali: string;
  let sara: string;
  let vendorId: string;
  let slug: string;
  let days: string[];
  let booking: number;
  let chatId: string;
  const sockets: Socket[] = [];

  const http = () => request(app.getHttpServer());
  const as = (cookie: string, method: 'get' | 'post' | 'put', path: string) =>
    http()[method](`/api/v1${path}`).set('Origin', ORIGIN).set('Cookie', cookie);
  const notices = async (cookie: string) => (await as(cookie, 'get', '/notifications').expect(200)).body as { unread: number; unreadMessages: number; items: Notice[] };

  async function register(role: 'vendor' | 'customer', name: string) {
    const phone = `038${String(Date.now() + Math.floor(Math.random() * 1e6)).slice(-8)}`;
    const res = await http()
      .post('/api/v1/auth/register')
      .set('Origin', ORIGIN)
      .send({ role, name, email: `${name.split(' ')[0]!.toLowerCase()}.${run}${DOMAIN}`, phone, password: 'Start1234' })
      .expect(201);
    const cookie = [res.headers['set-cookie'] ?? []].flat().find((c) => c.includes('sid='))!.split(';')[0]!;
    return { cookie, id: res.body.user.id as string };
  }

  const book = (cookie: string, date: string, time = '10:00') =>
    as(cookie, 'post', '/bookings').send({
      vendor: slug, service: 'tap-repair', date, time, area: 'Model Town',
      address: 'House 7, Street 2, Model Town', details: 'The bathroom tap leaks.',
    });

  /** A socket the way the website opens one: same origin, with the session cookie. */
  function connect(cookie?: string) {
    const socket = io(url, {
      path: SOCKET_PATH, addTrailingSlash: false, transports: ['websocket'], reconnection: false,
      extraHeaders: { origin: ORIGIN, ...(cookie && { cookie }) },
    });
    sockets.push(socket);
    return socket;
  }
  const next = <T>(socket: Socket, event: string) => new Promise<T>((resolve) => socket.once(event, resolve));

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(STORAGE_MODULE_OPTIONS)
      .useValue({ default: 'private', disks: { photos: new InMemoryDisk(), private: new InMemoryDisk() } })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.listen(0);
    url = await app.getUrl();
    db = app.get(PrismaService);

    ({ cookie: vendor, id: vendorId } = await register('vendor', 'Kamran Test'));
    ({ cookie: ali } = await register('customer', 'Ali Test'));
    ({ cookie: sara } = await register('customer', 'Sara Test'));

    // A free-plan plumber who works every day and visits at 10 AM and 2 PM.
    const profile = await as(vendor, 'put', '/vendor/profile')
      .send({
        name: 'Kamran Test', business: '', category: 'plumbing', experienceYears: 4,
        about: 'I fix leaks and fit taps and pipes in homes across the city.', whatsapp: '',
        areas: ['Model Town'], workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        opensAt: '08:00', closesAt: '20:00', visitTimes: ['10:00', '14:00'], photo: null, takingWork: true,
      })
      .expect(200);
    slug = profile.body.slug;
    const service = await db.service.create({
      data: {
        vendorId, categoryId: (await db.category.findUniqueOrThrow({ where: { slug: 'plumbing' } })).id, slug: 'tap-repair',
        title: 'Tap repair', description: 'Leaking taps fixed.', duration: '1 hour', includes: [], workPlaces: ['home'], status: 'live',
      },
    });
    expect(service.id).toBeTruthy();
    days = ((await http().get(`/api/v1/vendors/${slug}/availability`).expect(200)).body.days as { date: string }[]).map((d) => d.date);
  });

  afterAll(async () => {
    for (const s of sockets) s.disconnect();
    const users = { email: { endsWith: DOMAIN } };
    await db.conversation.deleteMany({ where: { customer: users } });
    await db.booking.deleteMany({ where: { customer: users } });
    await db.quoteRequest.deleteMany({ where: { customer: users } });
    await db.user.deleteMany({ where: users });
    await app.close();
  });

  it('lets customers chat with a free-plan professional only about a booking or quotation', async () => {
    expect((await as(ali, 'post', '/chats').send({ vendor: slug }).expect(403)).body.error.message).toMatch(/Book a visit or ask for a quotation/);
    await as(vendor, 'post', '/chats').send({ vendor: slug }).expect(400);

    booking = (await book(ali, days[1]!).expect(201)).body.id;
    const inbox = await notices(vendor);
    expect(inbox.unread).toBe(1);
    expect(inbox.items[0]).toMatchObject({ title: 'New booking request', link: `/vendor/requests/${booking}`, read: false });
    expect(inbox.items[0]!.text).toMatch(/^Ali T\. asked for Tap repair on /);

    const opened = await as(ali, 'post', '/chats').send({ vendor: slug }).expect(200);
    expect(opened.body).toMatchObject({ person: { name: 'Kamran Test', slug }, booking: { number: booking }, last: null, unread: 0 });
    chatId = opened.body.id;
    const fromVendor = await as(vendor, 'post', '/chats').send({ booking }).expect(200);
    expect(fromVendor.body).toMatchObject({ id: chatId, person: { name: 'Ali T.', slug: null } });

    // Sara never booked: she may message once the vendor is on a paid plan.
    await as(sara, 'post', '/chats').send({ vendor: slug }).expect(403);
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'verified' } });
    await as(sara, 'post', '/chats').send({ vendor: slug }).expect(200);
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'basic' } });
    await as(sara, 'post', `/chats`).send({ vendor: slug }).expect(403);
  });

  it('keeps phone numbers out of chat until the booking is accepted', async () => {
    const blocked = await as(ali, 'post', `/chats/${chatId}/messages`).send({ text: 'Call me on 0300 123 4567' }).expect(400);
    expect(blocked.body.error.fields).toHaveProperty('text');
    const sent = await as(ali, 'post', `/chats/${chatId}/messages`).send({ text: 'Salam, can you also check the shower?' }).expect(201);
    expect(sent.body).toMatchObject({ text: 'Salam, can you also check the shower?', mine: true, read: false });

    expect((await notices(vendor)).unreadMessages).toBe(1);
    const chats = await as(vendor, 'get', '/chats').expect(200);
    expect(chats.body[0]).toMatchObject({ id: chatId, unread: 1, last: { mine: false } });
    await as(vendor, 'post', `/chats/${chatId}/read`).expect(204);
    expect((await notices(vendor)).unreadMessages).toBe(0);

    await as(vendor, 'post', `/vendor/bookings/${booking}/accept`).expect(200);
    expect((await notices(ali)).items[0]).toMatchObject({ title: 'Booking accepted', link: `/dashboard/bookings/${booking}` });
    await as(ali, 'post', `/chats/${chatId}/messages`).send({ text: 'My number is 0300 123 4567' }).expect(201);

    const thread = await as(vendor, 'get', `/chats/${chatId}/messages`).expect(200);
    expect(thread.body.more).toBe(false);
    expect(thread.body.messages.map((m: { text: string; mine: boolean }) => [m.text, m.mine])).toEqual([
      ['Salam, can you also check the shower?', false],
      ['My number is 0300 123 4567', false],
    ]);
    await as(sara, 'get', `/chats/${chatId}/messages`).expect(404);
  });

  it('marks notices read, one or all, only for their owner', async () => {
    const { items } = await notices(ali);
    await as(vendor, 'post', `/notifications/${items[0]!.id}/read`).expect(404);
    await as(ali, 'post', `/notifications/${items[0]!.id}/read`).expect(204);
    expect((await notices(ali)).items[0]!.read).toBe(true);
    await as(vendor, 'post', '/notifications/read').expect(204);
    expect((await notices(vendor)).unread).toBe(0);
  });

  it('pushes messages and notices to open tabs, and closes them on sign-out', async () => {
    const stranger = connect();
    await next(stranger, 'disconnect');

    const tab = connect(vendor);
    await next(tab, 'connect');
    const message = next<{ conversationId: string }>(tab, 'message:new');
    await as(ali, 'post', `/chats/${chatId}/messages`).send({ text: 'See you tomorrow.' }).expect(201);
    expect(await message).toEqual({ conversationId: chatId });

    const notice = next<{ link: string }>(tab, 'notification:new');
    await as(ali, 'post', `/bookings/${booking}/cancel`).send({ reason: 'Fixed it myself' }).expect(200);
    expect(await notice).toEqual({ link: `/vendor/requests/${booking}` });

    // Signing out from another tab of the same session closes the socket.
    const closed = next(tab, 'disconnect');
    await as(vendor, 'post', '/auth/sign-out').expect(204);
    await closed;
  });

  it('sends each reminder once and closes requests nobody answered', async () => {
    const service = app.get(RemindersService);
    // Only this test's bookings: other test files and local data share the database.
    const reminders = { run: (now?: Date) => service.run(now, { vendorId }) };
    const vendorNotices = () => db.notification.findMany({ where: { userId: vendorId }, orderBy: { createdAt: 'desc' } });

    // A request waiting more than two hours gets one reminder.
    const waiting = (await book(sara, days[2]!).expect(201)).body.id as number;
    await db.booking.update({ where: { number: waiting }, data: { createdAt: new Date(Date.now() - 3 * HOUR) } });
    await reminders.run();
    await reminders.run();
    expect((await vendorNotices()).filter((n) => n.title === 'A customer is waiting')).toHaveLength(1);

    // A confirmed visit is remembered by both sides once, the day before.
    const visit = (await book(ali, days[3]!, '14:00').expect(201)).body.id as number;
    await db.booking.update({ where: { number: visit }, data: { status: 'confirmed' } });
    const start = (await db.booking.findUniqueOrThrow({ where: { number: visit } })).visitStart;
    const dayBefore = new Date(start.getTime() - 2 * HOUR);
    await reminders.run(dayBefore);
    await reminders.run(dayBefore);
    const reminded = await db.notification.findMany({ where: { title: 'Visit reminder', link: { contains: String(visit) } } });
    expect(reminded.map((n) => n.link).sort((a, b) => String(a).localeCompare(String(b)))).toEqual([`/dashboard/bookings/${visit}`, `/vendor/requests/${visit}`]);

    // Once its visit time has passed, an unanswered request is closed for both sides.
    const late = (await db.booking.findUniqueOrThrow({ where: { number: waiting } })).visitStart;
    await reminders.run(new Date(late.getTime() + 60_000));
    const closed = await db.booking.findUniqueOrThrow({ where: { number: waiting }, include: { events: true } });
    expect(closed).toMatchObject({ status: 'cancelled', cancelReason: 'The professional did not reply before the visit time.' });
    expect(closed.events.at(-1)?.text).toBe('Closed: the professional did not reply in time.');
    expect(await db.notification.count({ where: { title: 'Request closed', link: { contains: String(waiting) } } })).toBe(2);
  });
});
