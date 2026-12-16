import 'server-only';
import { founderClient } from '../session';

// S-010 client quotes.

const QUOTE_SELECT =
  '*, client:clients!quotes_client_id_fkey(id, name, kind), end_client:clients!quotes_end_client_id_fkey(id, name), items:quote_items(id, line_number, description, quantity, unit, unit_price)';

export async function listQuotes(opts: { search?: string; clientId?: string } = {}) {
  const supabase = await founderClient();
  let q = supabase.from('quotes').select(QUOTE_SELECT);
  if (opts.clientId) q = q.eq('client_id', opts.clientId);
  if (opts.search) q = q.ilike('quote_number', `%${opts.search.replace(/[%_]/g, '')}%`);
  const { data, error } = await q.order('quote_date', { ascending: false }).order('quote_number', { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return data;
}

export async function getQuote(id: string) {
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('quotes')
    .select(QUOTE_SELECT)
    .eq('id', id)
    .order('line_number', { referencedTable: 'quote_items' })
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listJobsOfQuote(quoteId: string) {
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('jobs')
    .select('id, title, status, scheduled_date, start_time, amount, currency')
    .eq('quote_id', quoteId)
    .order('scheduled_date');
  if (error) throw new Error(error.message);
  return data;
}
