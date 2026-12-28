import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { fromWebsite } from './common/proxy-secret.js';
import { HttpErrorFilter } from './common/filters/http-error.filter.js';
import type { Env } from './config/env.js';
import { WebIoAdapter } from './modules/realtime/web-io.adapter.js';

/** Settings shared by the running app and the e2e tests, so both behave the same. */
export function setupApp(app: INestApplication) {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const webOrigins = config.get('WEB_ORIGIN', { infer: true }).split(',');
  // Behind Caddy the visitor's address is in X-Forwarded-For; trust only that many hops.
  const proxies = config.get('TRUST_PROXY', { infer: true });
  if (proxies) (app as NestExpressApplication).set('trust proxy', proxies);
  const secret = config.get('PROXY_SECRET', { infer: true });
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Only the website may call the API (health checks stay open for the host).
    if (!fromWebsite(req, secret) && req.path !== '/health' && req.path !== '/ready') {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
      return;
    }
    // Private by default: nothing is kept by a CDN or shared cache unless a route says it may be.
    res.setHeader('Cache-Control', 'private, no-store');
    next();
  });
  app.useSecurityHeaders();
  // Cookie sessions: only the website may send state-changing requests with the cookie.
  app.enableCsrfProtection({ trustedOrigins: webOrigins });
  app.enableCors({ origin: webOrigins, credentials: true });
  app.setGlobalPrefix('api/v1', { exclude: ['health', 'ready'] });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new HttpErrorFilter());
  app.useWebSocketAdapter(new WebIoAdapter(app, webOrigins, secret));
  app.enableShutdownHooks();
  return config;
}
