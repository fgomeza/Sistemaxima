import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('a visitor without a session is sent to /login', async ({ page }) => {
  await page.goto('/planilla');
  await expect(page).toHaveURL(/\/login$/);
});

test('a worker login has no access (Q1.5)', async ({ page }) => {
  await page.goto('/login');
  await login(page, 'trabajador@example.test').catch(() => {});
  await page.goto('/');
  await expect(page).toHaveURL(/\/sin-acceso$/);
});

test('founder records a night shift and sees it in the payroll report', async ({ page }) => {
  await login(page);

  await page.goto('/horas?fecha=2026-11-24');
  await page.getByLabel('Agregar persona').selectOption({ label: 'Trabajador Uno Ejemplo' });
  // TimeField: one box for the hour (labelled by the field) and one for the minutes.
  await page.getByLabel('Entrada', { exact: true }).fill('20');
  await page.getByLabel('Entrada, minutos').fill('00');
  await page.getByLabel('Salida', { exact: true }).fill('04');
  await page.getByLabel('Salida, minutos').fill('00');
  await expect(page.getByText('nocturna').first()).toBeVisible();
  await expect(page.getByText('2 h extra').first()).toBeVisible();
  await page.getByRole('button', { name: 'Guardar turnos' }).click();
  await expect(page.getByText('Turno guardado.')).toBeVisible();

  await page.goto('/planilla?desde=2026-11-01&hasta=2026-11-30');
  await expect(page.getByRole('cell', { name: 'Trabajador Uno Ejemplo' })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Exportar Excel' }).click();
  expect((await download).suggestedFilename()).toBe('planilla_2026-11-01_2026-11-30.xlsx');
});
