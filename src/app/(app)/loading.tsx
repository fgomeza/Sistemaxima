// Shown the moment a link is clicked while the next screen renders on the server. Its presence
// also lets <Link> prefetch the layout shell of every (app) route (see ADR 0002).
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Cargando…</span>
      <div className="mb-2 h-8 w-48 rounded-lg bg-slate-200" />
      <div className="mb-6 h-4 w-72 max-w-full rounded bg-slate-200" />
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 rounded-lg bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
