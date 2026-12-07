import type { NextConfig } from 'next';

// Cache Components stays off: every screen reads the founder's session, so nothing would be
// prerendered and the Suspense/`use cache` rules would only add friction (see ADR 0001).
// One id per build, inlined into server and client alike: /version.json reports the deployed one
// and UpdateRoot compares it with the one it is running. Netlify sets DEPLOY_ID.
const BUILD_ID = process.env.DEPLOY_ID ?? process.env.COMMIT_REF ?? String(Date.now());

const nextConfig: NextConfig = {
  env: { APP_BUILD_ID: BUILD_ID },
  serverExternalPackages: ['exceljs'],
  // Keep visited screens in the client router cache for 5 min so going back is instant. Safe
  // because every server action calls revalidatePath/redirect, which clears this cache; only the
  // other founder's edits can take up to 5 min (or a reload) to show.
  experimental: { staleTimes: { dynamic: 300 } },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
