import { test, expect } from '@playwright/test';

// These tests require an authenticated session.
// Set up auth state via storageState or login before each test.
test.describe('Document CRUD', () => {
  test.skip(true, 'Requires authenticated session — configure storageState');

  test('documents page loads', async ({ page }) => {
    await page.goto('/documents');
    await expect(page.locator('h1')).toContainText(/documents/i);
  });

  test('create new document', async ({ page }) => {
    await page.goto('/documents');
    await page.click('text=/new document/i');
    await expect(page).toHaveURL(/documents\/.*\//);
  });

  test('open existing document', async ({ page }) => {
    await page.goto('/documents');
    // Click the first document in the list
    await page.locator('[data-testid="document-row"]').first().click();
    await expect(page).toHaveURL(/documents\/[a-f0-9-]+/);
  });

  test('document editor loads with toolbar', async ({ page }) => {
    await page.goto('/documents');
    await page.locator('[data-testid="document-row"]').first().click();
    await expect(page.locator('[data-testid="editor-toolbar"]')).toBeVisible();
  });

  test('delete document with confirmation', async ({ page }) => {
    await page.goto('/documents');
    const docCount = await page.locator('[data-testid="document-row"]').count();
    // Open context menu or delete button on first doc
    await page.locator('[data-testid="document-row"]').first().locator('[data-testid="delete-btn"]').click();
    // Confirm dialog
    await page.click('text=/confirm|delete/i');
    // Should have one fewer doc
    await expect(page.locator('[data-testid="document-row"]')).toHaveCount(docCount - 1);
  });
});
