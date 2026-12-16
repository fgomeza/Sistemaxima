'use client';
import type { TimeFormat } from '@/domain/time-of-day';
import { useView, views } from './queries';

/**
 * The signed-in user's time format (Q9.4), from the session view the app shell already loads.
 * 24 h until it arrives and for anyone who never changed it.
 */
export function useTimeFormat(): TimeFormat {
  const { data } = useView(views.session());
  return data?.timeFormat ?? '24h';
}
