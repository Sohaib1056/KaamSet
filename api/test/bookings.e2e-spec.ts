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
const DOMAIN = '@bookings-e2e.test';
const ORIGIN = 'http://localhost:3000';
const run = Date.now().toString(36);
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5b5a48b0000000049454e44ae426082',
  'hex',
);

type Day = { date: string; slots: { time: string; free: boolean }[] };

describe('Bookings, quotes, job posts and saved professionals (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let vendor: string; // session cookies
  let ali: string;
  let sara: string;
  let vendorId: string;
  let slug: string;
  let days: Day[];
  let job: number; // the finished job from the first booking test

  const http = () => request(app.getHttpServer());
  const as = (cookie: string, method: 'get' | 'post' | 'put' | 'delete', path: string) =>
    http()[method](`/api/v1${path}`).set('Origin', ORIGIN).set('Cookie', cookie);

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
      vendor: slug,
      service: 'kitchen-tap-fitting',
      date,
      time,
      area: 'Model Town',
      address: 'House 12, Street 4, Model Town',
      details: 'Kitchen tap drips all night.',
      location: { lat: 32.158, lng: 74.183 },
    });

  beforeAll(async () => {
    const photos = new InMemoryDisk();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(STORAGE_MODULE_OPTIONS)
      .useValue({ default: 'private', disks: { photos, private: new InMemoryDisk() } })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(PrismaService);

    ({ cookie: vendor, id: vendorId } = await register('vendor', 'Nabeel Test'));
    ({ cookie: ali } = await register('customer', 'Ali Test'));
    ({ cookie: sara } = await register('customer', 'Sara Test'));

    // A public plumber who works every day and visits at 10 AM and 2 PM.
    const photo = (await as(vendor, 'post', '/files').attach('file', PNG, 'me.png').expect(201)).body.key as string;
    const profile = await as(vendor, 'put', '/vendor/profile')
      .send({
        name: 'Nabeel Test', business: '', category: 'plumbing', experienceYears: 4,
        about: 'I fix leaks and fit taps and pipes in homes across the city.', whatsapp: '0300 7654321',
        areas: ['Model Town'], workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        opensAt: '08:00', closesAt: '20:00', visitTimes: ['14:00', '10:00'], photo, takingWork: true,
        location: { lat: 32.1585, lng: 74.1832 },
      })
      .expect(200);
    slug = profile.body.slug;
    await as(vendor, 'post', '/vendor/services')
      .send({
        title: 'Kitchen tap fitting', category: 'plumbing',
        description: 'New kitchen and bathroom taps fitted, old ones removed, and every joint checked for leaks.',
        includes: [], workPlaces: ['home'], duration: '1 to 2 hours', priceLevel: 'budget', photos: [photo],
      })
      .expect(201);
    await db.service.updateMany({ where: { vendorId }, data: { status: 'live' } });
  });

  afterAll(async () => {
    const users = { email: { endsWith: DOMAIN } };
    const theirs = { OR: [{ customer: users }, { vendor: { user: users } }] };
    await db.complaint.deleteMany({ where: { raisedBy: users } });
    await db.review.deleteMany({ where: { customer: users } });
    await db.cashRecord.deleteMany({ where: { vendor: { user: users } } });
    await db.profileView.deleteMany({ where: { vendor: { user: users } } });
    await db.conversation.deleteMany({ where: { customer: users } });
    await db.booking.deleteMany({ where: theirs });
    await db.quoteRequest.deleteMany({ where: { customer: users } });
    await db.jobPost.deleteMany({ where: { customer: users } });
    await db.user.deleteMany({ where: users });
    await app.close();
  });

  it('shows the shop pin in search results, for the map', async () => {
    const found = await request(app.getHttpServer()).get('/api/v1/vendors?area=Model%20Town').expect(200);
    expect(found.body.find((v: { id: string }) => v.id === slug)).toMatchObject({ location: { lat: 32.1585, lng: 74.1832 } });
  });

  it('shows two weeks of visit times on the public profile', async () => {
    const res = await http().get(`/api/v1/vendors/${slug}/availability`).expect(200);
    expect(res.body).toMatchObject({ takingWork: true, fullyBooked: false, visitHours: 2 });
    expect(res.body.days).toHaveLength(14);
    expect(res.body.days[1].slots.map((s: { time: string }) => s.time)).toEqual(['10:00', '14:00']);
    expect(res.body.days[1].slots.every((s: { free: boolean }) => s.free)).toBe(true);
    days = res.body.days;
  });

  it('runs a job from request to done', async () => {
    const tomorrow = days[1]!.date;
    await as(vendor, 'post', '/bookings').send({}).expect(403);
    expect((await book(ali, tomorrow, '12:00').expect(400)).body.error.fields).toHaveProperty('time');

    const asked = await book(ali, tomorrow).expect(201);
    expect(asked.body).toMatchObject({ status: 'requested', ref: `J-${asked.body.id}`, vendor: { id: slug, phone: null } });
    await book(ali, tomorrow).expect(409);
    const n = asked.body.id as number;

    // Before accepting, the vendor sees no address or phone, and only a short name.
    const inbox = await as(vendor, 'get', '/vendor/bookings').expect(200);
    expect(inbox.body.monthly).toEqual({ used: 1, limit: 3 });
    expect(inbox.body.bookings[0]).toMatchObject({ id: n, address: null, location: null, customer: { name: 'Ali T.', phone: null } });

    // Two people may ask for the same time; once one is accepted, the time is taken.
    const other = (await book(sara, tomorrow).expect(201)).body.id as number;
    const accepted = await as(vendor, 'post', `/vendor/bookings/${n}/accept`).expect(200);
    expect(accepted.body).toMatchObject({
      status: 'confirmed',
      address: 'House 12, Street 4, Model Town',
      location: { lat: 32.158, lng: 74.183 }, // the home pin, for directions
      customer: { name: 'Ali Test' },
    });
    expect((await as(vendor, 'post', `/vendor/bookings/${other}/accept`).expect(409)).body.error.message).toContain('already have a confirmed visit');
    await as(vendor, 'post', `/vendor/bookings/${other}/decline`).send({ reason: 'Busy at that time' }).expect(200);
    const after = await http().get(`/api/v1/vendors/${slug}/availability`).expect(200);
    expect(after.body.days[1].slots[0]).toEqual({ time: '10:00', free: false });

    // The customer sees the phone once accepted, and cannot see other people's bookings.
    expect((await as(ali, 'get', `/bookings/${n}`).expect(200)).body.vendor.phone).toMatch(/^038/);
    await as(sara, 'get', `/bookings/${n}`).expect(404);

    await as(vendor, 'post', `/vendor/bookings/${n}/complete`).send({ cash: 1200 }).expect(409);
    await as(vendor, 'post', `/vendor/bookings/${n}/start`).expect(200);
    await as(ali, 'post', `/bookings/${n}/cancel`).send({ reason: 'Changed my mind' }).expect(409);
    await as(vendor, 'post', `/vendor/bookings/${n}/price`).send({ amount: 1200 }).expect(200);
    await as(vendor, 'post', `/vendor/bookings/${n}/complete`).send({ cash: 1200, material: 1500 }).expect(400);
    const done = await as(vendor, 'post', `/vendor/bookings/${n}/complete`).send({ cash: 1500, material: 300 }).expect(200);
    expect(done.body).toMatchObject({ status: 'completed', agreedPrice: 1200, cash: { amount: 1500, material: 300, state: 'recorded' } });
    job = n;
    expect(done.body.events.map((e: { text: string }) => e.text)).toEqual([
      'Booking requested.',
      'Accepted. The visit is confirmed.',
      'Work started.',
      'Price agreed: PKR 1,200.',
      'Work done. Cash received: PKR 1,500.',
    ]);
    expect((await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).jobsDone).toBe(1);
  });

  it('after the job: cash, review and reply, problems and the vendor numbers', async () => {
    // The vendor can correct the cash; the customer sees what they paid.
    const fixed = await as(vendor, 'post', `/vendor/bookings/${job}/cash`).send({ cash: 1400 }).expect(200);
    expect(fixed.body.cash).toEqual({ amount: 1400, material: null, state: 'recorded' });
    const seen = await as(ali, 'get', `/bookings/${job}`).expect(200);
    expect(seen.body).toMatchObject({ cashPaid: 1400, canReview: true, review: null, problem: null });

    const earnings = await as(vendor, 'get', '/vendor/earnings').expect(200);
    expect(earnings.body).toEqual([expect.objectContaining({ job, daysAgo: 0, customer: 'Ali T.', service: 'Kitchen tap fitting', amount: 1400, material: null })]);

    // One review per finished job, only by its customer; the profile rating follows it.
    await as(sara, 'post', `/bookings/${job}/review`).send({ rating: 5, text: 'Great work, very tidy.' }).expect(404);
    expect((await as(ali, 'post', `/bookings/${job}/review`).send({ rating: 6, text: 'Great work, very tidy.' }).expect(400)).body.error.fields).toHaveProperty('rating');
    await as(ali, 'post', `/bookings/${job}/review`).send({ rating: 4, text: 'Good work, came on time.' }).expect(201);
    await as(ali, 'post', `/bookings/${job}/review`).send({ rating: 5, text: 'Trying to review twice.' }).expect(409);
    expect(await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).toMatchObject({ ratingAvg: 4, reviewCount: 1 });

    const mine = await as(vendor, 'get', '/vendor/reviews').expect(200);
    expect(mine.body).toEqual([expect.objectContaining({ job, customer: 'Ali T.', rating: 4, reply: null, reported: false })]);
    const id = mine.body[0].id as string;
    await as(ali, 'get', '/vendor/reviews').expect(403);
    await as(vendor, 'post', `/vendor/reviews/${id}/reply`).send({ text: 'Thank you, Ali!' }).expect(200);
    await as(vendor, 'post', `/vendor/reviews/${id}/report`).send({ reason: 'Something else' }).expect(400);
    expect((await as(vendor, 'post', `/vendor/reviews/${id}/report`).send({ reason: 'Wrong facts about the job' }).expect(200)).body.reported).toBe(true);
    await as(vendor, 'post', `/vendor/reviews/${id}/report`).send({ reason: 'Other' }).expect(409);

    // A reported review stays up (with the reply) until the team decides.
    const profile = await http().get(`/api/v1/vendors/${slug}`).expect(200);
    expect(profile.body.reviewList).toEqual([expect.objectContaining({ name: 'Ali T.', rating: 4, reply: 'Thank you, Ali!' })]);
    expect((await as(ali, 'get', `/bookings/${job}`).expect(200)).body).toMatchObject({ canReview: false, review: { rating: 4, reply: 'Thank you, Ali!' } });

    // Problems: each side reports with its own reasons, once while open.
    await as(ali, 'post', '/complaints').send({ booking: job, reason: 'Customer did not pay', text: 'Wrong reason for a customer.' }).expect(400);
    const raised = await as(ali, 'post', '/complaints').send({ booking: job, reason: 'Asked for more money than agreed', text: 'Agreed 1,200 but was asked for more.' }).expect(201);
    expect(raised.body).toMatchObject({ ref: expect.stringMatching(/^R-\d+$/), state: 'open', booking: { number: job } });
    await as(ali, 'post', '/complaints').send({ booking: job, reason: 'Other', text: 'Reporting the same job again.' }).expect(409);
    await as(sara, 'post', '/complaints').send({ booking: job, reason: 'Other', text: 'Not my booking at all.' }).expect(404);
    await as(vendor, 'post', '/complaints').send({ booking: job, reason: 'Rude or unsafe behaviour', text: 'The customer shouted at me.' }).expect(201);
    expect((await db.complaint.findFirstOrThrow({ where: { raisedById: vendorId } })).urgent).toBe(true);
    expect((await as(ali, 'get', `/bookings/${job}`).expect(200)).body.problem).toMatchObject({ ref: raised.body.ref, state: 'open' });
    expect((await as(ali, 'get', '/complaints').expect(200)).body).toHaveLength(1);

    // Profile views feed Analytics; the dashboard shows this month's requests.
    await http().post(`/api/v1/vendors/${slug}/views`).set('Origin', ORIGIN).send({ source: 'search' }).expect(204);
    await http().post(`/api/v1/vendors/${slug}/views`).set('Origin', ORIGIN).send({ source: 'nonsense', service: 'kitchen-tap-fitting' }).expect(204);
    await http().post('/api/v1/vendors/nobody-here/views').set('Origin', ORIGIN).send({ source: 'search' }).expect(404);
    const stats = await as(vendor, 'get', '/vendor/analytics?days=7').expect(200);
    expect(stats.body).toMatchObject({ views: 2, requests: 2, accepted: 1, done: 1, areas: [{ name: 'Model Town', requests: 2 }] });
    expect(stats.body.daily).toHaveLength(7);
    expect(stats.body.services[0]).toMatchObject({ title: 'Kitchen tap fitting', views: 1, requests: 2, done: 1 });
    expect(stats.body.sources).toEqual(expect.arrayContaining([{ label: 'Search results', share: 50 }]));
    expect(typeof stats.body.replyMins).toBe('number');
    await as(vendor, 'get', '/vendor/analytics?days=9').expect(400);
    expect((await as(vendor, 'get', '/vendor/analytics?days=30').expect(200)).body.daily).toHaveLength(6);

    const home = await as(vendor, 'get', '/vendor/dashboard').expect(200);
    expect(home.body).toMatchObject({ plan: 'basic', stats: { views: 2, requests: { used: 2, limit: 3 }, rating: 4, reviews: 1, services: { live: 1 } } });
    expect(home.body.steps.find((s: { label: string }) => s.label === 'Add a service').done).toBe(true);
  });

  it('gives a Basic vendor 3 booking requests a month', async () => {
    const asked = (await book(sara, days[2]!.date).expect(201)).body.id as number; // the third this month
    const full = await book(sara, days[3]!.date).expect(409);
    expect(full.body.error.message).toContain('no booking requests left this month');
    expect((await http().get(`/api/v1/vendors/${slug}/availability`).expect(200)).body.fullyBooked).toBe(true);

    // The customer may cancel until the work starts.
    const cancelled = await as(sara, 'post', `/bookings/${asked}/cancel`).send({ reason: 'Found someone else' }).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', cancelledBy: 'customer', cancelReason: 'Found someone else' });

    // Paid plans have no limit.
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'verified' } });
    await book(sara, days[3]!.date).expect(201);
    expect((await as(vendor, 'get', '/vendor/bookings').expect(200)).body.monthly).toEqual({ used: 4, limit: null });
  });

  it('answers a quote request once', async () => {
    const photo = (await as(ali, 'post', '/files').attach('file', PNG, 'tap.png').expect(201)).body.key as string;
    const body = { vendor: slug, service: 'kitchen-tap-fitting', area: 'Model Town', whenNeeded: 'This week', details: 'Two taps leak and one needs a new washer.', photos: [photo] };
    await as(ali, 'post', '/quotes').send({ ...body, photos: ['vendors/someone/else.png'] }).expect(400);
    const asked = await as(ali, 'post', '/quotes').send(body).expect(201);
    await as(ali, 'post', '/quotes').send(body).expect(409);

    const n = asked.body.id as number;
    expect((await as(vendor, 'get', '/vendor/quotes').expect(200)).body[0]).toMatchObject({ id: n, customer: 'Ali T.', state: 'new' });
    await as(vendor, 'post', `/vendor/quotes/${n}/reply`).send({ from: 1500, to: 1000, message: 'Depends on the taps.', needsVisit: true }).expect(400);
    await as(vendor, 'post', `/vendor/quotes/${n}/reply`).send({ from: 1000, to: 1500, message: 'Depends on the taps.', needsVisit: true }).expect(200);
    await as(vendor, 'post', `/vendor/quotes/${n}/decline`).send({ reason: 'Too busy' }).expect(409);

    const mine = await as(ali, 'get', '/quotes').expect(200);
    expect(mine.body[0]).toMatchObject({ state: 'replied', reply: { from: 1000, to: 1500, needsVisit: true }, vendor: { id: slug } });
  });

  it('takes offers on job posts from paid vendors, and lets the customer choose one', async () => {
    const post = await as(ali, 'post', '/job-posts')
      .send({ category: 'plumbing', area: 'Model Town', title: 'Replace bathroom pipes', details: 'Old iron pipes leak inside the wall of one bathroom.', whenNeeded: 'This week', budget: 20000, photos: [] })
      .expect(201);
    const n = post.body.id as number;
    const offer = { message: 'I can change them to PPR pipes in two days.', estimateFrom: 18000, estimateTo: 24000, canStart: 'Tomorrow' };

    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'basic' } });
    expect((await as(vendor, 'get', '/vendor/job-board').expect(200)).body.locked).toBe(true);
    await as(vendor, 'post', `/vendor/job-board/${n}/offer`).send(offer).expect(403);

    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'verified' } });
    const board = await as(vendor, 'get', '/vendor/job-board').expect(200);
    const job = board.body.jobs.find((j: { id: number }) => j.id === n);
    expect(job).toMatchObject({ customer: 'Ali T.', offers: 0, myOffer: null });
    expect(job.distanceKm).toBeLessThan(1); // the shop pin is in Model Town, where the job is
    await as(vendor, 'post', `/vendor/job-board/${n}/offer`).send(offer).expect(201);
    await as(vendor, 'post', `/vendor/job-board/${n}/offer`).send(offer).expect(409);

    const mine = await as(ali, 'get', `/job-posts/${n}`).expect(200);
    const offerId = mine.body.offers[0].id as string;
    expect(mine.body.offers[0]).toMatchObject({ estimate: [18000, 24000], vendor: { id: slug, name: 'Nabeel Test' } });
    const hired = await as(ali, 'post', `/job-posts/${n}/offers/${offerId}/accept`).expect(200);
    expect(hired.body).toMatchObject({ status: 'hired', offers: [{ status: 'accepted' }] });
    await as(ali, 'post', `/job-posts/${n}/close`).expect(409);
    await as(sara, 'get', `/job-posts/${n}`).expect(404);
  });

  it('saves professionals for later', async () => {
    await as(ali, 'put', `/saved/${slug}`).expect(204);
    await as(ali, 'put', `/saved/${slug}`).expect(204);
    expect((await as(ali, 'get', '/saved').expect(200)).body.map((v: { id: string }) => v.id)).toEqual([slug]);
    await as(ali, 'delete', `/saved/${slug}`).expect(204);
    expect((await as(ali, 'get', '/saved').expect(200)).body).toEqual([]);
    await as(vendor, 'get', '/saved').expect(403);
  });
});
