import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('root redirects to login or dashboard', async ({ page }) => {
    await page.goto('/');
    // Should redirect somewhere meaningful
    await expect(page).not.toHaveURL(/^http:\/\/localhost:3000\/$/);
  });

  test('login page has sign up link', async ({ page }) => {
    await page.goto('/login');
    const signupLink = page.locator('a[href*="signup"]');
    await expect(signupLink).toBeVisible();
  });

  test('404 page for unknown routes', async ({ page }) => {
    const response = await page.goto('/totally-nonexistent-page');
    expect(response?.status()).toBe(404);
  });
});

test.describe('Authenticated Navigation', () => {
  test.skip(true, 'Requires authenticated session');

  test('sidebar navigation links work', async ({ page }) => {
    await page.goto('/documents');
    await expect(page.locator('nav')).toBeVisible();

    // Click settings link
    await page.locator('a[href*="settings"]').click();
    await expect(page).toHaveURL(/settings/);
  });

  test('breadcrumbs show on document page', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await expect(page.locator('[data-testid="breadcrumbs"]')).toBeVisible();
  });

  test('document switcher works', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    // Open document switcher
    await page.locator('[data-testid="doc-switcher"]').click();
    await expect(page.locator('[role="listbox"], [role="menu"]')).toBeVisible();
  });
});
