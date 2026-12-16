'use client';
import Link from 'next/link';
import { Badge } from '@/components/ui/card';
import type { Currency } from '@/domain/money';
import { formatDate, formatMoney, formatTimeOfDay } from '@/lib/format';
import { useTimeFormat } from '@/hooks/use-time-format';

export interface JobListItem {
  id: string;
  title: string;
  status: string;
  scheduled_date: string;
  start_time: string | null;
  amount: number | null;
  currency: string;
  client: { id: string; name: string } | null;
  end_client: { id: string; name: string } | null;
}

export const STATUS_TONE: Record<string, 'blue' | 'green' | 'slate'> = {
  programado: 'blue',
  realizado: 'green',
  cancelado: 'slate',
};

export function JobList({ jobs }: { jobs: JobListItem[] }) {
  const timeFormat = useTimeFormat();
  return (
    <ul className="divide-y divide-slate-200">
      {jobs.map((j) => (
        <li key={j.id}>
          <Link href={`/trabajos/${j.id}`} className="flex items-center justify-between gap-3 px-1 py-3 hover:bg-slate-50">
            <span className="min-w-0">
              <span className="font-medium">{j.title}</span>
              <span className="block truncate text-sm text-slate-600">
                {j.client?.name}
                {j.end_client && ` → ${j.end_client.name}`}
              </span>
            </span>
            <span className="shrink-0 text-right text-sm">
              <span className="block text-slate-700">
                {formatDate(j.scheduled_date)} {j.start_time && `· ${formatTimeOfDay(j.start_time, timeFormat)}`}
              </span>
              <span className="flex items-center justify-end gap-2">
                {j.amount !== null && <span className="text-slate-600">{formatMoney(Number(j.amount), j.currency as Currency)}</span>}
                <Badge tone={STATUS_TONE[j.status] ?? 'slate'}>{j.status}</Badge>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
