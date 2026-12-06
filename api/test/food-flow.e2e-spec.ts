/*
 * Food Flow E2E Test
 * Tests the critical user flow: registration → login → listing creation → claim → impact tracking
 * This covers the riskiest logic in the application ensuring end-to-end functionality.
 */

import { test, expect } from '@playwright/test';

test.describe('Food Surplus Redistribution E2E Tests', () => {
  test('complete user flow: register, create listing, claim, verify impact', async ({
    page,
  }) => {
    // 1. Navigate to auth page and register new user
    await page.goto('/auth');
    await page.click('text=Register');

    await page.fill('[placeholder="e.g. user@example.com"]', 'test@example.com');
    await page.fill('[placeholder="password"]', 'SecurePass123!');
    await page.click('button:has-text("Create Account")');

    // Wait for redirect to home or dashboard
    await page.waitForURL('/**');

    // 2. Create a new food surplus listing
    await page.click('text=Create Listing');
    await page.fill('[placeholder="Listing title"]', 'Fresh Tomatoes - 5kg');
    await page.fill('[placeholder="Description"]', 'Excess tomatoes from garden, still fresh');
    await page.selectOption('[placeholder="Category"]', 'Produce');
    await page.fill('[placeholder="Quantity"]', '5');
    await page.selectOption('[placeholder="Unit"]', 'kg');
    await page.fill('[placeholder="Latitude"]', '37.7749');
    await page.fill('[placeholder="Longitude"]', '-122.4194');
    await page.selectOption('[placeholder="Radius (km)"]', '10');
    await page.click('button:has-text("Publish Listing")');

    // 3. Verify listing appears in listings page
    await page.click('text=Listings');
    await expect(page.locator('text=Fresh Tomatoes - 5kg')).toBeVisible();

    // 4. Receiver logs in and claims the listing
    await page.click('text=Login');
    await page.fill('[placeholder="e.g. user@example.com"]', 'test@example.com');
    await page.fill('[placeholder="password"]', 'SecurePass123!');
    await page.click('button:has-text("Sign In")');

    await page.click('text=My Listings');
    // Should see claim option for our listing
    await page.click('text=Claim')?.first();

    // 5. Verify claim was successful and impact updated
    await expect(page.locator('text=Claim successful')).toBeVisible();
    await expect(
      page.locator('text=CO2 savings'),
    ).toBeVisible();

    // 6. Verify impact metrics displayed
    await page.click('text=Impact');
    await expect(
      page.locator('text=Total CO2 saved'),
    ).toBeVisibleWithinTimeout(3000);
  });
});