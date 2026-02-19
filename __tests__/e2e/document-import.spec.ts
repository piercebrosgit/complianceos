import { test, expect } from '@playwright/test';

test.describe('Document Import', () => {
  test.skip(true, 'Requires authenticated session — configure storageState');

  test('import dialog opens from documents page', async ({ page }) => {
    await page.goto('/documents');
    await page.click('text=/import/i');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await expect(page.locator('text=/upload|drop/i')).toBeVisible();
  });

  test('import dialog shows doc type selector', async ({ page }) => {
    await page.goto('/documents');
    await page.click('text=/import/i');
    await expect(page.locator('text=/prd|report|guide/i')).toBeVisible();
  });

  test('upload markdown file creates document', async ({ page }) => {
    await page.goto('/documents');
    await page.click('text=/import/i');

    // Create a test markdown file
    const content = '# Test Document\n\n## Introduction\n\nHello world.\n\n## Conclusion\n\nGoodbye.';
    const buffer = Buffer.from(content);

    // Upload via file input
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test-import.md',
      mimeType: 'text/markdown',
      buffer,
    });

    // Wait for import to complete
    await expect(page.locator('text=/success|created/i')).toBeVisible({ timeout: 10000 });
  });

  test('rejects unsupported file types', async ({ page }) => {
    await page.goto('/documents');
    await page.click('text=/import/i');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('fake pdf'),
    });

    await expect(page.locator('text=/unsupported|invalid/i')).toBeVisible();
  });
});
