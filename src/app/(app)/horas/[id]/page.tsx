import { EntryScreen } from './entry-screen';

export const metadata = { title: 'Editar turno' };

// Static shell: rendered once on the first visit and reused for every id (data loads on the client).
export function generateStaticParams() {
  return [];
}

export default function EditEntryPage() {
  return <EntryScreen />;
}
