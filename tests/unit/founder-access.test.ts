import { beforeEach, describe, expect, it, vi } from 'vitest';

// AR-004 / ADR 0003: founder access creates the login and says how to get in. There is no
// invitation email on Neon, so there is nothing to resend.
vi.mock('server-only', () => ({}));

const PERSON = '11111111-1111-4111-8111-111111111111';
const LOGIN = '22222222-2222-4222-8222-222222222222';

const db = vi.hoisted(() => ({ person: null as unknown, updates: [] as unknown[], upserts: [] as unknown[] }));
const createLogin = vi.hoisted(() => vi.fn());

function fakeClient() {
  return {
    from: (table: string) => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: db.person, error: null }) }) }),
      update: (values: unknown) => ({
        eq: async () => {
          db.updates.push({ table, values });
          return { error: null };
        },
      }),
      upsert: async (values: unknown) => {
        db.upserts.push({ table, values });
        return { error: null };
      },
    }),
  };
}

vi.mock('@/server/session', () => ({
  requireFounder: async () => ({ userId: 'me' }),
  founderClient: async () => fakeClient(),
}));
vi.mock('@/server/auth', () => ({ authProvider: () => ({ createLogin }) }));
vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://app.example.test');

const actions = await import('@/server/actions/people');

describe('grantFounderAccess (AR-004, ADR 0003)', () => {
  beforeEach(() => {
    db.updates = [];
    db.upserts = [];
    createLogin.mockReset();
  });

  it('creates the login, links it, makes them a founder and tells where to sign in', async () => {
    db.person = { id: PERSON, email: 'nueva@example.test', auth_user_id: null };
    createLogin.mockResolvedValueOnce({ ok: true, userId: LOGIN });
    expect(await actions.grantFounderAccess(PERSON)).toEqual({
      status: 'ok',
      message: 'Acceso de socio activado. Ya puede entrar con su correo en https://app.example.test/login',
    });
    expect(createLogin).toHaveBeenCalledWith('nueva@example.test');
    expect(db.updates).toEqual([{ table: 'people', values: { auth_user_id: LOGIN } }]);
    expect(db.upserts).toEqual([{ table: 'user_roles', values: { auth_user_id: LOGIN, role: 'founder' } }]);
  });

  it('passes the provider message on when the login cannot be created', async () => {
    db.person = { id: PERSON, email: 'nueva@example.test', auth_user_id: null };
    createLogin.mockResolvedValueOnce({ ok: false, message: 'No se pudo crear el acceso: quota exceeded' });
    expect(await actions.grantFounderAccess(PERSON)).toEqual({
      status: 'error',
      message: 'No se pudo crear el acceso: quota exceeded',
    });
    expect(db.upserts).toEqual([]);
  });

  it('there is no resendInvitation action any more', () => {
    expect(actions).not.toHaveProperty('resendInvitation');
  });
});
