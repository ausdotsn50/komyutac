import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // pnpm data:trips-check builds its preview into its own folder, so the
  // build in .next stays as it was (scripts/trips-check.mts).
  distDir: process.env.TRIPS_CHECK_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
