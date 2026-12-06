import { appIcon } from '@/lib/app-icon';

// iPhone/iPad home-screen icon. Built once per build.
export const dynamic = 'force-static';

export function GET() {
  return appIcon(180);
}
