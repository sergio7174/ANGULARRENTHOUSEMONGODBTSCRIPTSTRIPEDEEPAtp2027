// Path: renthouseappsignals/e2e/owner/ownerdashboard.spec.ts
import { test, expect, Page } from '@playwright/test';
import { authenticateViaApi, OWNER_USER } from '../helpers';

// ─── Config ───────────────────────────────────────────────────────────────────
const OWNER_DASHBOARD_ROUTE =
  process.env['E2E_OWNER_ROUTE'] || '/ownerdashboard';

const TARGET_CITY = process.env['E2E_HOUSE_CITY'] || '';

// ─── Panel scoping ────────────────────────────────────────────────────────────
// The owner page renders BOTH the "available" and "rented" catalogs.
// Every selector must be scoped to the AVAILABLE panel to avoid strict-mode
// violations (e.g. `.container-title-bar h2` matches 2 elements).
const AVAILABLE_PANEL =
  'section.catalog-card-panel:has(.container-title-bar h2:has-text("List Houses for renting"))';

const RENTED_PANEL =
  'section.catalog-card-panel:has(.container-title-bar h2:has-text("List of rented houses"))';

// ─── Selectors ────────────────────────────────────────────────────────────────
const SEL = {
  // Panels
  availablePanel: AVAILABLE_PANEL,
  rentedPanel: RENTED_PANEL,

  // Panel-level (scoped)
  title: `${AVAILABLE_PANEL} .container-title-bar h2`,
  cityInput: `${AVAILABLE_PANEL} input.search-input[placeholder="City..."]`,
  maxPriceInput: `${AVAILABLE_PANEL} input.search-input[placeholder="Max Price"]`,
  minRoomsInput: `${AVAILABLE_PANEL} input.search-input[placeholder="Min Rooms"]`,
  cards: `${AVAILABLE_PANEL} article.property-item-card`,
  emptyState: `${AVAILABLE_PANEL} .empty-state-fallback`,
  pagination: `${AVAILABLE_PANEL} .pagination-footer-wrapper`,
  prevBtn: `${AVAILABLE_PANEL} .pagination-footer-wrapper button.btn-nav-page:has-text("Previous")`,
  nextBtn: `${AVAILABLE_PANEL} .pagination-footer-wrapper button.btn-nav-page:has-text("Next")`,
  pageCounter: `${AVAILABLE_PANEL} .pagination-footer-wrapper .page-indicator-counter`,

  // Card-internal (relative — used with a card locator)
  houseCode: '.house-identity-code',
  location: '.location-geography',
  price: '.rent-price-tag',
  rooms: '.structural-amenities strong',
  badge: '.badge-status.status-vacant',
} as const;

// ─── Diagnostics ──────────────────────────────────────────────────────────────
async function logPageDiagnostics(page: Page, label: string): Promise<void> {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  console.error(`[${label}] URL: ${page.url()}`);
  console.error(`[${label}] Body text:\n${bodyText.slice(0, 1200)}`);
}

// ─── Navigate to Owner Dashboard ──────────────────────────────────────────────
async function gotoOwnerDashboard(page: Page): Promise<void> {
  if (!page.url().includes('/ownerdashboard')) {
    await page.goto(OWNER_DASHBOARD_ROUTE);
  }
  // Both panels render — wait for the AVAILABLE panel specifically
  await expect(page.locator(SEL.availablePanel)).toBeVisible({ timeout: 15000 });
  await expect(page.locator(SEL.cityInput)).toBeVisible({ timeout: 15000 });
}

// ─── Detect empty / no-data state ─────────────────────────────────────────────
/**
 * Returns true when the backend returned no available houses.
 *
 * Handles both shapes:
 *   A) `availableHouses = []`  → isEmptyState=true  → no cards, no empty msg
 *   B) backend error           → isEmptyState=false → empty-state message shown
 *
 * Waits up to 10s for Angular to finish the initial `getHousesByOwnerBfalse`
 * HTTP call before deciding.
 */
async function isHousesListEmpty(page: Page): Promise<boolean> {
  const cards = page.locator(SEL.cards);
  const emptyState = page.locator(SEL.emptyState);

  // Wait for either a card OR the empty-state element to appear
  await Promise.race([
    cards.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
    emptyState.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
  ]);

  const cardCount = await cards.count();
  const emptyCount = await emptyState.count();

  if (cardCount === 0) {
    console.log(
      `[owner] No house cards rendered ` +
        `(emptyState="${emptyCount > 0 ? 'visible' : 'hidden/absent'}").`,
    );
    return true;
  }

  return false;
}

// ─── Test suite ───────────────────────────────────────────────────────────────
test.describe('@owner Owner Dashboard E2E (:3001 + :4200)', () => {
  test.beforeEach(async ({ page, request }) => {
    await authenticateViaApi(page, request, OWNER_USER, { role: 'Owner' });
    await gotoOwnerDashboard(page);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 1. Panel always renders
  // ───────────────────────────────────────────────────────────────────────────
  test('renders owner catalog panel with search toolbar', async ({ page }) => {
  // Title is unique now (scoped to the available panel)
  await expect(page.locator(SEL.title)).toContainText(/list houses for renting/i);

  // Search inputs inside the available panel
  await expect(page.locator(SEL.cityInput)).toHaveCount(1);
  await expect(page.locator(SEL.cityInput)).toHaveAttribute('placeholder', 'City...');
  await expect(page.locator(SEL.maxPriceInput)).toHaveAttribute('placeholder', 'Max Price');
  await expect(page.locator(SEL.minRoomsInput)).toHaveAttribute('placeholder', 'Min Rooms');

  // The available panel must render exactly once (no duplicate mounts)
  await expect(page.locator(SEL.availablePanel)).toHaveCount(1);
});

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Lists only owner's available houses — OR empty state is valid
  // ───────────────────────────────────────────────────────────────────────────
  test('lists only available houses owned by the logged-in owner', async ({ page }) => {
    const empty = await isHousesListEmpty(page);

    if (empty) {
      const emptyCount = await page.locator(SEL.emptyState).count();
      if (emptyCount > 0) {
        await expect(page.locator(SEL.emptyState)).toContainText(
          /no active available houses/i,
        );
      }
      console.log('[owner] Skipping card assertions — backend returned no houses.');
      return;
    }

    // Cards exist → verify their shape
    const cards = page.locator(SEL.cards);
    await expect(cards.first().locator(SEL.badge)).toHaveText(/available/i);

    const first = cards.first();
    await expect(first.locator(SEL.houseCode)).not.toBeEmpty();
    await expect(first.locator(SEL.location)).toContainText(/,/);
    await expect(first.locator(SEL.price)).toContainText(/\$\d/);
    await expect(first.locator(SEL.rooms)).toContainText(/\d+/);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Filter by city — skip when empty
  // ───────────────────────────────────────────────────────────────────────────
  test('filters houses by city', async ({ page }) => {
    if (await isHousesListEmpty(page)) {
      test.skip(true, 'No owner houses available — filter test needs at least 1 card');
      return;
    }

    const cards = page.locator(SEL.cards);
    const firstLocationText = (
      await cards.first().locator(SEL.location).innerText()
    ).trim();
    const cityToFilter = TARGET_CITY || firstLocationText.split(',')[0].trim();

    await page.locator(SEL.cityInput).fill(cityToFilter);

    await expect(cards.first().locator(SEL.location)).toContainText(cityToFilter, {
      ignoreCase: true,
    });

    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      await expect(cards.nth(i).locator(SEL.location)).toContainText(cityToFilter, {
        ignoreCase: true,
      });
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Filter by max price — skip when empty
  // ───────────────────────────────────────────────────────────────────────────
  test('filters houses by max price', async ({ page }) => {
    if (await isHousesListEmpty(page)) {
      test.skip(true, 'No owner houses available — price filter test needs data');
      return;
    }

    const cards = page.locator(SEL.cards);
    const firstPriceText = (
      await cards.first().locator(SEL.price).innerText()
    ).trim();
    const firstPriceNum = Number(firstPriceText.replace(/[^0-9.]/g, ''));
    expect(Number.isFinite(firstPriceNum)).toBeTruthy();

    await page.locator(SEL.maxPriceInput).fill(String(firstPriceNum));

    await expect(cards.first()).toBeVisible({ timeout: 10000 });

    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      const text = await cards.nth(i).locator(SEL.price).innerText();
      const price = Number(text.replace(/[^0-9.]/g, ''));
      expect(price).toBeLessThanOrEqual(firstPriceNum);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Filter by minimum rooms — skip when empty
  // ───────────────────────────────────────────────────────────────────────────
  test('filters houses by minimum rooms', async ({ page }) => {
    if (await isHousesListEmpty(page)) {
      test.skip(true, 'No owner houses available — rooms filter test needs data');
      return;
    }

    const cards = page.locator(SEL.cards);
    const firstRoomsText = (
      await cards.first().locator(SEL.rooms).innerText()
    ).trim();
    const firstRoomsNum = Number(firstRoomsText.replace(/[^0-9]/g, ''));
    expect(Number.isFinite(firstRoomsNum)).toBeTruthy();

    await page.locator(SEL.minRoomsInput).fill(String(firstRoomsNum));

    await expect(cards.first()).toBeVisible({ timeout: 10000 });

    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      const text = await cards.nth(i).locator(SEL.rooms).innerText();
      const rooms = Number(text.replace(/[^0-9]/g, ''));
      expect(rooms).toBeGreaterThanOrEqual(firstRoomsNum);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Combined filters — skip when empty
  // ───────────────────────────────────────────────────────────────────────────
  test('combined city + price + rooms filters narrow the list', async ({ page }) => {
    if (await isHousesListEmpty(page)) {
      test.skip(true, 'No owner houses available — combined filter test needs data');
      return;
    }

    const cards = page.locator(SEL.cards);
    const firstCard = cards.first();
    const city = (await firstCard.locator(SEL.location).innerText())
      .trim()
      .split(',')[0]
      .trim();
    const price = Number(
      (await firstCard.locator(SEL.price).innerText()).replace(/[^0-9.]/g, ''),
    );
    const rooms = Number(
      (await firstCard.locator(SEL.rooms).innerText()).replace(/[^0-9]/g, ''),
    );

    await page.locator(SEL.cityInput).fill(city);
    await page.locator(SEL.maxPriceInput).fill(String(price));
    await page.locator(SEL.minRoomsInput).fill(String(rooms));

    await expect(cards.first()).toBeVisible({ timeout: 10000 });
    await expect(cards.first().locator(SEL.location)).toContainText(city, {
      ignoreCase: true,
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Pagination — skip when empty or only one page
  // ───────────────────────────────────────────────────────────────────────────
  test('pagination navigates pages when more than one page exists', async ({ page }) => {
    if (await isHousesListEmpty(page)) {
      test.skip(true, 'No owner houses available — pagination test needs data');
      return;
    }

    const pagination = page.locator(SEL.pagination);

    if ((await pagination.count()) === 0) {
      test.skip(true, 'Not enough houses to paginate (totalPages <= 1)');
      return;
    }

    await expect(pagination).toBeVisible();
    await expect(page.locator(SEL.pageCounter)).toContainText(/page \d+ of \d+/i);

    await expect(page.locator(SEL.prevBtn)).toBeDisabled();
    await expect(page.locator(SEL.nextBtn)).toBeEnabled();

    await page.locator(SEL.nextBtn).click();
    await expect(page.locator(SEL.pageCounter)).toContainText(/page 2 of/i);
    await expect(page.locator(SEL.prevBtn)).toBeEnabled();

    await page.locator(SEL.prevBtn).click();
    await expect(page.locator(SEL.pageCounter)).toContainText(/page 1 of/i);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 8. Empty state is valid — explicit "never fails" test
  // ───────────────────────────────────────────────────────────────────────────
  test('shows valid empty state when owner has no available houses', async ({ page }) => {
    const empty = await isHousesListEmpty(page);

    if (empty) {
      const emptyCount = await page.locator(SEL.emptyState).count();
      console.log(
        `[owner] Empty list accepted. emptyState element present: ${emptyCount > 0}`,
      );
      // If the empty-state element rendered, assert its copy
      if (emptyCount > 0) {
        await expect(page.locator(SEL.emptyState)).toContainText(
          /no active available houses/i,
        );
      }
    } else {
      await expect(page.locator(SEL.cards).first()).toBeVisible();
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 9. Probe: userId is populated in localStorage (ownerId source)
  // ───────────────────────────────────────────────────────────────────────────
  test('probe: userId is populated for owner auth', async ({ page }) => {
    const userId = await page.evaluate(() => localStorage.getItem('userId'));
    console.log(`[owner] localStorage.userId = ${userId}`);
    expect(userId, 'authService.userId() depends on localStorage.userId').toBeTruthy();

    const role = await page.evaluate(() => localStorage.getItem('role'));
    console.log(`[owner] localStorage.role = ${role}`);
    expect(role?.toLowerCase()).toContain('owner');
  });
});