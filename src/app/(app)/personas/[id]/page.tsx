import { PersonScreen } from './person-screen';

// Static shell: rendered once on the first visit and reused for every id (data loads on the client).
export function generateStaticParams() {
  return [];
}

export default function PersonPage() {
  return <PersonScreen />;
}
