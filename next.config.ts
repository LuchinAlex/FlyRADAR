import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Gates run explicitly in `make check` (lint + tsc + tests) before the build.
  // Keeping them out of `next build` avoids a second, memory-heavy pass.
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  // `sharp` ships `detect-libc`, which probes `/proc/self/exe`. In sandboxes
  // where /proc is emulated this makes @vercel/nft recurse endlessly while
  // collecting build traces. Image optimization is not used by this app.
  outputFileTracingExcludes: {
    "*": [
      "**/node_modules/detect-libc/**",
      "**/node_modules/sharp/**",
      "**/node_modules/@img/**",
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), geolocation=(self), accelerometer=(self), gyroscope=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
