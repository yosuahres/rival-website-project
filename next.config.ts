import type { NextConfig } from "next";

// Long-lived immutable caching for static assets in /public.
// NOTE: these files are cached for a year by browsers/CDNs, so when you
// replace one you must also change its filename (e.g. videoprofil-v2.mp4)
// otherwise visitors keep serving the old copy from their cache.
const IMMUTABLE = "public, max-age=31536000, s-maxage=31536000, immutable";

// Baseline hardening applied to every response.
const SECURITY_HEADERS = [
  // Stop browsers from MIME-sniffing a response into an executable type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Only same-origin pages may frame us, which blocks clickjacking.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Send the full URL to ourselves, only the origin to third parties.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // We never ask for these, so deny them outright.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// The live site is a static export served off cPanel (scripts/build-static.mjs
// sets STATIC_EXPORT=true); plain `next build` / `next dev` stay a normal Next
// server. Whatever needs a server at request time is PHP under deploy/api/,
// which the static build copies into dist/api/.
const STATIC_EXPORT = process.env.STATIC_EXPORT === "true";

// In `next dev`, /api/* goes to the PHP built-in server started by
// `pnpm dev:php`, so the page calls the same URL it calls on cPanel.
const PHP_DEV_ORIGIN = "http://127.0.0.1:8000";
const IS_DEV = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  ...(STATIC_EXPORT ? { output: "export" as const } : {}),
  ...(BASE_PATH ? { basePath: BASE_PATH } : {}),
  trailingSlash: true,
  // Cache rendered pages in the client-side Router Cache so navigating
  // back to the home page doesn't remount/refetch the whole tree.
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
  },
  ...(IS_DEV && !STATIC_EXPORT
    ? {
        async rewrites() {
          return [
            { source: "/api/:file*", destination: `${PHP_DEV_ORIGIN}/:file*` },
          ];
        },
      }
    : {}),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
      {
        source: "/videos/:path*",
        headers: [
          { key: "Cache-Control", value: IMMUTABLE },
          // Lets browsers range-request the video instead of pulling it whole.
          { key: "Accept-Ranges", value: "bytes" },
        ],
      },
      {
        source: "/:dir(images|archive)/:path*",
        headers: [{ key: "Cache-Control", value: IMMUTABLE }],
      },
    ];
  },
  images: {
    loader: "custom",
    loaderFile: "./image-loader.ts",
    // Cache optimized images for a year instead of the 4h default.
    minimumCacheTTL: 31536000,
    // Next 16 only serves qualities named here (default [75]); 50 is for the
    // decorative competition backdrops that sit under a heavy overlay.
    qualities: [50, 75],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "flagcdn.com",
      },
    ],
  },
};

export default nextConfig;
