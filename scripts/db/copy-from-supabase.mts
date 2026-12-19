// Copies the real data from Supabase into Neon production, once (phase 6, ADR 0003).
//
//   npm run db:copy -- --rehearse              into a new throwaway branch of production (2 h expiry),
//                                              checked, then deleted (--keep to look at it first)
//   npm run db:copy -- --production            into production. Fran runs it, after a rehearsal.
//   npm run db:copy -- --rehearse --from-branch dev
//                                              source is a Neon branch with fictitious data instead of
//                                              Supabase: tests the script without reading real data
//
// Supabase is only read, with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local.
// Logins cannot move: each login the data points at gets a Neon login with the same email (created
// with NEON_API_KEY if missing), and auth_user_id / created_by are remapped. Everything is inserted in
// one transaction, read back and compared row by row and by money sums per currency; any difference
// rolls it all back. Rows are never printed, only counts and sums.
import { createClient } from '@supabase/supabase-js';
import type pg from 'pg';
import { branchInfo, branchVars, createBranch, deleteBranch } from './lib/branches.mts';
import { connectTo } from './lib/connect.mts';
import {
  assertTargetReady,
  COPY_TABLES,
  diffTables,
  moneySums,
  referencedUsers,
  remapUsers,
  type Row,
  type Tables,
} from './lib/copy.mts';
import { assertBranchAllowed, assertThrowawayBranch } from './lib/migrations.mts';
import { neonQuiet } from './lib/neon-cli.mts';

const PAGE = 1000;
const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(name);
const option = (name: string) => {
  const i = argv.indexOf(name);
  return i === -1 ? undefined : argv[i + 1];
};

interface Login {
  email: string;
  name: string;
}

interface Source {
  label: string;
  tables: Tables;
  missing: string[];
  logins(ids: string[]): Promise<Map<string, Login>>;
  close(): Promise<void>;
}

/** Every business table of a Neon branch, as JSON (the same shape PostgREST gives). */
async function readTables(db: pg.Client): Promise<Tables> {
  await db.query("set time zone 'UTC'");
  const tables: Tables = {};
  for (const table of COPY_TABLES) {
    const { rows } = await db.query(
      `select coalesce(jsonb_agg(to_jsonb(t) order by t.id), '[]'::jsonb) as rows from public.${table} t`,
    );
    tables[table] = rows[0].rows as Row[];
  }
  return tables;
}

async function supabaseSource(): Promise<Source> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY in .env.local.');
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const tables: Tables = {};
  const missing: string[] = [];
  for (const table of COPY_TABLES) {
    const rows: Row[] = [];
    let total = 0;
    for (let from = 0; ; from += PAGE) {
      const { data, error, count } = await sb
        .from(table)
        .select('*', { count: 'exact' })
        .order('id')
        .range(from, from + PAGE - 1);
      if (error?.code === 'PGRST205') {
        missing.push(table);
        break;
      }
      if (error) throw new Error(`Supabase ${table}: ${error.message}`);
      rows.push(...(data as Row[]));
      total = count ?? 0;
      if (rows.length >= total || !data.length) break;
    }
    // A server row limit below PAGE would end the loop early: never copy part of a table.
    if (!missing.includes(table) && rows.length !== total) {
      throw new Error(`Supabase ${table}: read ${rows.length} of ${total} rows.`);
    }
    tables[table] = rows;
  }

  return {
    label: 'Supabase',
    tables,
    missing,
    async logins(ids) {
      const wanted = new Set(ids);
      const out = new Map<string, Login>();
      for (let page = 1; ; page++) {
        const { data, error } = await sb.auth.admin.listUsers({ page, perPage: PAGE });
        if (error) throw new Error(`Supabase logins: ${error.message}`);
        for (const user of data.users) {
          if (!wanted.has(user.id)) continue;
          if (!user.email) throw new Error(`Supabase login ${user.id} has no email: it cannot be matched.`);
          const name = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : user.email;
          out.set(user.id, { email: user.email, name });
        }
        if (data.users.length < PAGE) break;
      }
      return out;
    },
    close: async () => {},
  };
}

/** A Neon branch with fictitious data as the source, to test the copy without real data. */
async function branchSource(name: string): Promise<Source> {
  if (name === 'production') throw new Error('--from-branch is for fictitious data; production is never a source.');
  const vars = branchVars(name);
  const db = await connectTo(vars.DATABASE_URL_UNPOOLED, vars.NEON_BRANCH_ID);
  return {
    label: `Neon ${name}`,
    tables: await readTables(db),
    missing: [],
    async logins(ids) {
      const { rows } = await db.query('select id::text as id, email, name from neon_auth."user" where id::text = any($1)', [ids]);
      return new Map(rows.map((r) => [r.id as string, { email: r.email as string, name: (r.name as string) || r.email }]));
    },
    close: () => db.end(),
  };
}

/** The Neon login for each source login, by email, created on the target branch if missing. */
async function neonLogins(db: pg.Client, branch: string, ids: string[], source: Map<string, Login>) {
  const map = new Map<string, string>();
  let created = 0;
  for (const id of ids) {
    const login = source.get(id);
    if (!login) throw new Error(`Login ${id} is referenced by the data but is not among the source's logins.`);
    const find = () => db.query('select id::text as id from neon_auth."user" where lower(email) = lower($1)', [login.email]);
    let found = await find();
    if (!found.rows.length) {
      neonQuiet(['neon-auth', 'user', 'create', '--branch', branch, '--email', login.email, '--name', login.name]);
      found = await find();
      created++;
    }
    if (!found.rows.length) throw new Error(`Could not create a login on ${branch}.`);
    map.set(id, found.rows[0].id as string);
  }
  console.log(`db:copy: ${ids.length} logins: ${ids.length - created} already on ${branch}, ${created} created.`);
  return map;
}

/** Inserts everything in one transaction and commits only if it all reads back the same. */
async function copy(db: pg.Client, data: Tables, logins: string[]): Promise<Tables> {
  await db.query('begin');
  try {
    // DR-016: the trigger would give each quote a new number; the copy keeps Supabase's.
    await db.query('alter table public.quotes disable trigger quotes_number');
    await db.query('delete from public.user_roles where auth_user_id = any($1::uuid[])', [logins]);
    await db.query('delete from public.user_settings where auth_user_id = any($1::uuid[])', [logins]);
    // The row the migration inserted; Supabase's rows (that row, maybe edited, and later ones) replace it.
    if (data.payroll_settings?.length) await db.query('delete from public.payroll_settings');
    for (const table of COPY_TABLES) {
      const rows = data[table] ?? [];
      if (!rows.length) continue;
      const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]
        .map((c) => `"${c.replaceAll('"', '""')}"`)
        .join(', ');
      await db.query(
        `insert into public.${table} (${columns}) select ${columns} from jsonb_populate_recordset(null::public.${table}, $1::jsonb)`,
        [JSON.stringify(rows)],
      );
    }
    await db.query('alter table public.quotes enable trigger quotes_number');

    const after = await readTables(db);
    const diff = diffTables(data, after);
    const before = JSON.stringify(moneySums(data));
    if (JSON.stringify(moneySums(after)) !== before) diff.push('money sums differ');
    if (diff.length) {
      throw new Error(`the copy does not match the source:\n  ${diff.slice(0, 20).join('\n  ')}${diff.length > 20 ? `\n  … and ${diff.length - 20} more` : ''}`);
    }
    await db.query('commit');
    return after;
  } catch (error) {
    await db.query('rollback');
    throw error;
  }
}

function report(source: Source, data: Tables, after: Tables) {
  console.log(`\n${'table'.padEnd(24)}${source.label.padStart(14)}${'Neon'.padStart(8)}`);
  for (const table of COPY_TABLES) {
    const note = source.missing.includes(table) ? '   (no existe en la fuente)' : '';
    console.log(`${table.padEnd(24)}${String(data[table]?.length ?? 0).padStart(14)}${String(after[table].length).padStart(8)}${note}`);
  }
  console.log('\nSumas por moneda (iguales en ambos lados):');
  for (const [key, sum] of Object.entries(moneySums(after))) console.log(`  ${key.padEnd(30)}${sum.padStart(18)}`);
}

async function main() {
  const rehearse = flag('--rehearse');
  const production = flag('--production');
  const fromBranch = option('--from-branch');
  if (rehearse === production) throw new Error('Pass exactly one of --rehearse or --production.');
  if (fromBranch && !rehearse) throw new Error('--from-branch only rehearses: fictitious data never goes into production.');

  const source = fromBranch ? await branchSource(fromBranch) : await supabaseSource();
  let target = 'production';
  let vars: Record<string, string>;
  if (rehearse) {
    target = `copy-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
    vars = createBranch(target, { parent: 'production', hours: 2 });
  } else {
    vars = branchVars('production');
  }

  let ok = false;
  try {
    if (rehearse) assertThrowawayBranch(branchInfo(target));
    assertBranchAllowed('copy', target, { production });
    const db = await connectTo(vars.DATABASE_URL_UNPOOLED, vars.NEON_BRANCH_ID);
    try {
      assertTargetReady(await readTables(db));
      const ids = referencedUsers(source.tables);
      const map = await neonLogins(db, target, ids, await source.logins(ids));
      const data = remapUsers(source.tables, map);
      const after = await copy(db, data, [...map.values()]);
      report(source, data, after);
      ok = true;
    } finally {
      await db.end();
    }
  } finally {
    await source.close();
    if (rehearse && !(ok && flag('--keep'))) deleteBranch(target);
  }

  if (rehearse && flag('--keep')) {
    console.log(`\ndb:copy: rehearsal kept in ${target} (.env.branch-${target}); it expires in 2 h.`);
    console.log(`  Delete it with: npm run db:branch -- delete ${target}`);
  } else if (rehearse) {
    console.log('\ndb:copy: rehearsal OK; its branch is deleted. Production is unchanged.');
  } else {
    console.log('\ndb:copy: production has the data. Next: switch Netlify production to Neon (netlify.toml).');
  }
}

main().catch((error: Error) => {
  console.error(`db:copy failed: ${error.message}`);
  process.exit(1);
});
