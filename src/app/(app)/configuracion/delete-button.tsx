'use client';
import { Trash2 } from 'lucide-react';
import { useTransition } from 'react';

export function DeleteButton({ action, label }: { action: () => Promise<void>; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={label}
      disabled={pending}
      className="rounded p-2 text-red-600 hover:bg-red-50"
      onClick={() => {
        if (confirm(`${label}?`)) start(action);
      }}
    >
      <Trash2 className="size-4" aria-hidden />
    </button>
  );
}
