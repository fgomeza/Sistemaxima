'use client';
import { PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { CompanyForm } from './company-form';

// S-003
export function CompanyScreen() {
  const query = useView(views.company());
  return (
    <>
      <PageHeader title="Empresa" description="Datos generales de la empresa." />
      <QueryView query={query} header={false}>
        {({ company }) => <CompanyForm company={company} />}
      </QueryView>
    </>
  );
}
