import 'server-only';
import type { TimeFormat } from '@/domain/time-of-day';
import { founderClient } from '../session';

type Result<D> = { data: D; error: { message: string } | null };

/** Rows of a list query; throws on error. */
function must<D>(r: Result<D>): NonNullable<D> {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<D>;
}

/** One row or null (maybeSingle); throws on error. */
function maybe<D>(r: Result<D>): D {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

export async function getCompany() {
  const supabase = await founderClient();
  return maybe(await supabase.from('company').select('*').maybeSingle());
}

export async function listPeople(opts: { activeOnly?: boolean } = {}) {
  const supabase = await founderClient();
  let q = supabase.from('people').select('*').order('full_name');
  if (opts.activeOnly) q = q.eq('is_active', true);
  return must(await q);
}

export async function getPerson(id: string) {
  const supabase = await founderClient();
  return maybe(await supabase.from('people').select('*').eq('id', id).maybeSingle());
}

export async function listEmployments(personId?: string) {
  const supabase = await founderClient();
  let q = supabase.from('employments').select('*').order('start_date', { ascending: false });
  if (personId) q = q.eq('person_id', personId);
  return must(await q);
}

export async function getRole(authUserId: string | null) {
  if (!authUserId) return null;
  const supabase = await founderClient();
  const row = maybe(await supabase.from('user_roles').select('role').eq('auth_user_id', authUserId).maybeSingle());
  return row?.role ?? null;
}

export async function listClients(opts: { search?: string; activeOnly?: boolean } = {}) {
  const supabase = await founderClient();
  let q = supabase.from('clients').select('*').order('name');
  if (opts.activeOnly) q = q.eq('is_active', true);
  if (opts.search) q = q.ilike('name', `%${opts.search.replace(/[%_]/g, '')}%`);
  return must(await q);
}

export async function getClient(id: string) {
  const supabase = await founderClient();
  return maybe(await supabase.from('clients').select('*').eq('id', id).maybeSingle());
}

const JOB_SELECT =
  '*, client:clients!jobs_client_id_fkey(id, name), end_client:clients!jobs_end_client_id_fkey(id, name), quote:quotes!jobs_quote_id_fkey(id, quote_number)';

export async function listJobs(opts: { from?: string; to?: string; status?: string; clientId?: string } = {}) {
  const supabase = await founderClient();
  let q = supabase.from('jobs').select(JOB_SELECT);
  if (opts.from) q = q.gte('scheduled_date', opts.from);
  if (opts.to) q = q.lte('scheduled_date', opts.to);
  if (opts.status) q = q.eq('status', opts.status);
  if (opts.clientId) q = q.eq('client_id', opts.clientId);
  q = q.order('scheduled_date', { ascending: !!opts.from && !opts.to }).order('start_time');
  return must(await q.limit(200));
}

export async function getJob(id: string) {
  const supabase = await founderClient();
  return maybe(await supabase.from('jobs').select(JOB_SELECT).eq('id', id).maybeSingle());
}

export async function listCrew(jobId: string) {
  const supabase = await founderClient();
  return must(
    await supabase
      .from('job_workers')
      .select('*, person:people!job_workers_person_id_fkey(id, full_name, short_name)')
      .eq('job_id', jobId),
  );
}

export async function listTimeEntries(opts: { workDate?: string; jobId?: string; personId?: string }) {
  const supabase = await founderClient();
  let q = supabase
    .from('time_entries')
    .select('*, person:people!time_entries_person_id_fkey(id, full_name, short_name), job:jobs!time_entries_job_id_fkey(id, title)');
  if (opts.workDate) q = q.eq('work_date', opts.workDate);
  if (opts.jobId) q = q.eq('job_id', opts.jobId);
  if (opts.personId) q = q.eq('person_id', opts.personId);
  return must(await q.order('work_date').order('start_time'));
}

export async function getTimeEntry(id: string) {
  const supabase = await founderClient();
  return maybe(await supabase.from('time_entries').select('*').eq('id', id).maybeSingle());
}

export async function listHolidays() {
  const supabase = await founderClient();
  return must(await supabase.from('holidays').select('*').order('holiday_date', { ascending: false }));
}

export async function listPayrollRates() {
  const supabase = await founderClient();
  return must(
    await supabase.from('payroll_rates').select('*').order('effective_from', { ascending: false }).order('payer'),
  );
}

/** Crew person ids per job, in one query. */
export async function listCrewsForJobs(jobIds: string[]): Promise<Record<string, string[]>> {
  if (jobIds.length === 0) return {};
  const supabase = await founderClient();
  const rows = must(await supabase.from('job_workers').select('job_id, person_id').in('job_id', jobIds));
  const out: Record<string, string[]> = {};
  for (const r of rows) (out[r.job_id] ??= []).push(r.person_id);
  return out;
}

/** Q9.4: the user's time format; 24 h until they save one. RLS returns only their own row. */
export async function getTimeFormat(userId: string): Promise<TimeFormat> {
  const supabase = await founderClient();
  const row = maybe(await supabase.from('user_settings').select('time_format').eq('auth_user_id', userId).maybeSingle());
  return row?.time_format === '12h' ? '12h' : '24h';
}
