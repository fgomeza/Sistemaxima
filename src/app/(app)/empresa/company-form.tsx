'use client';
import { useActionState } from 'react';
import { Card } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import type { Database } from '@/server/database.types';
import { saveCompany } from '@/server/actions/company';

type Company = Database['public']['Tables']['company']['Row'];

export function CompanyForm({ company }: { company: Company | null }) {
  const [state, action] = useActionState(saveCompany, { status: 'idle' });
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre legal" name="legal_name" errors={errors}>
          {(p) => <Input {...p} defaultValue={company?.legal_name ?? ''} required />}
        </Field>
        <Field label="Nombre comercial" name="trade_name" errors={errors}>
          {(p) => <Input {...p} defaultValue={company?.trade_name ?? ''} />}
        </Field>
        <Field label="Cédula jurídica" name="legal_id" errors={errors}>
          {(p) => <Input {...p} defaultValue={company?.legal_id ?? ''} />}
        </Field>
        <Field label="Notas" name="notes" errors={errors} className="sm:col-span-2">
          {(p) => <Textarea {...p} defaultValue={company?.notes ?? ''} />}
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton>Guardar</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
