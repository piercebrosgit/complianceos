import { test, expect } from '@playwright/test';

test.describe('Settings', () => {
  test.skip(true, 'Requires authenticated session');

  test('settings page loads', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('text=/settings/i')).toBeVisible();
  });

  test('appearance settings show theme options', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('text=/theme|appearance/i')).toBeVisible();
    await expect(page.locator('text=/light|dark|system/i')).toBeVisible();
  });

  test('API key section is visible', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('text=/api key|gemini/i')).toBeVisible();
  });

  test('debug logs page loads', async ({ page }) => {
    await page.goto('/settings/logs');
    await expect(page.locator('text=/logs|debug/i')).toBeVisible();
  });
});
