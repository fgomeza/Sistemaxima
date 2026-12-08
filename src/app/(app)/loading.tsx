import { ScreenSkeleton } from '@/components/ui/screen-skeleton';

// Shown while a screen that is not prefetched yet loads (e.g. the first visit to a /[id] route).
export default function Loading() {
  return <ScreenSkeleton />;
}
