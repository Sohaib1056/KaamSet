# KaamSet backend plan

Version 1 · 23 Dec 2026 · Status: draft, waiting for approval

This plan connects the finished website (customer, vendor and admin portals) to a real backend.
It follows *Kamset Plan.pdf* section 10, with the changes the owner decided (see "Decisions").

---

## 1. Decisions

| Area | Choice | Note |
|---|---|---|
| API | **Node.js + NestJS + TypeScript** | REST API with OpenAPI (Swagger) docs |
| Database | **PostgreSQL + PostGIS** | Local Postgres for development. No Supabase. |
| Database access | **Prisma** + SQL migrations | Raw SQL only where PostGIS or locking needs it |
| Login | **Our own auth in NestJS** | argon2 passwords, JWT access token + refresh token |
| Sign in | **Email + password** for everyone (admin too). A 6-digit code is **emailed** only for forgot password | No paid SMS at the start (owner decision, Dec 2026); SMS can be added later |
| Email sending | A free email service (chosen by the owner later, e.g. Brevo or Resend) | Fake sender in development: the email is printed in the log |
| Files | **Cloudflare R2** | Public bucket (photos) + private bucket (CNIC, certificates) |
| Real time | **Socket.IO** | Chat, new booking alerts, notification bell |
| Background jobs | **Redis + BullMQ** | Reminders, email sending, retries |
| Money | **No online payments** | Cash goes to the vendor. Plans are activated by hand. |
| Prices | **No fixed or hourly prices** | Price is agreed per job. A price level is a guide only. |
| AI, ads | **On hold** | Not in this plan |

**Why one app (modular monolith):** one NestJS app with separate modules is simpler to build, test and host. A module can be split out later if it grows.

---

## 2. Architecture

A standard, professional NestJS layout. Every business area is its own module with clear
boundaries. Nothing is added that the system does not use.

```
api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/                  env loading and validation
│   ├── database/                PrismaModule + PrismaService
│   ├── common/
│   │   ├── decorators/          @CurrentUser, @Roles, @Public
│   │   ├── guards/              JwtAuthGuard, RolesGuard
│   │   ├── filters/             one error format for the whole API
│   │   └── interceptors/        response shape, logging
│   ├── integrations/
│   │   ├── mail/                email provider (fake one in development)
│   │   └── storage/             Cloudflare R2
│   ├── jobs/                    BullMQ queues and workers (emails, reminders, expiry)
│   └── modules/
│       ├── health/              /health and /ready checks
│       ├── auth/                sign up, sign in, tokens, password reset codes
│       ├── users/               account, profile, settings, block / suspend
│       ├── locations/           cities and areas
│       ├── categories/          categories and category requests
│       ├── vendors/             vendor profile, public search (PostGIS), analytics
│       ├── services/            vendor services and approvals
│       ├── portfolio/           portfolio photos and videos
│       ├── verification/        verification levels, documents, badges
│       ├── bookings/            bookings, timeline, double-booking guard
│       ├── quotes/              quotation requests and replies
│       ├── job-posts/           job posts and offers
│       ├── reviews/             reviews, replies, reports, hide
│       ├── complaints/          complaints and decisions
│       ├── cash-records/        job cash and earnings
│       ├── plans/               plan requests, plan payments, boosts
│       ├── chat/                Socket.IO gateway, conversations, messages
│       ├── notifications/       notification bell, read state
│       ├── reports/             admin reports and CSV
│       ├── settings/            site settings, admin team
│       ├── audit/               audit log of admin actions
│       └── contact/             contact page messages
├── test/                        end-to-end tests
├── .env.example
├── Dockerfile
└── docker-compose.yml           local Postgres + PostGIS and Redis
```

**Inside every module** (same shape everywhere):

```
bookings/
├── bookings.module.ts
├── bookings.controller.ts       customer and vendor routes
├── bookings.admin.controller.ts admin routes (only if the module has them)
├── bookings.service.ts          business rules + Prisma
├── bookings.service.spec.ts     unit tests for the rules
└── dto/
    ├── create-booking.dto.ts
    └── update-booking-status.dto.ts
```

**Rules**
- Layers: controller → service → Prisma. Controllers hold no business logic.
- Modules talk to each other through exported services, never through each other's tables directly.
- DTOs are Zod schemas and validate every request. Responses never leak password hashes, private files or a customer's phone before a booking is accepted.
- Admin routes sit in `*.admin.controller.ts` files under `/api/v1/admin/...`, guarded by the admin role, and every admin change writes to the audit log.
- One error format: `{ error: { code, message, fields? } }`.
- Money and booking changes run in database transactions.
- No code, files or folders for features on hold (AI, ads, payments).

Later, when the mobile app starts: `mobile/` (React Native + Expo) next to `web/` and `api/`.

---

## 3. Database tables

Ids are UUIDs. Every table has `created_at` and `updated_at`. Short public numbers
(J-1042, Q-221, P-301, R-51) come from database sequences, so users see the same style as today.

### People and access
| Table | Main fields |
|---|---|
| `users` | id, email (unique, sign in), phone? (unique, contact only), password_hash, name, role (customer / vendor / admin), status (active / blocked / suspended), blocked_reason |
| `refresh_tokens` | user_id, token_hash, device, expires_at, revoked_at. Used for "Sign out other devices". |
| `password_reset_codes` | user_id, code_hash, expires_at (15 min), attempts, used_at |
| `admin_members` | user_id, admin_role (owner / support / checks) |
| `audit_log` | admin_id, action, target_type, target_id, reason, created_at. Every admin action is saved here. |

### Places
| Table | Main fields |
|---|---|
| `cities` | name, state (live / coming soon / paused) |
| `areas` | city_id, name, hidden, **location (PostGIS point)** |

### Vendors and services
| Table | Main fields |
|---|---|
| `vendor_profiles` | user_id, business_name, trade, about, experience_years, **location (PostGIS point)**, area_id, work_days, taking_work, plan (basic / verified / featured), plan_until |
| `categories` | slug, name, icon, active |
| `category_requests` | vendor_id, name, state. "Ask for a new category". |
| `services` | vendor_id, category_id, title, description, duration, work_place, **price_level (budget / standard / premium)**, status (live / under review / changes needed / paused), review_note |
| `vendor_service_areas` | vendor_id, area_id |
| `portfolio_items` | vendor_id, service_id?, file_key, kind (photo / video), caption |

### Trust
| Table | Main fields |
|---|---|
| `verification_requests` | vendor_id, level (1–4), status (submitted / approved / rejected), admin_note, checked_by |
| `verification_files` | request_id, file_key (private bucket), label (CNIC front, …) |
| `vendor_badges` | vendor_id, level, given_at. Shown on the public profile. |

### Work
| Table | Main fields |
|---|---|
| `bookings` | number (J-…), customer_id, vendor_id, service_id, area_id, address, details, visit_at, status (requested / confirmed / in progress / completed / cancelled), agreed_price?, cancel_reason, cancelled_by |
| `booking_events` | booking_id, text, by_user. The timeline on the booking page. |
| `quote_requests` | number (Q-…), customer_id, vendor_id, service_id, area_id, when_needed, details, state (new / replied / declined) |
| `quote_replies` | quote_id, from_amount, to_amount, message, needs_visit; or decline_reason |
| `job_posts` | number (P-…), customer_id, category_id, area_id, title, details, when_needed, budget?, status (open / hired / closed) |
| `job_offers` | post_id, vendor_id, message, estimate_from?, estimate_to?, can_start, status (new / accepted / not chosen) |
| `quote_and_post_photos` | owner_type, owner_id, file_key |
| `saved_vendors` | customer_id, vendor_id |

**Double booking guard:** Postgres exclusion constraint so a vendor cannot have two confirmed or in-progress bookings at overlapping times (from the plan PDF).

### Feedback and problems
| Table | Main fields |
|---|---|
| `reviews` | booking_id (one review per booking), customer_id, vendor_id, rating 1–5, text, state (live / reported / hidden), vendor_reply, report_reason, hide_reason |
| `complaints` | number (R-…), booking_id?, raised_by, against, kind, text, state (open / in review / resolved), decision, resolved_by |

### Money records (no payments)
| Table | Main fields |
|---|---|
| `cash_records` | booking_id, vendor_id, amount, material_cost?, recorded_at, state (recorded / missing / disputed) |
| `plan_requests` | vendor_id, kind (verified / featured / boost), state (new / contacted / active / declined) |
| `plan_payments` | receipt (P-…), vendor_id, item, amount, method (cash at office / JazzCash / Easypaisa / bank), transaction_id?, recorded_by. A record only: money never moves through KaamSet. |
| `boosts` | vendor_id, service_id, starts_at, ends_at |

### Messages and alerts
| Table | Main fields |
|---|---|
| `conversations` | customer_id, vendor_id, booking_id? |
| `messages` | conversation_id, sender_id, text, read_at. Phone numbers in text are blocked, like the frontend. |
| `notifications` | user_id, kind, title, text, link, read_at |
| `settings` | key, value. Contact details, plan prices, "new vendor sign-up open". |
| `user_settings` | user_id, email alerts, WhatsApp alerts, alert language |
| `profile_views` | vendor_id, viewed_at, source. Feeds vendor Analytics. |
| `contact_messages` | name, phone, email?, topic, text, handled. From the Contact page form. |

---

## 4. Login and security

**Sign up (customer or vendor)**
1. The user enters name, email, mobile number (for contact only) and password.
2. The account is created and the user is signed in. No code at sign up.

**Sign in (everyone, admin too):** email + password. No code.

**Forgot password:** email → 6-digit code by email → new password. The code is saved as a hash, expires in 15 minutes and is blocked after 5 wrong tries. All other devices are signed out.
The screen never says whether an email has an account.

**Tokens**
- Access token: JWT, 15 minutes.
- Refresh token: 30 days, stored as a hash in `refresh_tokens`, kept in an httpOnly cookie, and replaced each time it is used.
- "Sign out other devices" removes all of that user's refresh tokens.

**Other protections**
- Roles: NestJS guards check customer / vendor / admin. The API also checks ownership, so a vendor only sees their own jobs.
- Rate limits on sign in, code sending and messages.
- Input checking on every request (Zod schemas), matching the rules the frontend already shows.
- Private files open only through short-lived signed links, and only for admins.
- A customer's address and phone go to the vendor only after the vendor accepts the booking.
- Passwords use argon2. Secrets live in `.env`, never in code.

---

## 5. API (main groups)

All routes are under `/api/v1`. Swagger docs are at `/api/docs`.

| Group | Examples |
|---|---|
| auth | POST signup/start, signup/verify, login, refresh, logout, logout-others, password/forgot, password/verify, password/reset |
| public | GET categories, cities, vendors (search: category, area, near me, sort), vendors/:id, vendors/:id/services/:sid; POST contact |
| customer | bookings (create, list, detail, cancel, review), quotes (create, list), job-posts (create, list, offers, accept), saved, profile |
| vendor | dashboard, requests (accept, decline, start, complete, record cash), quotes (reply, decline), job offers (send), profile, services (create, edit, pause), portfolio, verification (upload), plan (request), earnings, analytics, reviews (reply, report), settings |
| chat | conversations, messages (list, send) |
| notifications | list, mark read, mark all read |
| files | POST upload-url (returns a signed R2 upload link) |
| admin | dashboard, bookings, vendors, verification, service approvals, plans and boosts, cash records, complaints, reviews, customers, categories, cities and areas, reports (+ CSV), settings, admin team |

**Socket.IO events:** `message:new`, `booking:updated`, `notification:new`, `quote:replied`, `offer:new`.

**Background jobs (BullMQ):** send emails, visit reminders (1 day and 1 hour before), "record your cash" reminder after a job is done, boost and plan expiry, notification fan-out.

---

## 6. Phases

Each phase ends with something that works and can be tested.

| # | Phase | What gets built | Done when |
|---|---|---|---|
| B0 | **Setup** | `api` NestJS project, local Postgres + PostGIS, Redis, Prisma, .env, Swagger, lint, tests | API runs locally and `/api/docs` opens |
| B1 | **Database** | Full Prisma schema, migrations, seed data that matches today's sample data | `npm run seed` fills the database; the website data can be read from it |
| B2 | **Login** | Sign up, sign in, refresh, sign out, forgot password (email code), roles, rate limits. Fake email sender in development (the email is printed in the log). | The website's sign up, sign in, forgot password and admin sign in use the real API |
| B3 | **Public site** | Categories, cities, vendor search with PostGIS "near me", vendor profile, service page | Home, Services, Find professionals and profiles show real data |
| B4 | **Vendor setup** | Profile, services (sent for review), portfolio and file upload to R2, verification upload, plan request | A new vendor can set up a full profile from the vendor portal |
| B5 | **Bookings and quotes** | Book a visit, accept or decline, start, complete, cancel, timeline, quotes, job posts and offers, saved, double-booking guard | A full job runs from request to done between two real accounts |
| B6 | **Chat and alerts** | Socket.IO chat, notification bell, background reminders | Messages and alerts arrive live without refreshing |
| B7 | **After the job** | Cash records, earnings, reviews and replies, reports, complaints | Vendor earnings and reviews come from real jobs |
| B8 | **Admin** | All admin pages on real data, audit log, CSV exports, settings, admin team | Admin can run the marketplace without sample data |
| B9 | **Go live** | Real email service, R2 buckets, server, domain, HTTPS, backups, Sentry, staging + production | The site works on the real domain |

**Rough time:** about 7–9 weeks of steady work for B0–B9. It depends on how fast decisions come back.

---

## 7. What I need from the owner

| When | What |
|---|---|
| Before B0 | Install **PostgreSQL** (with PostGIS) and **Redis** on this computer, or allow **Docker** to run them. I will give the steps. |
| Before B4 | A **Cloudflare account** with R2 turned on. Development can use a local folder until then. |
| Before B9 | A free **email service** account (choose one), a **domain**, and a **server** (VPS). |
| Any time | Real contact details (phone, WhatsApp, email) — on hold for now. |

---

## 8. Not in this plan

- AI features (chatbot, smart search, "Write with AI") — on hold.
- Advertisement — on hold.
- Mobile app — after the backend works with the website.
- Online payments — not planned; cash only.

---

## 9. Frontend clean-up that comes with this

- Remove the old `price` / `priceType` ("Fixed", "Per hour") fields from the sample service data. Use the price level only.
- Replace the `kaamset-session` value in localStorage with the real login (cookie + access token).
- Replace the sample data files in `web/src/lib/` page by page as each phase is connected.
