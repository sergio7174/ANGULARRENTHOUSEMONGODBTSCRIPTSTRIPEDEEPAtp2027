// Path: renthouseappsignals/e2e/admin/adminKpi.spec.ts
import { test, expect, Page } from '@playwright/test';
import { authenticateViaApi, ADMIN_USER, API_URL } from '../helpers';

// ─── Config ───────────────────────────────────────────────────────────────────
const ADMIN_DASHBOARD_ROUTE =
  process.env['E2E_ADMIN_ROUTE'] || '/admindashboard';

// ─── Selectors (from kpimatrixsection.component.html) ─────────────────────────
const SEL = {
  section: 'section.kpi-matrix-section',
  grid: '.kpi-grid',
  cards: '.glass-kpi-card',

  // Card-internal (relative to each card)
  iconWrapper: '.kpi-icon-wrapper',
  value: '.kpi-value',
  label: '.kpi-label',
} as const;

// ─── Expected KPI labels (order matters — must match the template) ────────────
const EXPECTED_KPIS = [
  'Total Properties',
  'Active Contracts',
  'Incoming Funds',
  'Maintenance Req.',
  'Active Users',
  'Active Tenants',
  'Active Owners',
  'Active Admins',
] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────
async function logDiagnostics(page: Page, label: string): Promise<void> {
  const bodyText = await page.locator('body').innerText().catch(() => '');
  console.error(`[${label}] URL: ${page.url()}`);
  console.error(`[${label}] Body text:\n${bodyText.slice(0, 1500)}`);
}

async function gotoAdminKpi(page: Page): Promise<void> {
  if (!page.url().includes(ADMIN_DASHBOARD_ROUTE)) {
    await page.goto(ADMIN_DASHBOARD_ROUTE);
  }
  await expect(page.locator(SEL.section)).toBeVisible({ timeout: 15000 });
  await expect(page.locator(SEL.cards)).toHaveCount(8);
}

/**
 * Returns true when the KPI cards show placeholder / empty values
 * (e.g. stats() is still null OR the backend is on the wrong port).
 */
async function areKpiValuesEmpty(page: Page): Promise<boolean> {
  const values = await page.locator(SEL.cards).locator(SEL.value).allTextContents();
  return values.every((v) => v.trim() === '' || v.trim() === '0');
}

// ─── Suite ────────────────────────────────────────────────────────────────────
test.describe('@admin Admin KPI matrix', () => {
  test.beforeEach(async ({ page, request }) => {
    await authenticateViaApi(page, request, ADMIN_USER, { role: 'Admin' });
    await gotoAdminKpi(page);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 1. Panel structure — always runs, no data dependency
  // ───────────────────────────────────────────────────────────────────────────
  test('renders 8 KPI cards with correct labels', async ({ page }) => {
    await expect(page.locator(SEL.section)).toBeVisible();
    await expect(page.locator(SEL.cards)).toHaveCount(EXPECTED_KPIS.length);

    const labels = await page.locator(SEL.cards).locator(SEL.label).allTextContents();
    const trimmed = labels.map((l) => l.trim());

    for (let i = 0; i < EXPECTED_KPIS.length; i++) {
      expect(trimmed[i]).toBe(EXPECTED_KPIS[i]);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Every card has an icon, a value slot, and a label
  // ───────────────────────────────────────────────────────────────────────────
  test('every KPI card renders icon, value, and label', async ({ page }) => {
    const cards = page.locator(SEL.cards);
    const count = await cards.count();

    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      await expect(card.locator(SEL.iconWrapper)).toBeVisible();
      await expect(card.locator(SEL.value)).toHaveCount(1);
      await expect(card.locator(SEL.label)).toHaveCount(1);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Backend contract — /api/metrics returns all expected fields
  //    This is the test that catches the :3000 vs :3001 bug
  // ───────────────────────────────────────────────────────────────────────────
  test('backend /api/metrics returns all required fields', async ({ request }) => {
    const res = await request.get(`${API_URL}/api/metrics`);
    expect(res.ok(), `GET ${API_URL}/api/metrics failed: ${res.status()}`).toBeTruthy();

    const body = await res.json();
    const data = body?.data ?? body;
    expect(data).toBeTruthy();

    const requiredFields = [
      'activeContracts',
      'incomingFunds',
      'maintenanceRequests',
      'activeUsersCount',
      'tenants',
      'owners',
      'admins',
    ] as const;

    for (const field of requiredFields) {
      expect(
        data,
        `Missing field "${field}" in /api/metrics response`,
      ).toHaveProperty(field);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. UI reflects backend data — the key integration assertion
  // ───────────────────────────────────────────────────────────────────────────
  test('KPI values match backend /api/metrics payload', async ({ page, request }) => {
  const res = await request.get(`${API_URL}/api/metrics`);
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  const stats = body?.data ?? body;

  const cards = page.locator(SEL.cards);

  async function valueOf(label: string): Promise<string> {
    const card = cards.filter({ hasText: label }).first();
    await expect(card).toBeVisible({ timeout: 10000 });
    return (await card.locator(SEL.value).innerText()).trim();
  }

  if (typeof stats.activeContracts === 'number') {
    expect(await valueOf('Active Contracts')).toBe(String(stats.activeContracts));
  }

  if (typeof stats.maintenanceRequests === 'number') {
    expect(await valueOf('Maintenance Req.')).toBe(String(stats.maintenanceRequests));
  }

  if (typeof stats.activeUsersCount === 'number') {
    expect(await valueOf('Active Users')).toBe(String(stats.activeUsersCount));
  }

  if (typeof stats.tenants === 'number') {
    expect(await valueOf('Active Tenants')).toBe(String(stats.tenants));
  }

  if (typeof stats.owners === 'number') {
    expect(await valueOf('Active Owners')).toBe(String(stats.owners));
  }

  if (typeof stats.admins === 'number') {
    expect(await valueOf('Active Admins')).toBe(String(stats.admins));
  }

  if (typeof stats.incomingFunds === 'number') {
    const funds = await valueOf('Incoming Funds');
    expect(funds).toMatch(/\$[\d,]+\.\d{2}/);
  }
});

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Total Properties — must equal GET /api/house/listAllHouses length
  //    This is the test that catches the `.total` bug
  // ───────────────────────────────────────────────────────────────────────────
  test('Total Properties count matches /api/house/listAllHouses length', async ({
  page,
  request,
}) => {
  const res = await request.get(`${API_URL}/api/house/listAllHouses`);
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  const houses = Array.isArray(body) ? body : (body?.data ?? []);
  const expectedCount = houses.length;

  // ✅ Filter the card directly by its own text — no nested `has:`
  const card = page.locator(SEL.cards).filter({ hasText: 'Total Properties' }).first();
  await expect(card).toBeVisible({ timeout: 10000 });

  const value = (await card.locator(SEL.value).innerText()).trim();

  expect(
    value,
    `UI shows "${value}" but backend has ${expectedCount} houses`,
  ).toBe(String(expectedCount));
});
});