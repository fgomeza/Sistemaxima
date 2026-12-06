// Copies the local Supabase URL and keys into .env.local, creating it from .env.example if
// needed. Every other line is left untouched.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const out = execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8' });
const status = Object.fromEntries(
  out
    .split('\n')
    .map((l) => l.match(/^([A-Z_]+)="?([^"]*)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const url = status.API_URL;
const publishable = status.PUBLISHABLE_KEY || status.ANON_KEY;
const secret = status.SECRET_KEY || status.SERVICE_ROLE_KEY;
if (!url || !publishable || !secret) {
  console.error('Could not read API_URL and keys from `supabase status`. Is the stack running?');
  process.exit(1);
}

const file = '.env.local';
if (!existsSync(file)) copyFileSync('.env.example', file);
let text = readFileSync(file, 'utf8');
for (const [name, value] of [
  ['NEXT_PUBLIC_SUPABASE_URL', url],
  ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', publishable],
  ['SUPABASE_SECRET_KEY', secret],
]) {
  const line = `${name}=${value}`;
  const re = new RegExp(`^${name}=.*$`, 'm');
  text = re.test(text) ? text.replace(re, line) : `${text.trimEnd()}\n${line}\n`;
}
writeFileSync(file, text);
console.log(`Local Supabase at ${url} → ${file}`);
