import { execFileSync } from 'node:child_process';
import path from 'node:path';

const bin = path.resolve(import.meta.dirname, '../../../node_modules/.bin/neon');

/**
 * Runs the Neon CLI (devDependency `neon`, pinned) and returns its JSON output. The project comes
 * from `.neon` (written by `neon init`) or NEON_PROJECT_ID. Output can hold credentials: callers
 * never print it whole.
 */
export function neon<T = unknown>(args: string[]): T {
  const out = execFileSync(bin, [...args, '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return (out.trim() ? JSON.parse(out) : null) as T;
}

/** Same, for commands whose output is not needed; stderr is shown on failure. */
export function neonQuiet(args: string[]): void {
  execFileSync(bin, args, { stdio: ['ignore', 'ignore', 'inherit'] });
}
