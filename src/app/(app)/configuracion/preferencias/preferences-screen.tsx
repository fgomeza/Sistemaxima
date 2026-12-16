'use client';
import { Card, PageHeader } from '@/components/ui/card';
import { Field, Select } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { useFormAction } from '@/hooks/use-form-action';
import { saveUserSettings } from '@/server/actions/preferences';

// Q9.4: each user's own settings. Saving refetches every query, the session included, so the whole
// app switches to the new time format.
export function PreferencesScreen() {
  const query = useView(views.preferences());
  const [state, action] = useFormAction(saveUserSettings);
  const errors = errorsOf(state);
  return (
    <>
      <PageHeader title="Mis preferencias" description="Solo cambian lo que usted ve." />
      <QueryView query={query} header={false}>
        {({ timeFormat }) => (
          <Card>
            <form action={action} className="space-y-4">
              <Field label="Formato de hora" name="time_format" errors={errors} className="sm:max-w-xs">
                {(p) => (
                  <Select {...p} defaultValue={timeFormat}>
                    <option value="24h">24 horas (19:30)</option>
                    <option value="12h">12 horas (7:30 PM)</option>
                  </Select>
                )}
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <SubmitButton>Guardar</SubmitButton>
                <FormMessage state={state} />
              </div>
            </form>
          </Card>
        )}
      </QueryView>
    </>
  );
}
