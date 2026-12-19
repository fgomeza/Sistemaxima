/**
 * Pure helpers for the one-time copy of the real data from Supabase to Neon production (phase 6,
 * ADR 0003). scripts/db/copy-from-supabase.mts does the I/O.
 */

export type Row = Record<string, unknown>;
export type Tables = Record<string, Row[]>;

/** Every business table, parents before children (the insert order). */
export const COPY_TABLES: readonly string[] = [
  'company',
  'people',
  'user_roles',
  'user_settings',
  'employments',
  'clients',
  'quote_number_counters',
  'quotes',
  'quote_items',
  'jobs',
  'job_workers',
  'time_entries',
  'holidays',
  'payroll_rates',
  'payroll_settings',
];

/** Columns that point at a login (auth.users in Supabase, neon_auth."user" in Neon). */
export const USER_COLUMNS: Readonly<Record<string, string>> = {
  people: 'auth_user_id',
  user_roles: 'auth_user_id',
  user_settings: 'auth_user_id',
  time_entries: 'created_by',
};

/**
 * One row per login, keyed by auth_user_id. The target may already have them (Fran's founder role
 * from scripts/setup-neon.sh): rows of the logins being copied are replaced, others are kept.
 */
export const PER_LOGIN_TABLES: readonly string[] = ['user_roles', 'user_settings'];

/** The Supabase login ids the data points at, once each, sorted. */
export function referencedUsers(tables: Tables): string[] {
  const ids = new Set<string>();
  for (const [table, column] of Object.entries(USER_COLUMNS)) {
    for (const row of tables[table] ?? []) {
      const id = row[column];
      if (typeof id === 'string') ids.add(id);
    }
  }
  return [...ids].sort();
}

/** A copy of the tables with every login id replaced by its Neon id. Fails on an id with no match. */
export function remapUsers(tables: Tables, map: Map<string, string>): Tables {
  const out: Tables = {};
  for (const [table, rows] of Object.entries(tables)) {
    const column = USER_COLUMNS[table];
    out[table] = rows.map((row) => {
      if (!column || row[column] == null) return { ...row };
      const id = map.get(row[column] as string);
      if (!id) throw new Error(`${table}.${column}: login ${String(row[column])} has no Neon login.`);
      return { ...row, [column]: id };
    });
  }
  return out;
}

/**
 * The payroll_settings row as migrations 20261205000500 and 20261215000100 leave it. Its updated_at
 * cannot tell whether someone edited it (the second migration updates it), so its values do.
 */
export const MIGRATION_PAYROLL_SETTINGS: Readonly<Row> = {
  effective_from: '2000-01-01',
  night_start: '19:00:00',
  night_end: '05:00:00',
  mixed_to_night_threshold_hours: 3.5,
  daily_limit_diurna_hours: 8,
  daily_limit_mixta_hours: 7,
  daily_limit_nocturna_hours: 6,
  weekly_limit_diurna_hours: 48,
  weekly_limit_mixta_hours: 42,
  weekly_limit_nocturna_hours: 36,
  overtime_multiplier: 1.5,
  holiday_multiplier: 2,
  holiday_overtime_multiplier: 3,
  rest_day_multiplier: 2,
  hourly_rate_basis: 'jornada',
  notes: 'Valores del Código de Trabajo según docs; pendiente de validar con la contadora.',
};

/**
 * The copy goes only into a branch with no business data: a freshly migrated production. Allowed:
 * per-login rows (see PER_LOGIN_TABLES) and the payroll row the migrations insert, with its values
 * unchanged (it is replaced by Supabase's rows).
 */
export function assertTargetReady(target: Tables): void {
  for (const [table, rows] of Object.entries(target)) {
    if (PER_LOGIN_TABLES.includes(table) || !rows.length) continue;
    if (table === 'payroll_settings') {
      const untouched =
        rows.length === 1 && Object.entries(MIGRATION_PAYROLL_SETTINGS).every(([column, value]) => rows[0][column] === value);
      if (untouched) continue;
      throw new Error('payroll_settings on the target was edited or has extra rows: the copy would replace them.');
    }
    throw new Error(`${table} on the target already has ${rows.length} rows: the copy only goes into a branch without business data.`);
  }
}

/** A decimal number scaled to an integer (cents for scale 2), without floating-point sums. */
const scaled = (value: unknown, scale: number): bigint => BigInt(Math.round(Number(value) * 10 ** scale));

function format(total: bigint, scale: number): string {
  const sign = total < 0n ? '-' : '';
  const digits = (total < 0n ? -total : total).toString().padStart(scale + 1, '0');
  return `${sign}${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

/**
 * Money totals per currency, to compare both sides (and for Fran to check against the screens):
 * daily rates, job amounts, and quote lines (quantity × unit price before IVA) in the quote's currency.
 */
export function moneySums(tables: Tables): Record<string, string> {
  const sums = new Map<string, { total: bigint; scale: number }>();
  const add = (key: string, amount: bigint, scale: number) => {
    const entry = sums.get(key) ?? { total: 0n, scale };
    entry.total += amount;
    sums.set(key, entry);
  };
  for (const row of tables.employments ?? []) add(`employments.daily_rate ${row.currency}`, scaled(row.daily_rate, 2), 2);
  for (const row of tables.jobs ?? []) {
    if (row.amount != null) add(`jobs.amount ${row.currency}`, scaled(row.amount, 2), 2);
  }
  const quoteCurrency = new Map((tables.quotes ?? []).map((q) => [q.id, q.currency]));
  for (const row of tables.quote_items ?? []) {
    add(`quote_items ${quoteCurrency.get(row.quote_id)}`, scaled(row.quantity, 2) * scaled(row.unit_price, 2), 4);
  }
  return Object.fromEntries([...sums].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, format(v.total, v.scale)]));
}

const TIMESTAMP = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d+)?(Z|[+-]\d{2}(?::?\d{2})?)$/;

/** Timestamps become UTC with microseconds (each side may print another zone); the rest is unchanged. */
export function normalize(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const m = TIMESTAMP.exec(value);
  if (!m) return value;
  const zone = m[3] === 'Z' ? 'Z' : m[3].length === 3 ? `${m[3]}:00` : m[3].replace(/^([+-]\d{2})(\d{2})$/, '$1:$2');
  const seconds = new Date(`${m[1]}${zone}`).toISOString().slice(0, 19);
  const micros = (m[2] ?? '.').slice(1).padEnd(6, '0').slice(0, 6);
  return `${seconds}.${micros}Z`;
}

const same = (a: unknown, b: unknown) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

/**
 * Differences between the copied rows and what the target reads back, matched by id. Every column
 * of the source row must be equal. Per-login tables may hold rows of other logins.
 */
export function diffTables(source: Tables, target: Tables): string[] {
  const out: string[] = [];
  const tables = [...Object.keys(source), ...Object.keys(target).filter((t) => !(t in source))];
  for (const table of tables) {
    const from = source[table] ?? [];
    const to = target[table] ?? [];
    if (from.length !== to.length && !(PER_LOGIN_TABLES.includes(table) && to.length > from.length)) {
      out.push(`${table}: ${from.length} rows in the source, ${to.length} in the target`);
    }
    const byId = new Map(to.map((row) => [row.id, row]));
    for (const row of from) {
      const copied = byId.get(row.id);
      if (!copied) {
        out.push(`${table} ${String(row.id)}: missing in the target`);
        continue;
      }
      for (const [column, value] of Object.entries(row)) {
        if (!same(value, copied[column])) {
          out.push(
            `${table} ${String(row.id)}: ${column} is ${JSON.stringify(value)} in the source, ` +
              `${JSON.stringify(copied[column])} in the target`,
          );
        }
      }
    }
  }
  return out;
}
