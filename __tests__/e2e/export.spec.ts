import { test, expect } from '@playwright/test';

test.describe('Export', () => {
  test.skip(true, 'Requires authenticated session with a document');

  test('export dialog opens from editor', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();

    await page.click('text=/export/i');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await expect(page.locator('text=/markdown|docx|format/i')).toBeVisible();
  });

  test('can select export format', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await page.click('text=/export/i');

    // Select markdown format
    await page.locator('text=Markdown').click();
    await expect(page.locator('text=/download|export/i')).toBeEnabled();
  });

  test('markdown export triggers download', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await page.click('text=/export/i');

    await page.locator('text=Markdown').click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('text=/download|export/i'),
    ]);

    expect(download.suggestedFilename()).toMatch(/\.md$/);
  });

  test('docx export triggers download', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await page.click('text=/export/i');

    await page.locator('text=DOCX').click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('text=/download|export/i'),
    ]);

    expect(download.suggestedFilename()).toMatch(/\.docx$/);
  });
});
