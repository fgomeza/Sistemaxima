'use client';
import { Trash2 } from 'lucide-react';
import { FormMessage } from '@/components/ui/form-status';
import { useAction } from '@/hooks/use-form-action';
import type { ActionState } from '@/server/forms';

export function DeleteButton({ action, label }: { action: () => Promise<ActionState>; label: string }) {
  const { pending, state, run } = useAction();
  return (
    <>
      {state.status === 'error' && <FormMessage state={state} />}
      <button
        type="button"
        aria-label={label}
        disabled={pending}
        className="rounded p-2 text-red-600 hover:bg-red-50"
        onClick={() => {
          if (confirm(`${label}?`)) run(action);
        }}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </>
  );
}
