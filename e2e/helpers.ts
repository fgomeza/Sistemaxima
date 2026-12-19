import { expect, type Page } from '@playwright/test';
import { connect } from '../scripts/db/lib/connect.mts';
import { knownCodeRow } from './sign-in-code';

const MAILPIT = 'http://127.0.0.1:54324';
// Set by npm run test:e2e (scripts/db/e2e.mts), which runs on a throwaway Neon branch.
const onNeonBranch = process.env.DB_PROVIDER === 'neon' && Boolean(process.env.E2E_PORT);
const KNOWN_CODE = '246810';

/** Reads the latest login code sent to `email` from the local Mailpit inbox (local Supabase). */
async function mailpitCode(email: string, after: number): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}&limit=1`);
    const body = (await res.json()) as { messages: { ID: string; Created: string }[] };
    const msg = body.messages?.[0];
    if (msg && new Date(msg.Created).getTime() >= after) {
      const full = (await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json()) as { Text: string; HTML: string };
      const code = /\b(\d{6})\b/.exec(full.Text || full.HTML)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No login code for ${email}`);
}

/**
 * Neon: replaces the code Neon Auth emailed with one the test knows. connect() refuses unless
 * DATABASE_URL really is the branch NEON_BRANCH_ID names, which e2e.mts checked is a throwaway one.
 */
async function knownCode(email: string): Promise<string> {
  const row = knownCodeRow(email, KNOWN_CODE);
  const db = await connect();
  try {
    for (let i = 0; i < 30; i++) {
      const res = await db.query('update neon_auth.verification set value = $1 where identifier = $2', [row.value, row.identifier]);
      if (res.rowCount) return KNOWN_CODE;
      await new Promise((r) => setTimeout(r, 500));
    }
  } finally {
    await db.end();
  }
  throw new Error(`Neon Auth stored no code for ${email}`);
}

export async function login(page: Page, email = 'fran@example.test') {
  await page.goto('/login');
  const sentAt = Date.now() - 1000;
  await page.getByLabel('Correo').fill(email);
  await page.getByRole('button', { name: 'Enviarme un código' }).click();
  const codeField = page.getByLabel(/Código enviado/);
  await expect(codeField).toBeVisible();
  const code = onNeonBranch ? await knownCode(email) : await mailpitCode(email, sentAt);
  await codeField.fill(code);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
}
