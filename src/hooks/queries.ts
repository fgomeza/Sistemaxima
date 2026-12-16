'use client';
import { keepPreviousData, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { todayInCostaRica } from '@/domain/dates';
import { apiGet, qs } from '@/lib/api-client';
import type { JobView } from '@/lib/job-views';
import { reportPeriod } from '@/lib/report-period';
import { SECTION_HREFS } from '@/lib/sections';
import type { HomeView, PreferencesView, SessionView } from '@/server/views/home';
import type { EntryView, HoursView } from '@/server/views/hours';
import type { JobDetailView, JobsView, NewJobView } from '@/server/views/jobs';
import type { NewQuoteView, QuotesView, QuoteView } from '@/server/views/quotes';
import type { ClientsView, ClientView, CompanyView, PeopleView, PersonView } from '@/server/views/directory';
import type { CalculatorView, HolidaysView, PayrollSettingsView, PayrollView, RatesView } from '@/server/views/payroll';

// One query per screen (ADR 0002): the key is the screen plus its parameters, the path is its
// /api route. Types come from the server views (type-only imports, erased at build time).

export interface ViewDef<T> {
  key: readonly unknown[];
  path: string;
  /** Keep showing the previous data while parameters change in place (date, filter, search). */
  keep: boolean;
  /** Phantom: carries the response type. */
  _type?: T;
}

const def = <T>(key: readonly unknown[], path: string, keep = false): ViewDef<T> => ({ key, path, keep });

export const views = {
  session: () => def<SessionView>(['session'], '/api/session'),
  home: () => def<HomeView>(['inicio'], '/api/inicio'),
  hours: (fecha: string) => def<HoursView>(['horas', fecha], `/api/horas${qs({ fecha })}`, true),
  entry: (id: string) => def<EntryView>(['turno', id], `/api/horas/${id}`),
  jobs: (vista: JobView) => def<JobsView>(['trabajos', vista], `/api/trabajos${qs({ vista })}`, true),
  newJob: () => def<NewJobView>(['trabajos-nuevo'], '/api/trabajos/nuevo'),
  job: (id: string) => def<JobDetailView>(['trabajo', id], `/api/trabajos/${id}`),
  quotes: (q: string) => def<QuotesView>(['cotizaciones', q], `/api/cotizaciones${qs({ q })}`, true),
  newQuote: () => def<NewQuoteView>(['cotizaciones-nueva'], '/api/cotizaciones/nueva'),
  quote: (id: string) => def<QuoteView>(['cotizacion', id], `/api/cotizaciones/${id}`),
  clients: (q: string) => def<ClientsView>(['clientes', q], `/api/clientes${qs({ q })}`, true),
  client: (id: string) => def<ClientView>(['cliente', id], `/api/clientes/${id}`),
  people: () => def<PeopleView>(['personas'], '/api/personas'),
  person: (id: string) => def<PersonView>(['persona', id], `/api/personas/${id}`),
  company: () => def<CompanyView>(['empresa'], '/api/empresa'),
  payroll: (p: { from: string; to: string; personId?: string }) =>
    def<PayrollView>(
      ['planilla', p.from, p.to, p.personId ?? ''],
      `/api/planilla${qs({ desde: p.from, hasta: p.to, persona: p.personId })}`,
      true,
    ),
  calculator: () => def<CalculatorView>(['calculadora'], '/api/planilla/calculadora'),
  holidays: () => def<HolidaysView>(['feriados'], '/api/configuracion/feriados'),
  rates: () => def<RatesView>(['cargas'], '/api/configuracion/cargas'),
  payrollSettings: () => def<PayrollSettingsView>(['parametros'], '/api/configuracion/parametros'),
  preferences: () => def<PreferencesView>(['preferencias'], '/api/configuracion/preferencias'),
};

export function useView<T>(d: ViewDef<T>) {
  return useQuery({
    queryKey: d.key,
    queryFn: () => apiGet<T>(d.path),
    placeholderData: d.keep ? keepPreviousData : undefined,
  });
}

export function prefetchView<T>(client: QueryClient, d: ViewDef<T>) {
  return client.prefetchQuery({ queryKey: d.key, queryFn: () => apiGet<T>(d.path) });
}

/** The default data of each nav section, so the nav can load it before the click. */
export function sectionView(href: string): ViewDef<unknown> | null {
  switch (href) {
    case '/':
      return views.home();
    case '/horas':
      return views.hours(todayInCostaRica());
    case '/trabajos':
      return views.jobs('proximos');
    case '/planilla':
      return views.payroll(reportPeriod({}));
    case '/cotizaciones':
      return views.quotes('');
    case '/clientes':
      return views.clients('');
    case '/personas':
      return views.people();
    case '/empresa':
      return views.company();
    default:
      return null;
  }
}

/**
 * Handlers that start loading a section's data on hover, focus or touch: by the click, it is
 * usually cached already. Prefetched data counts as fresh, so nothing is fetched twice.
 */
export function usePrefetchSection() {
  const client = useQueryClient();
  return (href: string) => {
    const prefetch = () => {
      const d = sectionView(href);
      if (d) void prefetchView(client, d);
    };
    return { onPointerEnter: prefetch, onFocus: prefetch, onTouchStart: prefetch };
  };
}

/** Runs `task` when the browser is idle, so preloading never competes with the current screen. */
function whenIdle(task: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, 200);
  return () => window.clearTimeout(id);
}

/**
 * Preloads the full page of every main section at startup (router.prefetch with kind 'full', not
 * just the shell up to loading.tsx), so every navigation is instant, the first one included.
 * Unlike <Link> prefetching, this does not need the link to be visible (on a phone most nav links
 * are hidden). Data is not preloaded: each screen fetches its own when visited, behind its
 * skeleton, or earlier when its nav link is hovered, focused or touched (usePrefetchSection).
 * Repeats when the app comes back to the foreground; fresh pages are not fetched again
 * (staleTimes). Route prefetching only runs in production.
 */
export function usePreloadSections() {
  const router = useRouter();
  useEffect(() => {
    const preload = () => {
      for (const href of SECTION_HREFS) router.prefetch(href, { kind: 'full' });
    };
    let cancel = whenIdle(preload);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      cancel();
      cancel = whenIdle(preload);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancel();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [router]);
}
