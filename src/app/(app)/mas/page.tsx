import Link from 'next/link';
import { moreLinks } from '@/components/layout/nav';
import { PageHeader } from '@/components/ui/card';

export const metadata = { title: 'Más' };

export default function MorePage() {
  return (
    <>
      <PageHeader title="Más" />
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {moreLinks.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="block px-4 py-4 text-lg hover:bg-slate-50">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
