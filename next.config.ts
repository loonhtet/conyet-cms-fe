import type { NextConfig } from "next";

// The backend serves uploaded images at <api>/uploads/...; proxy them through
// the CMS origin so the browser never needs the backend origin (same-origin
// model, matching the admin API route handlers).
const ADMIN_API_ORIGIN = (
  process.env.ADMIN_API_URL || "http://127.0.0.1:4000"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  logging: { incomingRequests: { ignore: [/\/register(?:[/?]|$)/] } },
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: `${ADMIN_API_ORIGIN}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
