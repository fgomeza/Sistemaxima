/**
 * DEV marker in the header on the Neon dev branch (fictitious data), so it is never mistaken for
 * the real data (ADR 0003). NEXT_PUBLIC_DB_ENV is fixed per Netlify context at build time:
 * `dev` on deploy previews and branch deploys, `prod` in production (netlify.toml).
 */
export function EnvBadge({ env = process.env.NEXT_PUBLIC_DB_ENV }: { env?: string }) {
  if (env !== 'dev') return null;
  return (
    <span
      aria-label="Datos de prueba (rama dev)"
      title="Datos de prueba (rama dev)"
      className="rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-bold tracking-wide text-amber-800 ring-1 ring-amber-300"
    >
      DEV
    </span>
  );
}
