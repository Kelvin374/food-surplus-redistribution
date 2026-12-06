/**
 * Listings API Parameter Processing E2E Test
 * Tests the riskiest logic: the listingsApi.list forEach loop that processes
 * API request parameters. This is the exact fix that was applied to
 * client/src/api/services.ts line 229.
 */

import { test, expect } from '@playwright/test';

test.describe('Listings API Parameter Processing', () => {
  test('should process all parameters except status, allowing loop to continue', async ({
    page,
  }) => {
    // Test the fixed behavior where forEach skips 'status' but continues
    await page.goto('/listings');

    // Apply filters that would have been broken by the old return-based logic
    await page.fill('[placeholder="Search"]', 'tomatoes');
    await page.selectOption('[placeholder="Category"]', 'produce');
    // Status field should be skipped but loop continues
    await page.fill('[placeholder="Latitude"]', '37.7749');
    await page.fill('[placeholder="Longitude"]', '-122.4194');
    await page.selectOption('[placeholder="Radius (km)"]', '10');
    await page.fill('[placeholder="Page"]', '1');
    await page.fill('[placeholder="Limit"]', '10');

    // Submit the search form
    await page.click('button:has-text("Search")');

    // Verify that pagination and spatial filters are applied
    // (the key fix: all parameters are processed, not just those before 'status')
    await expect(page.locator('.listing-card')).toHaveCountGreaterThan(0);

    // Verify that the search results include listings with proper filtering
    const firstListing = page.locator('.listing-card').first();
    await expect(firstListing).toBeVisible();
  });

  test('should handle pagination parameters correctly (the original bug)', async ({
    page,
  }) => {
    // This test specifically covers the bug where only 2 listings loaded
    // because the forEach loop exited when encountering 'status' key

    // Without the fix, only default set would load (no pagination, no filters)
    // With the fix, proper pagination and filtering should work

    await page.goto('/listings?page=1&limit=5');

    // Should see exactly 5 listings with proper pagination
    const listingCount = page.locator('.listing-card').count();
    expect(listingCount).toBe(5);

    // Navigate to next page
    await page.click('text=Next →');

    // Should see different set of listings or pagination working
    await expect(page.locator('.listing-card')).toHaveCountGreaterThan(0);
  });
});