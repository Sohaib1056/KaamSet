# KaamSet website

Next.js app for the public site and the customer, vendor and admin portals.

## Run

From the root folder, `npm run dev` starts the website (http://localhost:3000) and the API (http://localhost:4000) together.

## Data

- Public pages (home, services, find professionals, profiles, service pages, compare) read real data from the API on the server through `src/lib/catalog.ts`, cached for a few minutes.
- Requests from the browser go to `/api/v1/*` on this site and Next forwards them to the API (`next.config.ts`), so the sign-in cookie stays first-party.
- `API_URL` sets where the API is (default `http://localhost:4000`).
- Portal pages still use the sample data in `src/lib/data.ts` until their backend phase is built.

## Build

`npm run build` needs the API running, because the public pages are built from its data.
