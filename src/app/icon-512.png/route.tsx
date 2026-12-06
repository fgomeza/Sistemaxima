import { appIcon } from '@/lib/app-icon';

// Home-screen icon, listed in manifest.ts. Built once per build.
export const dynamic = 'force-static';

export function GET() {
  return appIcon(512);
}
