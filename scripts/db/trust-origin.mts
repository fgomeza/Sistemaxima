// Netlify build step (ADR 0003): adds this deploy's own URL to its Neon branch's trusted domains,
// so sign-in works there. Exact URLs only: the wildcard that would match every preview,
// *.netlify.app, would trust every site on Netlify.
//
//   npm run db:trust-origin     does nothing outside Netlify or when DB_PROVIDER is not neon
import { deployOrigin } from './lib/deploy-origin.mts';
import { currentBranch } from './lib/connect.mts';
import { neon, neonQuiet } from './lib/neon-cli.mts';

try {
  const origin = deployOrigin(process.env);
  if (process.env.DB_PROVIDER !== 'neon' || !origin) {
    console.log('db:trust-origin: not a Neon deploy on Netlify: nothing to do.');
  } else {
    const branch = currentBranch();
    if (!branch) throw new Error('NEON_BRANCH is not set for this deploy context.');
    const listed = neon<{ domains?: { domain: string }[] } | { domain: string }[]>(['neon-auth', 'domain', 'list', '--branch', branch]);
    const domains = (Array.isArray(listed) ? listed : (listed?.domains ?? [])).map((d) => d.domain);
    if (domains.includes(origin)) console.log(`db:trust-origin: ${branch} already trusts ${origin}.`);
    else {
      neonQuiet(['neon-auth', 'domain', 'add', origin, '--branch', branch]);
      console.log(`db:trust-origin: ${branch} now trusts ${origin}.`);
    }
  }
} catch (error) {
  console.error(`db:trust-origin failed: ${(error as Error).message}`);
  process.exit(1);
}
