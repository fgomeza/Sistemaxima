import 'server-only';
import { requireFounder } from '../session';
import { createAdminClient } from '../supabase';

export type InviteStatus = 'pendiente' | 'aceptada';

/**
 * Whether a login has accepted its invitation. Pending = the email was never confirmed, i.e. the
 * person neither opened the invite link nor logged in with a code. Uses the Auth admin API (the
 * secret key), only for Auth data.
 */
export async function getInviteStatus(authUserId: string | null): Promise<InviteStatus | null> {
  await requireFounder();
  if (!authUserId) return null;
  const { data, error } = await createAdminClient().auth.admin.getUserById(authUserId);
  if (error || !data.user) return null;
  return data.user.email_confirmed_at ? 'aceptada' : 'pendiente';
}
