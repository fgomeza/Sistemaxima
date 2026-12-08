import { firstOfMonth, lastOfMonth, todayInCostaRica } from '@/domain/dates';
import { reportParamsSchema } from '@/server/schemas';

/** Report period from the query string; defaults to the current month (Q2.0: any range works). */
export function reportPeriod(sp: Record<string, string | string[] | undefined>) {
  const parsed = reportParamsSchema.safeParse({
    desde: typeof sp.desde === 'string' ? sp.desde : undefined,
    hasta: typeof sp.hasta === 'string' ? sp.hasta : undefined,
    persona: typeof sp.persona === 'string' && sp.persona ? sp.persona : undefined,
  });
  const today = todayInCostaRica();
  const data = parsed.success ? parsed.data : {};
  let from = data.desde ?? firstOfMonth(today);
  let to = data.hasta ?? lastOfMonth(from);
  if (to < from) [from, to] = [to, from];
  return { from, to, personId: data.persona };
}
