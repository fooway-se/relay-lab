import { expect, test } from '@playwright/test';

test('shows the RelayLab sandbox entry point', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'RelayLab' })).toBeVisible();
  await expect(page.getByText('A visual webhook reliability sandbox')).toBeVisible();
});

test('recovers queued events after a receiver outage', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');

  await expect(page.getByLabel('Retrying events')).toHaveText('0');
  await page.getByRole('button', { name: 'Take receiver offline' }).click();
  await expect(page.getByText('Receiver offline', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.getByRole('button', { name: 'Pause simulation' })).toBeVisible();
  await page.clock.fastForward(1_000);
  await expect(page.getByLabel('Retrying events')).toHaveText('3');

  await page.getByRole('button', { name: 'Restore receiver' }).click();
  await expect(page.getByText('Receiver online', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await page.clock.fastForward(3_000);
  await expect(page.getByLabel('Delivered events')).toHaveText('0');

  await page.getByRole('button', { name: 'Start simulation' }).click();
  await page.clock.fastForward(1_000);
  await expect(page.getByLabel('Delivered events')).toHaveText('3');

  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await expect(page.getByRole('button', { name: 'Start simulation' })).toBeVisible();
});
