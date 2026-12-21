// Path: renthouseappsignals/e2e/owner/ownerdashboard.spec.ts
import { test, expect, Page } from '@playwright/test';
import { authenticateViaApi, OWNER_USER } from '../helpers';

// ─── Config ───────────────────────────────────────────────────────────────────
const OWNER_DASHBOARD_ROUTE =
  process.env['E2E_OWNER_ROUTE'] || '/ownerdashboard';

const TARGET_CITY = process.env['Pto Cabello'] || '';

// ═════════════════════════════════════════════════════════════════════════════
// AVAILABLE panel (ownermainpagesecleft)
// ═════════════════════════════════════════════════════════════════════════════
const AVAILABLE_PANEL =
  'section.catalog-card-panel:has(.container-title-bar h2:has-text("List Houses for renting"))';

const SEL = {
  availablePanel: AVAILABLE_PANEL,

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

  houseCode: '.house-identity-code',
  location: '.location-geography',
  price: '.rent-price-tag',
  rooms: '.structural-amenities strong',
  badge: '.badge-status.status-vacant',
} as const;

// ═════════════════════════════════════════════════════════════════════════════
// RENTED panel (ownermainpagesecright)
// ═════════════════════════════════════════════════════════════════════════════
const RENTED_PANEL = 'section.rented-card-panel';

const SEL_RENTED = {
  panel: RENTED_PANEL,

  title: `${RENTED_PANEL} .container-title-bar h2`,
  cityInput: `${RENTED_PANEL} input.search-input[placeholder="City..."]`,
  emptyState: `${RENTED_PANEL} .empty-state-fallback`,
  grid: `${RENTED_PANEL} .cards-responsive-grid`,
  cards: `${RENTED_PANEL} article.property-item-card.lease-active`,

  houseCode: '.house-identity-code',
  location: '.location-geography',
  price: '.rent-price-tag',
  ownerChecked: '.structural-amenities span',
  changeStatusBtn: 'button.btn-general.btn-maintenance',
  badgeRented: '.badge-status.status-booked',
  maintReqButtons: 'button.btn-mant-request',
} as const;

// ─── Diagnostics ──────────────────────────────────────────────────────────────
async function logPageDiagnostics(page: Page, label: string): Promise<void> {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  console.error(`[${label}] URL: ${page.url()}`);
  console.error(`[${label}] Body text:\n${bodyText.slice(0, 1200)}`);
}

// ─── Available panel helpers ─────────────────────────────────────────────────
async function gotoAvailablePanel(page: Page): Promise<void> {
  if (!page.url().includes('/ownerdashboard')) {
    await page.goto(OWNER_DASHBOARD_ROUTE);
  }
  await expect(page.locator(SEL.availablePanel)).toBeVisible({ timeout: 15000 });
  await expect(page.locator(SEL.cityInput)).toBeVisible({ timeout: 15000 });
}

async function isAvailableListEmpty(page: Page): Promise<boolean> {
  const cards = page.locator(SEL.cards);
  const empty = page.locator(SEL.emptyState);

  await Promise.race([
    cards.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
    empty.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
  ]);

  const cardCount = await cards.count();
  const emptyCount = await empty.count();

  if (cardCount === 0) {
    console.log(
      `[owner-available] No house cards rendered ` +
        `(emptyState="${emptyCount > 0 ? 'visible' : 'hidden/absent'}").`,
    );
    return true;
  }
  return false;
}

// ─── Rented panel helpers ────────────────────────────────────────────────────
async function gotoRentedPanel(page: Page): Promise<void> {
  if (!page.url().includes('/ownerdashboard')) {
    await page.goto(OWNER_DASHBOARD_ROUTE);
  }

  // Already visible?
  if (await page.locator(SEL_RENTED.panel).isVisible().catch(() => false)) {
    await expect(page.locator(SEL_RENTED.title)).toContainText(
      /list of rented houses/i,
      { timeout: 10000 },
    );
    return;
  }

  // Otherwise, click the tab if it exists
  const tab = page
    .getByRole('button', { name: /list houses rented/i })
    .or(page.getByRole('link', { name: /list houses rented/i }))
    .or(page.getByText(/list houses rented/i))
    .or(page.getByText(/list of rented houses/i));

  if ((await tab.count()) > 0) {
    await tab.first().click();
  }

  await expect(page.locator(SEL_RENTED.panel)).toBeVisible({ timeout: 15000 });
  await expect(page.locator(SEL_RENTED.title)).toContainText(
    /list of rented houses/i,
  );
}

async function isRentedListEmpty(page: Page): Promise<boolean> {
  const cards = page.locator(SEL_RENTED.cards);
  const empty = page.locator(SEL_RENTED.emptyState);

  await Promise.race([
    cards.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
    empty.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
  ]);

  const cardCount = await cards.count();
  const emptyCount = await empty.count();

  if (cardCount === 0) {
    console.log(
      `[owner-rented] No rented cards rendered ` +
        `(emptyState="${emptyCount > 0 ? 'visible' : 'hidden/absent'}").`,
    );
    return true;
  }
  return false;
}

// ═════════════════════════════════════════════════════════════════════════════
// Test suites
// ═════════════════════════════════════════════════════════════════════════════
test.describe('@owner Owner Dashboard E2E (:3001 + :4200)', () => {
  test.beforeEach(async ({ page, request }) => {
    await authenticateViaApi(page, request, OWNER_USER, { role: 'Owner' });
  });
/*
  // ─────────────────────────────────────────────────────────────────────────
  // AVAILABLE PANEL
  // ─────────────────────────────────────────────────────────────────────────
  test.describe('Available houses panel', () => {
    test.beforeEach(async ({ page }) => {
      await gotoAvailablePanel(page);
    });

    test('renders owner catalog panel with search toolbar', async ({ page }) => {
      await expect(page.locator(SEL.title)).toContainText(/list houses for renting/i);
      await expect(page.locator(SEL.cityInput)).toHaveCount(1);
      await expect(page.locator(SEL.cityInput)).toHaveAttribute('placeholder', 'City...');
      await expect(page.locator(SEL.maxPriceInput)).toHaveAttribute('placeholder', 'Max Price');
      await expect(page.locator(SEL.minRoomsInput)).toHaveAttribute('placeholder', 'Min Rooms');
      await expect(page.locator(SEL.availablePanel)).toHaveCount(1);
    });

    test('lists only available houses owned by the logged-in owner', async ({ page }) => {
      const empty = await isAvailableListEmpty(page);

      if (empty) {
        const emptyCount = await page.locator(SEL.emptyState).count();
        if (emptyCount > 0) {
          await expect(page.locator(SEL.emptyState)).toContainText(
            /no active available houses/i,
          );
        }
        return;
      }

      const cards = page.locator(SEL.cards);
      await expect(cards.first().locator(SEL.badge)).toHaveText(/available/i);

      const first = cards.first();
      await expect(first.locator(SEL.houseCode)).not.toBeEmpty();
      await expect(first.locator(SEL.location)).toContainText(/,/);
      await expect(first.locator(SEL.price)).toContainText(/\$\d/);
      await expect(first.locator(SEL.rooms)).toContainText(/\d+/);
    });

    test('filters houses by city', async ({ page }) => {
      if (await isAvailableListEmpty(page)) {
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

    test('filters houses by max price', async ({ page }) => {
      if (await isAvailableListEmpty(page)) {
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

    test('filters houses by minimum rooms', async ({ page }) => {
      if (await isAvailableListEmpty(page)) {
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

    test('pagination navigates pages when more than one page exists', async ({ page }) => {
      if (await isAvailableListEmpty(page)) {
        test.skip(true, 'No owner houses available — pagination test needs data');
        return;
      }

      const pagination = page.locator(SEL.pagination);
      if ((await pagination.count()) === 0) {
        test.skip(true, 'Not enough houses to paginate (totalPages <= 1)');
        return;
      }

      await expect(page.locator(SEL.pageCounter)).toContainText(/page \d+ of \d+/i);
      await expect(page.locator(SEL.prevBtn)).toBeDisabled();
      await expect(page.locator(SEL.nextBtn)).toBeEnabled();

      await page.locator(SEL.nextBtn).click();
      await expect(page.locator(SEL.pageCounter)).toContainText(/page 2 of/i);
      await expect(page.locator(SEL.prevBtn)).toBeEnabled();

      await page.locator(SEL.prevBtn).click();
      await expect(page.locator(SEL.pageCounter)).toContainText(/page 1 of/i);
    });
  });*/

  // ─────────────────────────────────────────────────────────────────────────
  // RENTED PANEL
  // ─────────────────────────────────────────────────────────────────────────
  test.describe('Rented houses panel', () => {
    test.beforeEach(async ({ page }) => {
      await gotoRentedPanel(page);
    });

    test('renders rented panel with title and city search', async ({ page }) => {
      await expect(page.locator(SEL_RENTED.title)).toContainText(
        /list of rented houses/i,
      );
      await expect(page.locator(SEL_RENTED.cityInput)).toHaveCount(1);
      await expect(page.locator(SEL_RENTED.cityInput)).toHaveAttribute(
        'placeholder',
        'City...',
      );
      await expect(page.locator(SEL_RENTED.panel)).toHaveCount(1);
    });

    test('shows valid empty state when owner has no rentals', async ({ page }) => {
      const empty = await isRentedListEmpty(page);

      if (empty) {
        const emptyCount = await page.locator(SEL_RENTED.emptyState).count();
        if (emptyCount > 0) {
          await expect(page.locator(SEL_RENTED.emptyState)).toContainText(
            /no active rental contracts signed/i,
          );
        }
        return;
      }

      await expect(page.locator(SEL_RENTED.cards).first()).toBeVisible();
    });

    /*test('rented cards display house code, price, location, and status badge', async ({
      page,
    }) => {
      if (await isRentedListEmpty(page)) {
        test.skip(true, 'No rented houses for this owner');
        return;
      }

      const first = page.locator(SEL_RENTED.cards).first();

      await expect(first.locator(SEL_RENTED.houseCode)).toContainText(/house code:/i);
      await expect(first.locator(SEL_RENTED.price)).toContainText(
        /house rent price:\s*\$/i,
      );
      await expect(first.locator(SEL_RENTED.location).first()).toContainText(/,/);

      const badge = first.locator(SEL_RENTED.badgeRented).first();
      await expect(badge).toBeVisible();
      await expect(badge).toHaveText(/rented|not applied/i);
    });*/

   /* test('filters rented houses by city', async ({ page }) => {
      if (await isRentedListEmpty(page)) {
        test.skip(true, 'No rented houses for this owner');
        return;
      }

      const cards = page.locator(SEL_RENTED.cards);
      const firstLocationText = (
        await cards.first().locator(SEL_RENTED.location).first().innerText()
      ).trim();
      const cityToFilter = firstLocationText.split(',')[0].trim();

      await page.locator(SEL_RENTED.cityInput).fill(cityToFilter);

      await expect(cards.first().locator(SEL_RENTED.location).first()).toContainText(
        cityToFilter,
        { ignoreCase: true },
      );

      const count = await cards.count();
      for (let i = 0; i < count; i++) {
        await expect(cards.nth(i).locator(SEL_RENTED.location).first()).toContainText(
          cityToFilter,
          { ignoreCase: true },
        );
      }
    });*/

    test('filters to a non-existent city yields zero cards', async ({ page }) => {
      if (await isRentedListEmpty(page)) {
        test.skip(true, 'No rented houses for this owner');
        return;
      }

      await page.locator(SEL_RENTED.cityInput).fill('___no_such_city___');
      await expect(page.locator(SEL_RENTED.cards)).toHaveCount(0, {
        timeout: 5000,
      });
    });

    test('shows Change Status button on non-approved rentals', async ({ page }) => {
      if (await isRentedListEmpty(page)) {
        test.skip(true, 'No rented houses for this owner');
        return;
      }

      const cards = page.locator(SEL_RENTED.cards);
      const count = await cards.count();
      let foundNotApproved = false;

      for (let i = 0; i < count; i++) {
        const badgeText = (
          (await cards.nth(i).locator(SEL_RENTED.badgeRented).first().textContent()) ??
          ''
        ).toLowerCase();

        if (badgeText.includes('not applied')) {
          foundNotApproved = true;
          await expect(cards.nth(i).locator(SEL_RENTED.changeStatusBtn)).toBeVisible();
        }
      }

      if (!foundNotApproved) {
        test.skip(true, 'All rentals already approved — no Change Status button to test');
      }
    });

    test('clicking Change Status marks the rental as approved', async ({ page }) => {
      if (await isRentedListEmpty(page)) {
        test.skip(true, 'No rented houses for this owner');
        return;
      }

      const cards = page.locator(SEL_RENTED.cards);
      const count = await cards.count();

      let targetIndex = -1;
      for (let i = 0; i < count; i++) {
        const text = (
          (await cards.nth(i).locator(SEL_RENTED.badgeRented).first().textContent()) ??
          ''
        ).toLowerCase();
        if (text.includes('not applied')) {
          targetIndex = i;
          break;
        }
      }

      if (targetIndex === -1) {
        test.skip(true, 'No non-approved rentals to mutate');
        return;
      }

      const card = cards.nth(targetIndex);
      const houseCode = (await card.locator(SEL_RENTED.houseCode).innerText()).trim();
      console.log(`[owner-rented] Mutating card: "${houseCode}"`);

      await card.locator(SEL_RENTED.changeStatusBtn).click();

      const refreshedCard = page
        .locator(SEL_RENTED.cards)
        .filter({ has: page.locator(SEL_RENTED.houseCode, { hasText: houseCode }) })
        .first();

      await expect(refreshedCard.locator(SEL_RENTED.badgeRented).first()).toHaveText(
        /rented/i,
        { timeout: 15000 },
      );
      await expect(refreshedCard.locator(SEL_RENTED.changeStatusBtn)).toHaveCount(0);
    });

    
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Cross-cutting probes
  // ─────────────────────────────────────────────────────────────────────────
  test('probe: userId and role are populated', async ({ page }) => {
    const userId = await page.evaluate(() => localStorage.getItem('userId'));
    const role = await page.evaluate(() => localStorage.getItem('role'));
    console.log(`[owner] userId=${userId} role=${role}`);
    expect(userId).toBeTruthy();
    expect(role?.toLowerCase()).toContain('owner');
  });
});

// npx playwright test e2e/owner/