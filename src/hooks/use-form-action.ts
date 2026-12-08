'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useActionState, useState, useTransition } from 'react';
import type { ActionState } from '@/server/forms';

type FormAction = (state: ActionState, form: FormData) => Promise<ActionState>;
type OkState = Extract<ActionState, { status: 'ok' }>;

const idle: ActionState = { status: 'idle' };

/**
 * useActionState for a server action that, on success, refetches the data on screen and marks
 * the rest stale (two founders, little data: invalidating everything is simple and never wrong),
 * then runs `onSuccess`, e.g. to open what was just created. Replaces revalidatePath/redirect.
 */
export function useFormAction(action: FormAction, onSuccess?: (result: OkState, form: FormData) => void) {
  const client = useQueryClient();
  return useActionState(async (prev: ActionState, form: FormData) => {
    const result = await action(prev, form);
    if (result.status === 'ok') {
      await client.invalidateQueries();
      onSuccess?.(result, form);
    }
    return result;
  }, idle);
}

/** The same for actions triggered by a button (delete, toggle, grant access…). */
export function useAction() {
  const client = useQueryClient();
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(idle);
  function run(action: () => Promise<ActionState>, onSuccess?: (result: OkState) => void) {
    start(async () => {
      const result = await action();
      if (result.status === 'ok') {
        await client.invalidateQueries();
        onSuccess?.(result);
      }
      setState(result);
    });
  }
  return { pending, state, setState, run };
}
