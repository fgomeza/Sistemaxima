import { defineConfig } from "@neon/config/v1";

// Seeded by `neon config init --from-branch` from production.
// The AI Gateway is not readable from a branch (always available, credential-gated), so add
// `aiGateway: true` if the policy should declare it.
// No buckets: the only approved upload is one file per supplier quote (AR-003), not built yet.
// An empty bucket costs nothing to recreate: `neon buckets create <name>` or a `buckets` entry here.
export default defineConfig({
  auth: true,
});
