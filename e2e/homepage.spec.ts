import { expect, test } from '@playwright/test';

test('shows the RelayLab sandbox entry point', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'RelayLab' })).toBeVisible();
  await expect(page.getByText('A visual webhook reliability sandbox')).toBeVisible();
});
