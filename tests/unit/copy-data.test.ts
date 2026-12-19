import { describe, expect, it } from 'vitest';
import {
  assertTargetReady,
  COPY_TABLES,
  diffTables,
  MIGRATION_PAYROLL_SETTINGS,
  moneySums,
  normalize,
  referencedUsers,
  remapUsers,
  type Tables,
} from '../../scripts/db/lib/copy.mts';

// Phase 6 (ADR 0003): the real data moves from Supabase to Neon production once. Logins cannot
// move (Neon Auth gives new ids), so every column that points at a login is remapped by email.

const SB_FRAN = '11111111-1111-4111-8111-111111111111';
const SB_ANA = '22222222-2222-4222-8222-222222222222';
const NEON_FRAN = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NEON_ANA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ts = '2026-12-05T16:00:00.123456+00:00';

function source(): Tables {
  return {
    people: [
      { id: 'p1', full_name: 'Fran', auth_user_id: SB_FRAN, created_at: ts, updated_at: ts },
      { id: 'p2', full_name: 'Sin login', auth_user_id: null, created_at: ts, updated_at: ts },
    ],
    user_roles: [{ id: 'r1', auth_user_id: SB_FRAN, role: 'founder', created_at: ts, updated_at: ts }],
    user_settings: [{ id: 's1', auth_user_id: SB_FRAN, time_format: '12h', created_at: ts, updated_at: ts }],
    employments: [
      { id: 'e1', person_id: 'p1', daily_rate: 25000.5, currency: 'CRC' },
      { id: 'e2', person_id: 'p2', daily_rate: 40, currency: 'USD' },
    ],
    jobs: [
      { id: 'j1', amount: 150000, currency: 'CRC' },
      { id: 'j2', amount: null, currency: 'CRC' },
      { id: 'j3', amount: 0.1, currency: 'USD' },
      { id: 'j4', amount: 0.2, currency: 'USD' },
    ],
    quotes: [
      { id: 'q1', currency: 'CRC' },
      { id: 'q2', currency: 'USD' },
    ],
    quote_items: [
      { id: 'i1', quote_id: 'q1', quantity: 2, unit_price: 1000.25 },
      { id: 'i2', quote_id: 'q1', quantity: 1, unit_price: -500 },
      { id: 'i3', quote_id: 'q2', quantity: 1.5, unit_price: 10 },
    ],
    time_entries: [
      { id: 't1', person_id: 'p2', created_by: SB_ANA },
      { id: 't2', person_id: 'p2', created_by: null },
    ],
  };
}

const map = new Map([
  [SB_FRAN, NEON_FRAN],
  [SB_ANA, NEON_ANA],
]);

describe('COPY_TABLES: every business table, parents before children', () => {
  it('lists each table once, in foreign-key order', () => {
    const before = (a: string, b: string) => COPY_TABLES.indexOf(a) < COPY_TABLES.indexOf(b);
    expect(new Set(COPY_TABLES).size).toBe(COPY_TABLES.length);
    expect(before('people', 'employments')).toBe(true);
    expect(before('people', 'job_workers')).toBe(true);
    expect(before('clients', 'quotes')).toBe(true);
    expect(before('quotes', 'quote_items')).toBe(true);
    expect(before('quotes', 'jobs')).toBe(true);
    expect(before('jobs', 'job_workers')).toBe(true);
    expect(before('jobs', 'time_entries')).toBe(true);
    for (const t of ['company', 'user_settings', 'quote_number_counters', 'holidays', 'payroll_rates', 'payroll_settings']) {
      expect(COPY_TABLES).toContain(t);
    }
  });
});

describe('referencedUsers: the Supabase logins the data points at', () => {
  it('collects login ids from people, roles, settings and time entries, once each', () => {
    expect(referencedUsers(source())).toEqual([SB_FRAN, SB_ANA].sort());
  });
});

describe('remapUsers: Supabase login ids become Neon login ids', () => {
  it('rewrites auth_user_id and created_by and leaves everything else alone', () => {
    const out = remapUsers(source(), map);
    expect(out.people[0].auth_user_id).toBe(NEON_FRAN);
    expect(out.people[1].auth_user_id).toBeNull();
    expect(out.user_roles[0].auth_user_id).toBe(NEON_FRAN);
    expect(out.user_settings[0].auth_user_id).toBe(NEON_FRAN);
    expect(out.time_entries.map((r) => r.created_by)).toEqual([NEON_ANA, null]);
    expect(out.jobs).toEqual(source().jobs);
  });

  it('does not change its input', () => {
    const input = source();
    remapUsers(input, map);
    expect(input).toEqual(source());
  });

  it('fails on a login with no Neon match instead of dropping the link', () => {
    expect(() => remapUsers(source(), new Map([[SB_FRAN, NEON_FRAN]]))).toThrow(SB_ANA);
  });
});

describe('assertTargetReady: the copy only goes into a branch with no business data', () => {
  // As the migrations leave it: 20261215000100 updates the row, so updated_at is later than created_at.
  const migrationDefault = { ...MIGRATION_PAYROLL_SETTINGS, id: 'x', created_at: ts, updated_at: '2026-12-18T20:00:00+00:00' };

  it('accepts a freshly migrated branch: the default payroll row and founder roles from setup', () => {
    expect(() =>
      assertTargetReady({
        people: [],
        payroll_settings: [migrationDefault],
        user_roles: [{ id: 'r', auth_user_id: NEON_FRAN, role: 'founder' }],
        user_settings: [{ id: 's', auth_user_id: NEON_FRAN }],
      }),
    ).not.toThrow();
  });

  it('refuses a branch that already holds business rows', () => {
    expect(() => assertTargetReady({ people: [{ id: 'p' }] })).toThrow(/people.*1/);
    expect(() => assertTargetReady({ time_entries: [{ id: 't' }, { id: 'u' }] })).toThrow(/time_entries.*2/);
  });

  it('refuses edited or extra payroll settings: they would be lost', () => {
    expect(() =>
      assertTargetReady({ payroll_settings: [{ ...migrationDefault, overtime_multiplier: 1.75 }] }),
    ).toThrow(/payroll_settings/);
    expect(() =>
      assertTargetReady({ payroll_settings: [migrationDefault, { ...migrationDefault, id: 'y', effective_from: '2026-01-01' }] }),
    ).toThrow(/payroll_settings/);
  });
});

describe('moneySums: totals per currency, never mixed (AGENTS.md)', () => {
  it('adds pay, job amounts and quote lines by currency, exactly', () => {
    expect(moneySums(source())).toEqual({
      'employments.daily_rate CRC': '25000.50',
      'employments.daily_rate USD': '40.00',
      'jobs.amount CRC': '150000.00',
      // 0.1 + 0.2 in floating point is 0.30000000000000004: the sum is done in cents.
      'jobs.amount USD': '0.30',
      // quantity × unit_price before IVA, in the quote's currency.
      'quote_items CRC': '1500.5000',
      'quote_items USD': '15.0000',
    });
  });
});

describe('normalize: the same instant compares equal whatever the session time zone', () => {
  it('turns timestamps into UTC with microseconds', () => {
    expect(normalize('2026-12-05T10:00:00.1234-06:00')).toBe('2026-12-05T16:00:00.123400Z');
    expect(normalize('2026-12-05T16:00:00+00:00')).toBe('2026-12-05T16:00:00.000000Z');
  });

  it('leaves dates, times, numbers and text alone', () => {
    expect(normalize('2026-12-05')).toBe('2026-12-05');
    expect(normalize('08:30:00')).toBe('08:30:00');
    expect(normalize(1500)).toBe(1500);
    expect(normalize(null)).toBeNull();
  });
});

describe('diffTables: every copied row must read back the same', () => {
  it('finds nothing when the target matches, even with another session time zone', () => {
    const target = remapUsers(source(), map);
    target.people[0] = { ...target.people[0], created_at: '2026-12-05T10:00:00.123456-06:00' };
    expect(diffTables(remapUsers(source(), map), target)).toEqual([]);
  });

  it('reports missing rows, extra rows and changed values', () => {
    const target = remapUsers(source(), map);
    target.jobs = target.jobs.filter((r) => r.id !== 'j2').map((r) => (r.id === 'j1' ? { ...r, amount: 15000 } : r));
    target.clients = [{ id: 'c9' }];
    expect(diffTables(remapUsers(source(), map), target)).toEqual([
      'jobs: 4 rows in the source, 3 in the target',
      'jobs j1: amount is 150000 in the source, 15000 in the target',
      'jobs j2: missing in the target',
      'clients: 0 rows in the source, 1 in the target',
    ]);
  });

  it('allows roles and settings of other logins (Fran’s founder row from setup)', () => {
    const target = remapUsers(source(), map);
    target.user_roles = [...target.user_roles, { id: 'r9', auth_user_id: 'other', role: 'founder' }];
    expect(diffTables(remapUsers(source(), map), target)).toEqual([]);
  });
});
