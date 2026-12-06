import { PageHeader } from '@/components/ui/card';
import { getCompany } from '@/server/queries/core';
import { CompanyForm } from './company-form';

export const metadata = { title: 'Empresa' };

// S-003
export default async function CompanyPage() {
  const company = await getCompany();
  return (
    <>
      <PageHeader title="Empresa" description="Datos generales de la empresa." />
      <CompanyForm company={company} />
    </>
  );
}
