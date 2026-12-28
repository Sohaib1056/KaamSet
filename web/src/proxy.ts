import { NextResponse, type NextRequest } from "next/server";

/**
 * Calls to /api/v1 are forwarded to the API (see the rewrite in next.config.ts). When the API runs on its own
 * host (Railway), it answers only requests with this shared secret, so nobody can call it directly.
 */
export function proxy(request: NextRequest) {
  const secret = process.env.PROXY_SECRET;
  if (!secret) return NextResponse.next();
  const headers = new Headers(request.headers);
  headers.set("x-kaamset-proxy", secret);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: "/api/v1/:path*" };
