import type { NextConfig } from 'next';

// Cache Components stays off (ADR 0001). The founder screens are static client shells that load
// their data from /api with TanStack Query (ADR 0002), so they are prerendered and prefetched in
// full without it.
// One id per build, inlined into server and client alike: /version.json reports the deployed one
// and UpdateRoot compares it with the one it is running. Netlify sets DEPLOY_ID.
const BUILD_ID = process.env.DEPLOY_ID ?? process.env.COMMIT_REF ?? String(Date.now());

const nextConfig: NextConfig = {
  env: { APP_BUILD_ID: BUILD_ID },
  serverExternalPackages: ['exceljs'],
  // Keep visited screens in the client router cache for 10 min, as Catalogo does. Next ≥ 15
  // defaults staleTimes.dynamic to 0, which applies in `next dev` (every route is dynamic there)
  // and behind loading.tsx: each click then asks the server again, even for a visited screen.
  // Safe: pages hold no data (it comes from /api via TanStack Query, which mutations invalidate)
  // and new deploys are applied by UpdateRoot. Guarded by tests/unit/static-shell.test.ts and
  // `npm run test:nav`; see docs/guias/navegacion-rapida-nextjs.md.
  experimental: { staleTimes: { dynamic: 600, static: 600 } },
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
