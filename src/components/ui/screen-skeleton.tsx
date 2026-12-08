/** Placeholder while a screen's data loads: on the first visit and inside Suspense boundaries. */
export function ScreenSkeleton({ header = true }: { header?: boolean }) {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Cargando…</span>
      {header && (
        <>
          <div className="mb-2 h-8 w-48 rounded-lg bg-slate-200" />
          <div className="mb-6 h-4 w-72 max-w-full rounded bg-slate-200" />
        </>
      )}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 rounded-lg bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
