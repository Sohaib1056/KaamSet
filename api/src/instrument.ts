// Sentry error reports. Loaded before the app (node --import ./dist/instrument.js), so it can watch everything.
// Off when SENTRY_DSN is empty, as in development.
import * as Sentry from '@sentry/nestjs';

const dsn = process.env.SENTRY_DSN?.trim();
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    // A small share of requests for timing; errors are always sent.
    tracesSampleRate: 0.1,
    // Only the error and where it happened leave the server: no user details, cookies,
    // headers, request bodies (passwords, codes), query strings or database values.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, databaseQueryData: false },
  });
}
