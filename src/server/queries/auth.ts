import 'server-only';
import { authProvider, type LoginStatus } from '../auth';
import { requireFounder } from '../session';

export type InviteStatus = LoginStatus;

/** Whether a login has accepted its invitation (see AuthProvider.loginStatus). */
export async function getInviteStatus(authUserId: string | null): Promise<InviteStatus | null> {
  await requireFounder();
  if (!authUserId) return null;
  return authProvider().loginStatus(authUserId);
}
