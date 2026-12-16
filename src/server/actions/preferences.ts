'use server';
import 'server-only';
import { dbError, parseForm, type ActionState } from '../forms';
import { userSettingsSchema } from '../schemas';
import { founderClient, requireFounder } from '../session';

// Q9.4: each user saves their own preferences; RLS only lets them write their own row.
export async function saveUserSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(userSettingsSchema, form);
  if (!parsed.ok) return parsed.state;
  const { userId } = await requireFounder();
  const supabase = await founderClient();
  const { error } = await supabase
    .from('user_settings')
    .upsert({ auth_user_id: userId, time_format: parsed.data.time_format }, { onConflict: 'auth_user_id' });
  if (error) return dbError(error);
  return { status: 'ok', message: 'Preferencias guardadas.' };
}
