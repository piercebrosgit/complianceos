import { test, expect } from '@playwright/test';

test.describe('Validation', () => {
  test.skip(true, 'Requires authenticated session with a document');

  test('validation sidebar opens', async ({ page }) => {
    // Navigate to an existing document
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();

    // Open validation panel
    await page.click('text=/validate|check/i');
    await expect(page.locator('text=/select checks/i')).toBeVisible();
  });

  test('can select and run deterministic checks', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await page.click('text=/validate|check/i');

    // Select structure check
    await page.locator('text=Structure').click();
    await page.click('text=/run/i');

    // Wait for results
    await expect(page.locator('text=/passed|failed|issue/i')).toBeVisible({ timeout: 15000 });
  });

  test('validation results show per-section breakdown', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await page.click('text=/validate|check/i');

    await page.locator('text=Incomplete Content').click();
    await page.click('text=/run/i');

    await expect(page.locator('text=/passed|found|marker/i')).toBeVisible({ timeout: 15000 });
  });
});
