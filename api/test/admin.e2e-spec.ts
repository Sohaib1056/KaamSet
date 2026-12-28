import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { setupApp } from '../src/setup.js';

// Runs against the local database with files kept in memory.
// Every account it makes uses this domain, and it all is deleted afterwards.
const DOMAIN = '@admin-e2e.test';
const ORIGIN = 'http://localhost:3000';
const PASSWORD = 'Start1234';
const run = Date.now().toString(36);
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5b5a48b0000000049454e44ae426082',
  'hex',
);

describe('Admin portal (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let owner: string; // session cookies
  let support: string;
  let checks: string;
  let vendor: string;
  let ali: string;
  let vendorId: string;
  let aliId: string;
  let serviceId: string;
  let job: number;
  let savedSettings: { key: string; value: unknown }[]; // the real settings, put back afterwards

  const http = () => request(app.getHttpServer());
  const as = (cookie: string, method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string) =>
    http()[method](`/api/v1${path}`).set('Origin', ORIGIN).set('Cookie', cookie);
  const email = (name: string) => `${name}.${run}${DOMAIN}`;
  const cookieOf = (res: request.Response) => [res.headers['set-cookie'] ?? []].flat().find((c) => c.includes('sid='))!.split(';')[0]!;
  const phone = () => `037${String(Date.now() + Math.floor(Math.random() * 1e6)).slice(-8)}`;

  async function register(role: 'vendor' | 'customer', name: string) {
    const res = await http()
      .post('/api/v1/auth/register')
      .set('Origin', ORIGIN)
      .send({ role, name, email: email(name.split(' ')[0]!.toLowerCase()), phone: phone(), password: PASSWORD })
      .expect(201);
    return { cookie: cookieOf(res), id: res.body.user.id as string };
  }

  const signIn = async (address: string) =>
    cookieOf(await http().post('/api/v1/auth/sign-in').set('Origin', ORIGIN).send({ email: address, password: PASSWORD }).expect(200));

  async function admin(name: string, role: 'owner' | 'support' | 'checks') {
    const passwordHash = await app.get(PasswordHasher).hash(PASSWORD);
    const u = await db.user.create({ data: { role: 'admin', name, email: email(name.toLowerCase()), passwordHash } });
    await db.adminMember.create({ data: { userId: u.id, role } });
    return signIn(u.email);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(STORAGE_MODULE_OPTIONS)
      .useValue({ default: 'private', disks: { photos: new InMemoryDisk(), private: new InMemoryDisk() } })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(PrismaService);
    savedSettings = await db.setting.findMany({ select: { key: true, value: true } });

    owner = await admin('Owner', 'owner');
    support = await admin('Support', 'support');
    checks = await admin('Checks', 'checks');
    ({ cookie: vendor, id: vendorId } = await register('vendor', 'Imran Test'));
    ({ cookie: ali, id: aliId } = await register('customer', 'Ali Test'));

    const photo = (await as(vendor, 'post', '/files').attach('file', PNG, 'me.png').expect(201)).body.key as string;
    await as(vendor, 'put', '/vendor/profile')
      .send({
        name: 'Imran Test', business: '', category: 'plumbing', experienceYears: 4,
        about: 'I fix leaks and fit taps and pipes in homes across the city.', whatsapp: '0300 7654321',
        areas: ['Model Town'], workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        opensAt: '08:00', closesAt: '20:00', visitTimes: ['10:00'], photo, takingWork: true,
      })
      .expect(200);
    serviceId = (
      await as(vendor, 'post', '/vendor/services')
        .send({
          title: 'Bathroom tap fitting', category: 'plumbing',
          description: 'New kitchen and bathroom taps fitted, old ones removed, and every joint checked for leaks.',
          includes: [], workPlaces: ['home'], duration: '1 to 2 hours', priceLevel: 'budget', photos: [photo],
        })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    const users = { email: { endsWith: DOMAIN } };
    for (const { key, value } of savedSettings) await db.setting.update({ where: { key }, data: { value: value as object, updatedById: null } });
    await db.auditLog.deleteMany({ where: { admin: users } });
    await db.planPayment.deleteMany({ where: { recordedBy: users } });
    await db.boost.deleteMany({ where: { createdBy: users } });
    await db.complaint.deleteMany({ where: { raisedBy: users } });
    await db.review.deleteMany({ where: { customer: users } });
    await db.cashRecord.deleteMany({ where: { vendor: { user: users } } });
    await db.booking.deleteMany({ where: { customer: users } });
    await db.category.deleteMany({ where: { name: { startsWith: `Test ${run}` } } });
    await db.area.deleteMany({ where: { city: { name: { startsWith: `Test ${run}` } } } });
    await db.city.deleteMany({ where: { name: { startsWith: `Test ${run}` } } });
    await db.adminMember.deleteMany({ where: { user: users } });
    await db.user.deleteMany({ where: users });
    await app.close();
  });

  it('lets each admin role open only its own pages', async () => {
    expect((await as(owner, 'get', '/admin/me').expect(200)).body).toMatchObject({ role: 'Owner', areas: expect.arrayContaining(['settings', 'cash']) });
    expect((await as(support, 'get', '/admin/me').expect(200)).body.areas).not.toContain('settings');
    await as(ali, 'get', '/admin/me').expect(403);
    await as(vendor, 'get', '/admin/dashboard').expect(403);
    await as(support, 'get', '/admin/settings').expect(403);
    await as(support, 'get', '/admin/verification').expect(403);
    await as(checks, 'get', '/admin/customers').expect(403);
    await as(checks, 'get', '/admin/services').expect(200);
    await as(support, 'get', '/admin/vendors').expect(200);
    const dash = await as(checks, 'get', '/admin/dashboard').expect(200);
    expect(dash.body).toMatchObject({ customers: { total: expect.any(Number) }, byPlan: expect.any(Array) });
  });

  it('approves a service and turns a paid plan on by hand', async () => {
    const queue = await as(checks, 'get', '/admin/services').expect(200);
    expect(queue.body.find((s: { id: string }) => s.id === serviceId)).toMatchObject({ title: 'Bathroom tap fitting', plan: 'Basic' });
    await as(checks, 'post', `/admin/services/${serviceId}/decision`).send({ decision: 'changes', note: 'short' }).expect(400);
    await as(checks, 'post', `/admin/services/${serviceId}/decision`).send({ decision: 'approve' }).expect(204);
    expect((await db.service.findUniqueOrThrow({ where: { id: serviceId } })).status).toBe('live');

    await as(vendor, 'post', '/vendor/plan/requests').send({ item: 'verified' }).expect(201);
    const req = (await as(owner, 'get', '/admin/plan-requests').expect(200)).body.find((r: { vendorId: string }) => r.vendorId === vendorId);
    expect(req).toMatchObject({ wants: 'Verified', current: 'Basic', state: 'New' });
    await as(support, 'post', `/admin/plan-requests/${req.id}`).send({ state: 'done' }).expect(403);
    await as(owner, 'post', `/admin/plan-requests/${req.id}`).send({ state: 'contacted' }).expect(201);
    await as(owner, 'post', `/admin/plan-requests/${req.id}`).send({ state: 'done' }).expect(201);
    await as(owner, 'post', `/admin/plan-requests/${req.id}`).send({ state: 'declined' }).expect(409);
    const profile = await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } });
    expect(profile.plan).toBe('verified');
    expect(profile.planUntil!.getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);

    // The fee is written down by hand; a transfer needs its transaction ID.
    const bad = await as(owner, 'post', '/admin/payments').send({ vendorId, item: 'verified', amount: 999, method: 'jazzcash' }).expect(400);
    expect(bad.body.error.fields).toHaveProperty('transactionId');
    const paid = await as(owner, 'post', '/admin/payments').send({ vendorId, item: 'verified', amount: 999, method: 'cash_at_office' }).expect(201);
    expect((await as(owner, 'get', '/admin/payments').expect(200)).body[0]).toMatchObject({ id: paid.body.id, amount: 999, method: 'Cash at office', by: 'Owner' });

    const vendorPage = await as(support, 'get', `/admin/vendors/${vendorId}`).expect(200);
    expect(vendorPage.body).toMatchObject({ plan: 'Verified', state: 'Active' });
    expect((await as(owner, 'get', '/admin/audit').expect(200)).body.length).toBeGreaterThan(0);
  });

  it('settles a disputed amount and hides a review that breaks the rules', async () => {
    const day = (await http().get(`/api/v1/vendors/${(await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).slug}/availability`).expect(200)).body.days[1].date;
    job = (
      await as(ali, 'post', '/bookings')
        .send({ vendor: (await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).slug, service: 'bathroom-tap-fitting', date: day, time: '10:00', area: 'Model Town', address: 'House 1, Street 2, Model Town', details: 'Tap leaks.' })
        .expect(201)
    ).body.id;

    // Waiting request: support can nudge the vendor.
    const nudged = await as(support, 'post', `/admin/bookings/${job}/remind`).send({ about: 'reply' }).expect(200);
    expect(nudged.body.events.at(-1).text).toContain('reminder');
    await as(vendor, 'post', `/vendor/bookings/${job}/accept`).expect(200);
    await as(vendor, 'post', `/vendor/bookings/${job}/start`).expect(200);
    await as(vendor, 'post', `/vendor/bookings/${job}/complete`).send({ cash: 2000 }).expect(200);

    const raised = await as(ali, 'post', '/complaints').send({ booking: job, reason: 'Asked for more money than agreed', text: 'Agreed 1,500 but paid 2,000.' }).expect(201);
    const number = Number(raised.body.ref.slice(2));
    expect((await as(owner, 'get', '/admin/cash').expect(200)).body.find((c: { job: number }) => c.job === job)).toMatchObject({ state: 'Disputed', amount: 2000 });

    await as(support, 'post', `/admin/complaints/${number}/review`).expect(201);
    await as(support, 'post', `/admin/complaints/${number}/notes`).send({ text: 'Called both. Vendor agrees to return 500.' }).expect(201);
    await as(support, 'post', `/admin/complaints/${number}/resolve`).send({ outcome: 'Not a real outcome', note: 'Vendor returned PKR 500.' }).expect(400);
    const done = await as(support, 'post', `/admin/complaints/${number}/resolve`).send({ outcome: 'Talked to both, problem solved', note: 'Vendor returned PKR 500 in cash.' }).expect(201);
    expect(done.body).toMatchObject({ state: 'Resolved', outcome: 'Talked to both, problem solved' });
    expect(done.body.notes).toHaveLength(3);
    expect((await db.cashRecord.findFirstOrThrow({ where: { booking: { number: job } } })).state).toBe('recorded');
    expect((await as(support, 'post', `/admin/complaints/${number}/reopen`).expect(201)).body.state).toBe('In review');

    await as(ali, 'post', `/bookings/${job}/review`).send({ rating: 1, text: 'Call me on 0300 1234567 instead.' }).expect(201);
    const review = (await as(support, 'get', '/admin/reviews').expect(200)).body.find((r: { job: number }) => r.job === job);
    await as(support, 'post', `/admin/reviews/${review.id}/hide`).send({ reason: 'Has phone numbers or links' }).expect(204);
    expect(await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).toMatchObject({ reviewCount: 0 });
    await as(support, 'post', `/admin/reviews/${review.id}/hide`).send({ reason: 'Has phone numbers or links' }).expect(409);
    await as(support, 'post', `/admin/reviews/${review.id}/show`).expect(204);
    expect(await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).toMatchObject({ reviewCount: 1, ratingAvg: 1 });
  });

  it('blocks a customer, who is signed out at once', async () => {
    const list = await as(support, 'get', '/admin/customers').expect(200);
    expect(list.body.find((c: { id: string }) => c.id === aliId)).toMatchObject({ bookings: 1, reviews: 1, state: 'Active' });
    await as(support, 'post', `/admin/customers/${aliId}/block`).send({ reason: 'no' }).expect(400);
    await as(support, 'post', `/admin/customers/${aliId}/block`).send({ reason: 'Shared phone numbers in reviews again.' }).expect(200);
    await as(ali, 'get', '/bookings').expect(401);
    const page = await as(support, 'get', `/admin/customers/${aliId}`).expect(200);
    expect(page.body).toMatchObject({ state: 'Blocked', history: [{ number: job }] });
    await as(support, 'post', `/admin/customers/${aliId}/unblock`).expect(200);
    ali = await signIn(email('ali'));
  });

  it('keeps the category list, settings and team', async () => {
    const made = await as(owner, 'post', '/admin/categories').send({ name: `Test ${run} Welding`, group: 'Construction', trade: 'Welder' }).expect(201);
    await as(owner, 'post', '/admin/categories').send({ name: `test ${run} welding`, group: 'Construction' }).expect(409);
    // A new category is hidden from customers, but vendors can already choose it.
    expect((await http().get('/api/v1/categories').expect(200)).body.some((c: { slug: string }) => c.slug === made.body.slug)).toBe(false);
    expect((await as(vendor, 'get', '/vendor/categories').expect(200)).body.find((c: { slug: string }) => c.slug === made.body.slug)).toMatchObject({ shown: false });
    await as(owner, 'patch', `/admin/categories/${made.body.slug}`).send({ trade: 'Welding expert' }).expect(204);
    await as(owner, 'patch', `/admin/categories/${made.body.slug}`).send({ shown: true }).expect(204);
    expect((await as(owner, 'get', '/admin/categories').expect(200)).body.find((c: { slug: string }) => c.slug === made.body.slug)).toMatchObject({ shown: true, vendors: 0, trade: 'Welding expert' });

    // Cities: rename one, and put an area on the map.
    const cities = await as(owner, 'post', '/admin/cities').send({ name: `Test ${run} Town` }).expect(201);
    const town = cities.body.find((c: { name: string }) => c.name === `Test ${run} Town`);
    const renamed = await as(owner, 'patch', `/admin/cities/${town.id}`).send({ name: `Test ${run} City` }).expect(200);
    expect(renamed.body.some((c: { name: string }) => c.name === `Test ${run} City`)).toBe(true);
    const withArea = await as(owner, 'post', `/admin/cities/${town.id}/areas`).send({ name: 'Test Bazaar', centre: { lat: 31.42, lng: 73.08 } }).expect(201);
    const area = withArea.body.find((c: { id: string }) => c.id === town.id).areas[0];
    expect(area).toMatchObject({ name: 'Test Bazaar', onMap: true });
    await as(owner, 'patch', `/admin/areas/${area.id}`).send({ centre: { lat: 10, lng: 10 } }).expect(400); // outside Pakistan

    // The real settings are put back as they were after the tests.
    const settings = (await as(owner, 'get', '/admin/settings').expect(200)).body;
    const saved = await as(owner, 'put', '/admin/settings').send({ ...settings, prices: { ...settings.prices, boost: 600 } }).expect(200);
    expect(saved.body.prices.boost).toBe(600);
    // The website reads contact details and prices without signing in, and nothing else.
    const site = await http().get('/api/v1/settings').expect(200);
    expect(site.body).toEqual({ contact: saved.body.contact, prices: saved.body.prices });
    await as(owner, 'put', '/admin/settings').send({ ...settings, prices: { ...settings.prices, boost: 5 } }).expect(400);

    const team = await as(owner, 'post', '/admin/team').send({ name: 'New Helper', email: email('helper'), role: 'support' }).expect(201);
    const helper = team.body.find((m: { email: string }) => m.email === email('helper'));
    expect(helper).toMatchObject({ role: 'Support', you: false });
    await as(owner, 'post', '/admin/team').send({ name: 'New Helper', email: email('helper'), role: 'support' }).expect(400);
    const me = team.body.find((m: { you: boolean }) => m.you);
    await as(owner, 'delete', `/admin/team/${me.id}`).expect(409);
    const left = await as(owner, 'delete', `/admin/team/${helper.id}`).expect(200);
    expect(left.body.find((m: { id: string }) => m.id === helper.id)).toBeUndefined();
  });
});
