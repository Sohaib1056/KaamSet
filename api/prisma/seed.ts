// Local development data: the starting places, categories and settings, plus three sign-in accounts.
// Run: npm run db:seed. It wipes every table first, so never run it against a live database.
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { addStartingData } from './starting-data.js';

if (process.env.NODE_ENV === 'production') throw new Error('The seed wipes data: it never runs in production.');

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

/** The three sample accounts sign in with this password (local development only). */
const SAMPLE_PASSWORD = 'KaamSet@123';

async function wipe() {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename NOT IN ('_prisma_migrations', 'spatial_ref_sys')`;
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);
  // Same starting numbers as the first migration.
  await db.$executeRawUnsafe(`ALTER SEQUENCE "bookings_number_seq" RESTART WITH 1001`);
  await db.$executeRawUnsafe(`ALTER SEQUENCE "quote_requests_number_seq" RESTART WITH 201`);
  await db.$executeRawUnsafe(`ALTER SEQUENCE "job_posts_number_seq" RESTART WITH 301`);
  await db.$executeRawUnsafe(`ALTER SEQUENCE "complaints_number_seq" RESTART WITH 51`);
}

async function main() {
  await wipe();
  // The same hasher the API signs in with.
  const passwordHash = await new PasswordHasher().hash(SAMPLE_PASSWORD);

  const { areaId } = await addStartingData(db);

  // Sign-in accounts. Emails use example.com, which can never belong to a real person.
  // The vendor has no profile yet, so signing in starts the vendor setup.
  const account = (name: string, email: string, phone: string, role: 'customer' | 'vendor' | 'admin', areaId?: string) =>
    db.user.create({ data: { name, email, phone, role, passwordHash, areaId, settings: { create: {} } } });

  const admin = await account('KaamSet admin', 'admin@example.com', '03000000001', 'admin');
  await db.adminMember.create({ data: { userId: admin.id, role: 'owner' } });
  await account('Ali Raza', 'customer@example.com', '03001111111', 'customer', areaId['Satellite Town']);
  await account('Imran Aslam', 'vendor@example.com', '03002222201', 'vendor');

  console.log(`Seeded places, categories and 3 accounts: admin@example.com, customer@example.com, vendor@example.com. Password: ${SAMPLE_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
