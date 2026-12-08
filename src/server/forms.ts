import 'server-only';
import { z } from 'zod';

export type ActionState =
  | { status: 'idle' }
  | { status: 'ok'; message?: string; id?: string }
  | { status: 'error'; message: string; fieldErrors?: Record<string, string[] | undefined> };

export const idle: ActionState = { status: 'idle' };

/** FormData → plain object. Empty strings become undefined so optional fields stay optional. */
export function formToObject(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value !== 'string') continue;
    const v = value.trim();
    out[key] = v === '' ? undefined : v;
  }
  return out;
}

export function parseForm<T extends z.ZodType>(
  schema: T,
  form: FormData,
): { ok: true; data: z.infer<T> } | { ok: false; state: ActionState } {
  const result = schema.safeParse(formToObject(form));
  if (result.success) return { ok: true, data: result.data };
  return {
    ok: false,
    state: {
      status: 'error',
      message: 'Revisa los campos marcados.',
      fieldErrors: z.flattenError(result.error).fieldErrors as Record<string, string[]>,
    },
  };
}

/** Maps Postgres errors to messages a founder can act on. */
export function dbError(error: { code?: string; message: string }): ActionState {
  const known: Record<string, string> = {
    '23505': 'Ya existe un registro con esos datos.',
    '23503': 'No se puede: hay otros registros que dependen de este.',
    '23P01': 'Se traslapa con otro registro (fechas u horas que chocan).',
    '23514': 'Algún dato no cumple las reglas (revisa fechas, montos y horas).',
    '42501': 'No tienes permiso para hacer esto.',
  };
  return { status: 'error', message: known[error.code ?? ''] ?? `Error al guardar: ${error.message}` };
}
