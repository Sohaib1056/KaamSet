import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

/** The header the website's server adds to every call it forwards to the API. */
export const PROXY_HEADER = 'x-kaamset-proxy';

/**
 * True when the request came through the website (it carries the shared secret), or when no secret is set
 * (development, tests, one-server Docker setup). With the secret set, nobody can reach the API directly,
 * so they cannot fake their address (X-Forwarded-For) to dodge rate limits either.
 */
export function fromWebsite(req: IncomingMessage, secret: string | undefined): boolean {
  if (!secret) return true;
  const sent = req.headers[PROXY_HEADER];
  if (typeof sent !== 'string') return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
