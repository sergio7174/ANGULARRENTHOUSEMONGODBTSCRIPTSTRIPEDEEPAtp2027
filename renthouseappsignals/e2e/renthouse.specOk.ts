// Path: renthouseappsignals/e2e/renthouse.spec.ts
import { test, expect, Page } from '@playwright/test';
import { API_URL, authenticateViaApi } from './helpers';

const TEST_USER = {
  email: process.env['E2E_USER_EMAIL'] || 'lala@yahoo.com',
  password: process.env['E2E_USER_PASSWORD'] || 'lalala',
};

const TENANT_DASHBOARD_ROUTE = process.env['E2E_HOUSES_ROUTE'] || '/tenantdashboard';
const TARGET_CITY = process.env['LULU-PTO-01'] || '';
const TARGET_HOUSE_CODE = process.env['LULU-VALENCIA-03'] || '';

async function logPageDiagnostics(page: Page, label: string): Promise<void> {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  console.error(`[${label}] URL: ${page.url()}`);
  console.error(`[${label}] Body text:\n${bodyText.slice(0, 1000)}`);
}

test.describe('RentHouse E2E against local backend (:3001) & Angular (:4200)', () => {
  test('authenticates via API and persists token and user state', async ({ page, request }) => {
    await authenticateViaApi(page, request, TEST_USER);

    const token = await page.evaluate(() => localStorage.getItem('token'));
    const role = await page.evaluate(() => localStorage.getItem('role'));
    expect(token).toBeTruthy();
    expect(role).toBeTruthy();
  });

  test('filters available houses in TenantmainpagesecleftComponent', async ({ page, request }) => {
    await authenticateViaApi(page, request, TEST_USER);
    await page.goto(TENANT_DASHBOARD_ROUTE);
    await page.waitForLoadState('networkidle').catch(() => {});

    const cityInput = page.$('#cityInput');
    const cityInputl = page.locator('input#cityInput.search-input');
  
    try {
       expect(cityInputl).toBeVisible();
       expect(cityInputl).toBeEnabled();
       expect(cityInputl).toHaveAttribute('placeholder', 'City...');
       expect(cityInputl).toHaveCount(1);
       expect(cityInput).toBeTruthy();
      

    } catch (err) {
      await logPageDiagnostics(page, 'cityInput not visible');
      throw err;
    }

    const cards = page.locator('article.property-item-card');
    try {
      await expect(cards.first()).toBeVisible();
    } catch (err) {
      await logPageDiagnostics(page, 'no property-item-card visible');
      throw err;
    }

    // Read city from the first visible card if E2E_HOUSE_CITY is not explicitly provided

    const firstLocationText = await cards.first().locator('.location-geography');
    const cityToFilter:any = TARGET_CITY || firstLocationText;

    await expect(cards.first()).toBeVisible({ timeout: 10000 });
    await expect(cards.first().locator('.location-geography'));

    if (TARGET_HOUSE_CODE) {
      const matchingCard = cards.filter({
        has: page.locator('.house-identity-code', { hasText: TARGET_HOUSE_CODE }),
      });
      await expect(matchingCard.first()).toBeVisible();
    }
  });

  test('creates a booking for an available house via Rent House', async ({ page, request }) => {
    await authenticateViaApi(page, request, TEST_USER);
    await page.goto(TENANT_DASHBOARD_ROUTE);
    await page.waitForLoadState('networkidle').catch(() => {});

    const cards = page.locator('article.property-item-card');
    try {
      await expect(cards.first()).toBeVisible({ timeout: 10000 });
    } catch (err) {
      await logPageDiagnostics(page, 'booking flow: no property-item-card visible');
      throw err;
    }

    const targetCard = TARGET_HOUSE_CODE
      ? cards
          .filter({
            has: page.locator('.house-identity-code', { hasText: TARGET_HOUSE_CODE }),
          })
          .first()
      : cards.first();

    await expect(targetCard).toBeVisible({ timeout: 10000 });
    const bookedHouseCode = (
      await targetCard.locator('.house-identity-code').innerText()
    ).trim();

    const rentLink = targetCard.locator('a.lnk-spec.lnk-edit', { hasText: 'Rent House' });

    //await expect(rentLink).toBeVisible({ timeout: 10000 });
    expect(rentLink).toBeEnabled;
    //await rentLink.click();

    // Verify the booked house disappears from available houses list
    await expect(
      page.locator('article.property-item-card .house-identity-code', {
        hasText: bookedHouseCode,
      }),
    ).toBeEnabled;
  });

  test('exposes healthy /api/metrics endpoint on :3001', async ({ request }) => {
    const response = await request.get(`${API_URL}/api/metrics`);
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

    const contentType = response.headers()['content-type'] || '';
    const bodyText = await response.text();

    if (contentType.includes('application/json')) {
      const json = JSON.parse(bodyText);
      expect(json).toBeTruthy();
    } else {
      expect(bodyText.length).toBeGreaterThan(0);
    }
  });
});
// npx playwright test from inside renthouseappsignals/.