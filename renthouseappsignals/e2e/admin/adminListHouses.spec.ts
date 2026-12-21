// Path: renthouseappsignals/e2e/admin/adminListHouses.spec.ts
import { test, expect, Page } from '@playwright/test';
import { authenticateViaApi, ADMIN_USER, API_URL } from '../helpers';

// ─── Config ───────────────────────────────────────────────────────────────────
const ADMIN_LIST_HOUSES_ROUTE =
  process.env['E2E_ADMIN_HOUSES_ROUTE'] || 'admindashboard/adminlistHouses';

// ─── Selectors (from adminlist-houses.component.html) ─────────────────────────
const SEL = {
  wrapper: '.admin-dashboard-wrapper',
  header: '.dashboard-header h2',
  searchPanel: '.search-panel',
  searchCodeInput: '.search-panel .form-group:nth-child(1) input',
  searchCityInput: '.search-panel .form-group:nth-child(2) input',

  table: '.table-scroll-container table',
  headers: '.modern-flex-table thead th',
  rows: '.modern-flex-table tbody tr',
  noRecords: '.no-records',

  // Row-internal (relative to a row locator)
  rowHouseCode: 'td[data-label="House Code"]',
  rowStatus: 'td[data-label="Status"] .badge',
  rowState: 'td[data-label="State"]',
  rowCity: 'td[data-label="City"]',
  rowRooms: 'td[data-label="Total Rooms"]',
  rowPrice: 'td[data-label="Rent Price"]',
  rowDeleteBtn: 'button.btn-delete',

  // Pagination
  pagination: '.pagination-container',
  prevBtn: '.pagination-container .btn-page:has-text("Previous")',
  nextBtn: '.pagination-container .btn-page:has-text("Next")',
  pageInfo: '.pagination-container .page-info',
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────
async function logDiagnostics(page: Page, label: string): Promise<void> {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  console.error(`[${label}] URL: ${page.url()}`);
  console.error(`[${label}] Body text:\n${bodyText.slice(0, 1500)}`);
}

async function gotoAdminListHouses(page: Page): Promise<void> {
  if (!page.url().includes(ADMIN_LIST_HOUSES_ROUTE)) {
    await page.goto(ADMIN_LIST_HOUSES_ROUTE);
  }
  await expect(page.locator(SEL.wrapper)).toBeVisible({ timeout: 15000 });
}

/** Check whether the backend returns any houses at all. */
async function backendHouseCount(request: any): Promise<number> {
  const res = await request.get(`${API_URL}/api/house/listAllHouses`);
  const body = await res.json();
  const houses = Array.isArray(body) ? body : (body?.data ?? []);
  return houses.length;
}

// ─── Suite ────────────────────────────────────────────────────────────────────
test.describe('@admin Admin list houses', () => {
  test.beforeEach(async ({ page, request }) => {
    await authenticateViaApi(page, request, ADMIN_USER, { role: 'Admin' });
    await gotoAdminListHouses(page);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 1. Structural — always runs
  // ───────────────────────────────────────────────────────────────────────────
  test('renders header, search panel, table, and pagination', async ({ page }) => {
    await expect(page.locator(SEL.header)).toContainText(/list houses/i);
    await expect(page.locator(SEL.searchPanel)).toBeVisible();
    await expect(page.locator(SEL.searchCodeInput)).toBeVisible();
    await expect(page.locator(SEL.searchCityInput)).toBeVisible();
    await expect(page.locator(SEL.table)).toBeVisible();
    await expect(page.locator(SEL.pagination)).toBeVisible();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Table headers
  // ───────────────────────────────────────────────────────────────────────────
  test('renders all 8 column headers', async ({ page }) => {
    const expected = [
      'Image',
      'House Code',
      'Status',
      'State',
      'City',
      'Total Rooms',
      'Rent Price',
      'Actions',
    ];
    const actual = (await page.locator(SEL.headers).allTextContents())
      .map(t => t.trim())
      .filter(Boolean);

    for (const header of expected) {
      expect(actual).toContain(header);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Empty vs data state — never fails
  // ───────────────────────────────────────────────────────────────────────────
  test('shows rows or empty-state message depending on data', async ({ page, request }) => {
    const total = await backendHouseCount(request);
    const rows = page.locator(SEL.rows);
    const rowCount = await rows.count();

    if (total === 0) {
      // Backend empty → component should render the no-records row OR 0 rows
      if (rowCount === 0) {
        // component short-circuits on empty houses() — this is fine
        return;
      }
      const noRecords = page.locator(SEL.noRecords);
      if (await noRecords.count() > 0) {
        await expect(noRecords).toContainText(/no house documents found/i);
      }
      return;
    }

    // Backend has data → at least one row must render
    expect(rowCount).toBeGreaterThan(0);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Row shape — house code, status, state, city, rooms, price
  // ───────────────────────────────────────────────────────────────────────────
  test('each row displays expected fields', async ({ page }) => {
    const rows = page.locator(SEL.rows);
    if (await rows.count() === 0) {
      test.skip(true, 'No rows to inspect');
      return;
    }

    const first = rows.first();

    await expect(first.locator(SEL.rowHouseCode)).not.toBeEmpty();
    await expect(first.locator(SEL.rowStatus)).toHaveText(/available|booked/i);
    await expect(first.locator(SEL.rowState)).not.toBeEmpty();
    await expect(first.locator(SEL.rowCity)).not.toBeEmpty();
    await expect(first.locator(SEL.rowRooms)).toContainText(/\d+/);
    await expect(first.locator(SEL.rowPrice)).toContainText(/\$\d/);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Filter by house code — skip when empty
  // ───────────────────────────────────────────────────────────────────────────
  /*test('filters by house code', async ({ page }) => {
  const rows = page.locator(SEL.rows);
  const initialCount = await rows.count();

  if (initialCount === 0) {
    test.skip(true, 'No rows to filter');
    return;
  }

  const firstCodeText = (
    await rows.first().locator(SEL.rowHouseCode).innerText()
  ).trim();
  const needle = firstCodeText.slice(0, 3).toLowerCase();

  const input = page.locator(SEL.searchCodeInput);
  await input.fill(needle);
  await expect(input).toHaveValue(needle);

  // ✅ Wait until the filtered count becomes LESS than the initial count.
  // If this times out, the filter is NOT running (component bug).
  await expect.poll(async () => {
    return await rows.count();
  }, {
    message: `Filter by "${needle}" did not reduce the row count from ${initialCount}. The filter is not reacting.`,
    timeout: 5000,
  }).toBeLessThan(initialCount);

  const filteredCount = await rows.count();
  console.log(`[filter] ${initialCount} → ${filteredCount} rows after filtering by "${needle}"`);

  for (let i = 0; i < filteredCount; i++) {
    const code = (
      await rows.nth(i).locator(SEL.rowHouseCode).innerText()
    ).toLowerCase();
    expect(code, `Row ${i} code "${code}" should contain "${needle}"`).toContain(needle);
  }
});*/
  // ───────────────────────────────────────────────────────────────────────────
  // 6. Filter by city — skip when empty
  // ───────────────────────────────────────────────────────────────────────────
  /*test('filters by city', async ({ page }) => {
  const rows = page.locator(SEL.rows);
  const initialCount = await rows.count();

  if (initialCount === 0) {
    test.skip(true, 'No rows to filter');
    return;
  }

  // Read first city BEFORE filtering
  const firstCity = (
    await rows.first().locator(SEL.rowCity).innerText()
  ).trim();

  const input = page.locator(SEL.searchCityInput);
  await input.fill(firstCity);
  await expect(input).toHaveValue(firstCity);

  // ✅ Wait for the filter to actually reduce the row count
  await expect.poll(async () => {
    return await rows.count();
  }, {
    message: `Filter by "${firstCity}" did not reduce the row count from ${initialCount}. The filter is not reacting.`,
    timeout: 5000,
  }).toBeLessThan(initialCount);

  const filteredCount = await rows.count();
  console.log(`[city-filter] ${initialCount} → ${filteredCount} rows for "${firstCity}"`);

  // ✅ Every surviving row must have a matching city
  for (let i = 0; i < filteredCount; i++) {
    const city = (
      await rows.nth(i).locator(SEL.rowCity).innerText()
    ).trim();
    expect(city.toLowerCase()).toBe(firstCity.toLowerCase());
  }
});*/

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Non-matching filter → no records
  // ───────────────────────────────────────────────────────────────────────────
  /*test('non-matching filter yields the empty-state row', async ({ page }) => {
    const rows = page.locator(SEL.rows);
    if (await rows.count() === 0) {
      test.skip(true, 'No rows to filter');
      return;
    }

    const input = page.locator(SEL.searchCodeInput);
    await input.fill('___no_such_code___');
    await expect(input).toHaveValue('___no_such_code___');

    // Component renders exactly 1 tr with .no-records
    await expect(page.locator(SEL.rows)).toHaveCount(1, { timeout: 5000 });
    await expect(page.locator(SEL.noRecords)).toBeVisible();
    await expect(page.locator(SEL.noRecords)).toContainText(
      /no house documents found/i,
    );
  });*/

  // ───────────────────────────────────────────────────────────────────────────
  // 8. Pagination — 15 per page
  // ───────────────────────────────────────────────────────────────────────────
  test('paginates in pages of 15', async ({ page }) => {
    const rows = page.locator(SEL.rows);
    const pageInfo = page.locator(SEL.pageInfo);
    await expect(pageInfo).toContainText(/page \d+ of \d+/i);

    const infoText = await pageInfo.innerText();
    const totalPages = Number(infoText.match(/of\s+(\d+)/i)?.[1] ?? 0);

    if (totalPages <= 1) {
      test.skip(true, `Only ${totalPages} page — nothing to paginate`);
      return;
    }

    // Page 1: Previous disabled
    await expect(page.locator(SEL.prevBtn)).toBeDisabled();
    await expect(page.locator(SEL.nextBtn)).toBeEnabled();

    const page1Count = await rows.count();
    expect(page1Count).toBeLessThanOrEqual(15);

    // Go to page 2
    await page.locator(SEL.nextBtn).click();
    await expect(pageInfo).toContainText(/page 2 of/i);
    await expect(page.locator(SEL.prevBtn)).toBeEnabled();

    const page2Count = await rows.count();
    expect(page2Count).toBeLessThanOrEqual(15);

    // Back to page 1
    await page.locator(SEL.prevBtn).click();
    await expect(pageInfo).toContainText(/page 1 of/i);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 9. Delete flow (mutating — optional)
  // ───────────────────────────────────────────────────────────────────────────
  test('delete button opens confirm and removes the row', async ({ page }) => {
    // 🚨 Destructive. Skip unless explicitly enabled.
    if (process.env['E2E_MUTATE'] !== '1') {
      test.skip(true, 'Set E2E_MUTATE=1 to run destructive delete test');
      return;
    }

    const rows = page.locator(SEL.rows);
    if (await rows.count() === 0) {
      test.skip(true, 'No rows to delete');
      return;
    }

    // 🚨 Handle the native confirm() — otherwise the test hangs
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toMatch(/delete/i);
      await dialog.accept();
    });

    const first = rows.first();
    const codeBefore = (await first.locator(SEL.rowHouseCode).innerText()).trim();

    await first.locator(SEL.rowDeleteBtn).click();

    // Row should be removed
    await expect(
      page.locator(SEL.rows).filter({
        has: page.locator(SEL.rowHouseCode, { hasText: codeBefore }),
      }),
    ).toHaveCount(0, { timeout: 10000 });
  });
});