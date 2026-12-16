'use server';
import 'server-only';
import { z } from 'zod';
import { dbError, parseForm, type ActionState } from '../forms';
import { acceptQuoteSchema, quoteItemsSchema, quoteSchema, quoteStatusSchema, uuid } from '../schemas';
import { founderClient } from '../session';

// S-010 client quotes. The client refetches its queries after each success (ADR 0002).

/** Q8.9: lines and data change only while the quote is borrador or enviada. */
const EDITABLE = ['borrador', 'enviada'];

export async function createQuote(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(quoteSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  // DR-016: the database assigns quote_number.
  const { data, error } = await supabase.from('quotes').insert(parsed.data).select('id').single();
  if (error) return dbError(error);
  return { status: 'ok', id: data.id };
}

export async function updateQuote(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(quoteSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('quotes')
    .update(parsed.data)
    .eq('id', uuid.parse(id))
    .in('status', EDITABLE)
    .select('id');
  if (error) return dbError(error);
  if (data.length === 0) return { status: 'error', message: 'Solo se puede editar una cotización en borrador o enviada.' };
  return { status: 'ok', message: 'Guardado.' };
}

export async function saveQuoteItems(quoteId: string, input: unknown): Promise<ActionState> {
  const parsed = quoteItemsSchema.safeParse(input);
  if (!parsed.success) return { status: 'error', message: z.prettifyError(parsed.error) };
  const id = uuid.parse(quoteId);
  const supabase = await founderClient();
  const { data: quote, error: readError } = await supabase.from('quotes').select('status').eq('id', id).maybeSingle();
  if (readError) return dbError(readError);
  if (!quote) return { status: 'error', message: 'Cotización no encontrada.' };
  if (!EDITABLE.includes(quote.status)) {
    return { status: 'error', message: 'Solo se pueden cambiar las líneas de una cotización en borrador o enviada.' };
  }
  // Replace all lines, numbered in their new order.
  const { error: deleteError } = await supabase.from('quote_items').delete().eq('quote_id', id);
  if (deleteError) return dbError(deleteError);
  if (parsed.data.length > 0) {
    const { error } = await supabase
      .from('quote_items')
      .insert(parsed.data.map((item, i) => ({ ...item, quote_id: id, line_number: i + 1 })));
    if (error) return dbError(error);
  }
  return { status: 'ok', message: 'Líneas guardadas.' };
}

export async function setQuoteStatus(quoteId: string, status: string): Promise<ActionState> {
  const parsed = quoteStatusSchema.safeParse(status);
  if (!parsed.success) return { status: 'error', message: 'Estado no válido.' };
  const supabase = await founderClient();
  const { error } = await supabase.from('quotes').update({ status: parsed.data }).eq('id', uuid.parse(quoteId));
  return error ? dbError(error) : { status: 'ok' };
}

/** R28: accept the quote and create its job (DR-019); the client then opens the job to add the crew. */
export async function acceptQuote(quoteId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(acceptQuoteSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase.rpc('accept_quote', {
    p_quote_id: uuid.parse(quoteId),
    p_scheduled_date: parsed.data.scheduled_date,
    p_start_time: parsed.data.start_time,
    p_amount: parsed.data.amount,
  });
  if (error) return error.code === 'P0001' ? { status: 'error', message: error.message } : dbError(error);
  return { status: 'ok', id: data };
}
