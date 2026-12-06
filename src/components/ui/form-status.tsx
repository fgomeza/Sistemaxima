'use client';
import { useFormStatus } from 'react-dom';
import type { ActionState } from '@/server/forms';
import { Button } from './button';

export function SubmitButton({ children, pendingText = 'Guardando…', ...props }: React.ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (state.status === 'idle') return null;
  if (state.status === 'ok') {
    return state.message ? (
      <p role="status" className="text-sm text-emerald-700">
        {state.message}
      </p>
    ) : null;
  }
  return (
    <p role="alert" className="whitespace-pre-line text-sm text-red-700">
      {state.message}
    </p>
  );
}

export function errorsOf(state: ActionState) {
  return state.status === 'error' ? state.fieldErrors : undefined;
}
