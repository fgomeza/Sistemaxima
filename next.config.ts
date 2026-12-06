import type { NextConfig } from 'next';

// Cache Components stays off: every screen reads the founder's session, so nothing would be
// prerendered and the Suspense/`use cache` rules would only add friction (see ADR 0001).
const nextConfig: NextConfig = {
  serverExternalPackages: ['exceljs'],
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
