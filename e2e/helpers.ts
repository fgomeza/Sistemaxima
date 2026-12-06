import { expect, type Page } from '@playwright/test';

const MAILPIT = 'http://127.0.0.1:54324';

/** Reads the latest login code sent to `email` from the local Mailpit inbox. */
async function latestCode(email: string, after: number): Promise<string> {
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

export async function login(page: Page, email = 'fran@example.test') {
  await page.goto('/login');
  const sentAt = Date.now() - 1000;
  await page.getByLabel('Correo').fill(email);
  await page.getByRole('button', { name: 'Enviarme un código' }).click();
  const code = await latestCode(email, sentAt);
  await page.getByLabel(/Código enviado/).fill(code);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
}
