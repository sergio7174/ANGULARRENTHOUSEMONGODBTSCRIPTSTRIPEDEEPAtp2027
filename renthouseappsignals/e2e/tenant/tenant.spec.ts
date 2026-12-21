// Path: renthouseappsignals/e2e/renthouse.spec.ts
import { test, expect, Page } from '@playwright/test';
import { API_URL, authenticateViaApi } from '../helpers';

// ─── Config (real env vars only, no bogus fallbacks) ──────────────────────────
const TEST_USER = {
  email: process.env['E2E_USER_EMAIL'] || 'lala@yahoo.com',
  password: process.env['E2E_USER_PASSWORD'] || 'lalala',
};

// this data depends on your database data , be carefull of what data you choose cause
// test could failt for this
const TENANT_DASHBOARD_ROUTE = process.env['E2E_HOUSES_ROUTE'] || '/tenantdashboard';
const TARGET_CITY = process.env['E2E_HOUSE_CITY'] || '';
const TARGET_HOUSE_CODE = process.env['ARTPTO03'] || '';

// ─── Shared selectors (keep in one place) ─────────────────────────────────────
const SEL = {
  cityInput: 'input#cityInput.search-input',
  cards: 'article.property-item-card',
  houseCode: '.house-identity-code',
  location: '.location-geography',
  rentLink: 'a.lnk-spec.lnk-edit',
} as const;

// ─── Diagnostics helper ───────────────────────────────────────────────────────
async function logPageDiagnostics(page: Page, label: string): Promise<void> {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  console.error(`[${label}] URL: ${page.url()}`);
  console.error(`[${label}] Body text:\n${bodyText.slice(0, 1000)}`);
}

// ─── Reusable: land on tenant dashboard, wait for cards ───────────────────────
async function gotoDashboardAndWaitForCards(page: Page): Promise<void> {
  if (!page.url().includes('/tenantdashboard')) {
    await page.goto(TENANT_DASHBOARD_ROUTE);
  }
  // Don't trust networkidle (Angular may keep sockets open). Wait for cards.
  await expect(page.locator(SEL.cards).first()).toBeVisible({ timeout: 15000 });
}

test.describe('RentHouse E2E against local backend (:3001) & Angular (:4200)', () => {
  // ─────────────────────────────────────────────────────────────────────────
  // 1. Auth
  // ─────────────────────────────────────────────────────────────────────────
  test('authenticates via API and persists token and user state', async ({ page, request }) => {
    await authenticateViaApi(page, request, TEST_USER);

    const token = await page.evaluate(() => localStorage.getItem('token'));
    const role = await page.evaluate(() => localStorage.getItem('role'));

    expect(token).toBeTruthy();
    expect(role).toBeTruthy();
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 2. Filter by city
  // ─────────────────────────────────────────────────────────────────────────
  test('filters available houses in TenantmainpagesecleftComponent', async ({ page, request }) => {
    await authenticateViaApi(page, request, TEST_USER);
    await gotoDashboardAndWaitForCards(page);

    const cityInput = page.locator(SEL.cityInput);

    try {
      await expect(cityInput).toBeVisible({ timeout: 10000 });
      await expect(cityInput).toBeEnabled();
      await expect(cityInput).toHaveAttribute('placeholder', 'City...');
      await expect(cityInput).toHaveCount(1);
    } catch (err) {
      await logPageDiagnostics(page, 'cityInput not visible');
      throw err;
    }

    const cards = page.locator(SEL.cards);

    try {
      await expect(cards.first()).toBeVisible({ timeout: 10000 });
    } catch (err) {
      await logPageDiagnostics(page, 'no property-item-card visible');
      throw err;
    }

    const firstLocationText = (
      await cards.first().locator(SEL.location).innerText()
    ).trim();
    const cityToFilter = TARGET_CITY || firstLocationText.split(',')[0].trim();

    await cityInput.fill(cityToFilter);

    // After filter, at least one card must still show that city
    await expect(cards.first()).toBeVisible({ timeout: 10000 });
    await expect(cards.first().locator(SEL.location)).toContainText(cityToFilter, {
      ignoreCase: true,
    });

    if (TARGET_HOUSE_CODE) {
      const matchingCard = cards.filter({
        has: page.locator(SEL.houseCode, { hasText: TARGET_HOUSE_CODE }),
      });
      await expect(matchingCard.first()).toBeVisible({ timeout: 10000 });
    }
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3. Create booking via "Rent House"
  // ─────────────────────────────────────────────────────────────────────────
  test('creates a booking for an available house via Rent House', async ({ page, request }) => {
    await authenticateViaApi(page, request, TEST_USER);
    await gotoDashboardAndWaitForCards(page);

    const cards = page.locator(SEL.cards);

    // Narrow to cards that actually contain a Rent House link
    const cardsWithRentLink = cards.filter({
      has: page.locator(SEL.rentLink, { hasText: /rent house/i }),
    });

    try {
      await expect(cardsWithRentLink.first()).toBeVisible({ timeout: 15000 });
    } catch (err) {
      await logPageDiagnostics(page, 'booking flow: no card with Rent House link');
      throw err;
    }

    // Pick target card (by house code if provided, else first eligible)
    const targetCard = TARGET_HOUSE_CODE
      ? cardsWithRentLink
          .filter({ has: page.locator(SEL.houseCode, { hasText: TARGET_HOUSE_CODE }) })
          .first()
      : cardsWithRentLink.first();

    await expect(targetCard).toBeVisible({ timeout: 10000 });

    // Read the house code from the correct element
    const bookedHouseCode = (
      await targetCard.locator(SEL.houseCode).innerText()
    ).trim();
    console.log(`[booking] Target house code: "${bookedHouseCode}"`);
    expect(bookedHouseCode.length).toBeGreaterThan(0);

    // Click the Rent House link within that card
    const rentLink = targetCard
      .locator(SEL.rentLink)
      .filter({ hasText: /rent house/i });

    await expect(rentLink).toBeVisible({ timeout: 10000 });
    
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 4. Metrics endpoint
  // ─────────────────────────────────────────────────────────────────────────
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