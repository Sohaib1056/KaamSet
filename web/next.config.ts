import type { NextConfig } from "next";

/** Where the KaamSet API runs. The browser only talks to this site; Next forwards /api/v1 there. */
// A trailing slash (https://api.example.com/) would make //api/v1 paths the API does not know.
const apiUrl = (process.env.API_URL ?? "http://localhost:4000").trim().replace(/\/+$/, "");
/** On the live site photos come from the R2 public bucket: its host name, set when the site is built. */
const photosHost = process.env.PHOTOS_HOST;

const nextConfig: NextConfig = {
  // A small self-contained server for the Docker image. Vercel builds its own way.
  output: process.env.VERCEL ? undefined : "standalone",
  // Vercel's rewrites do not carry WebSockets: live updates use long polling there.
  env: { NEXT_PUBLIC_SOCKET_POLLING: process.env.VERCEL ? "1" : "" },
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${apiUrl}/api/v1/:path*` }];
  },
  async headers() {
    return [
      {
        // Browser security for every page.
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
        ],
      },
      // The service worker must never be cached, so a new version reaches everyone at once.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }] },
    ];
  },
  cacheComponents: true,
  // Hide the Next.js "N" badge that shows in the corner during development
  devIndicators: false,
  // Lets a phone on the same WiFi open the dev site (http://192.168.x.x:3000) for testing.
  allowedDevOrigins: ["192.168.*.*"],
  partialPrefetching: true,
  images: {
    qualities: [75, 90],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      ...(photosHost ? [{ protocol: "https" as const, hostname: photosHost, pathname: "/**" }] : []),
    ],
  },
  turbopack: {
    // The website lives in web/; the root package.json only starts web and api together.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
