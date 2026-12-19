import { describe, expect, it } from 'vitest';
import { clientConfig } from '../../scripts/db/lib/connect.mts';

// The scripts run in the Netlify build: a dropped connection must fail the build, never hang it.
// (A migration once waited forever on a dead connection while the compute went to sleep.)
describe('clientConfig (scripts/db)', () => {
  const config = clientConfig('postgres://u:p@host/db?sslmode=require');

  it('verifies the server certificate', () => {
    expect(config.connectionString).toBe('postgres://u:p@host/db?sslmode=verify-full');
  });

  it('notices a dead connection and gives up instead of waiting forever', () => {
    expect(config.keepAlive).toBe(true);
    expect(config.connectionTimeoutMillis).toBe(30_000);
    expect(config.query_timeout).toBe(300_000);
  });
});
