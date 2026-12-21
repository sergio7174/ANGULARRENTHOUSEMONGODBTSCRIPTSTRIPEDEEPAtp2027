// Path: renthouseappsignals/e2e/helpers.ts
import { APIRequestContext, Page, expect } from '@playwright/test';

// ─── API config ───────────────────────────────────────────────────────────────
export const API_URL = process.env['E2E_API_URL'] || 'http://localhost:3001';
export const LOGIN_API_PATH = process.env['E2E_LOGIN_API_PATH'] || '/api/auth/login';
export const SIGNUP_API_PATH = process.env['E2E_SIGNUP_API_PATH'] || '/api/auth/signup';

// ─── Roles & routes ──────────────────────────────────────────────────────────
export type Role = 'Tenant' | 'Owner' | 'Admin';

export const ROLE_HOME: Record<Role, string> = {
  Tenant: process.env['E2E_TENANT_ROUTE'] || '/tenantdashboard',
  Owner: process.env['E2E_OWNER_ROUTE'] || '/ownerdashboard',
  Admin: process.env['E2E_ADMIN_ROUTE'] || '/admindashboard',
};

// ─── Credentials ─────────────────────────────────────────────────────────────
export interface Credentials {
  email: string;
  password: string;
}

export interface AuthOptions {
  role?: Role;
  landingRoute?: string;
  profile?: Partial<{
    fullName: string;
    ide: string;
    phoneNumber: string;
  }>;
  navigate?: boolean;
}

// ─── Default users per role ──────────────────────────────────────────────────
export const TENANT_USER: Credentials = {
  email: process.env['E2E_USER_EMAIL'] || 'lala@yahoo.com',
  password: process.env['E2E_USER_PASSWORD'] || 'lalala',
};

export const OWNER_USER: Credentials = {
  email: process.env['E2E_OWNER_EMAIL'] || 'lulu@yahoo.com',
  password: process.env['E2E_OWNER_PASSWORD'] || 'lululu',
};

export const ADMIN_USER: Credentials = {
  email: process.env['E2E_ADMIN_EMAIL'] || 'sergio@yahoo.com',
  password: process.env['E2E_ADMIN_PASSWORD'] || 'sergio7',
};

// ─── Core auth helper ────────────────────────────────────────────────────────
export async function authenticateViaApi(
  page: Page,
  request: APIRequestContext,
  creds: Credentials = TENANT_USER,
  options: AuthOptions = {},
): Promise<{ token: string; user: Record<string, any> }> {
  const { role = 'Tenant', navigate = true } = options;
  const landingRoute = options.landingRoute || ROLE_HOME[role];

  const email = creds.email || TENANT_USER.email;
  const password = creds.password || TENANT_USER.password;

  // ── 1. Try login ───────────────────────────────────────────────────────────
  let response = await request.post(`${API_URL}${LOGIN_API_PATH}`, {
    data: { email, password },
  });

  let rawBody = await response.text();
  expect(
    response.ok(),
    `API login to ${API_URL}${LOGIN_API_PATH} failed (${response.status()}): ${rawBody}`,
  ).toBeTruthy();

  let parsed = JSON.parse(rawBody);
  let payload = parsed?.data ?? parsed;

  // ── 2. Auto-signup if user doesn't exist ───────────────────────────────────
  if (!payload?.token && /does not exist/i.test(payload?.message ?? '')) {
    const profile = options.profile ?? {};
    const signupResponse = await request.post(`${API_URL}${SIGNUP_API_PATH}`, {
      data: {
        fullName: profile.fullName ?? `${role} E2E`,
        email,
        password,
        ide: profile.ide ?? `E2E-${role.toUpperCase()}-1001`,
        phoneNumber: profile.phoneNumber ?? '5550001234',
        role,
      },
    });

    const signupBody = await signupResponse.text();
    expect(
      signupResponse.ok(),
      `Auto-signup at ${API_URL}${SIGNUP_API_PATH} failed (${signupResponse.status()}): ${signupBody}`,
    ).toBeTruthy();

    response = await request.post(`${API_URL}${LOGIN_API_PATH}`, {
      data: { email, password },
    });
    rawBody = await response.text();
    parsed = JSON.parse(rawBody);
    payload = parsed?.data ?? parsed;
  }

  // ── 3. Validate token ──────────────────────────────────────────────────────
  const token: string = payload?.token || payload?.accessToken || '';
  const user: Record<string, any> = payload?.user || {};

  expect(
    token,
    `Login endpoint returned no token. message="${payload?.message ?? ''}". ` +
      `Check role="${role}" credentials (${email}) or E2E_SIGNUP_API_PATH.`,
  ).toBeTruthy();

  // ── 4. Seed storage before Angular bootstraps ──────────────────────────────
  await page.addInitScript(
    ({ tokenValue, userObj, fallbackEmail, roleFallback }) => {
      localStorage.setItem('token', tokenValue);
      localStorage.setItem('accessToken', tokenValue);
      sessionStorage.setItem('token', tokenValue);

      const resolvedRole = userObj?.['role'] || roleFallback;
      localStorage.setItem('userRole', resolvedRole);
      localStorage.setItem('role', resolvedRole);
      sessionStorage.setItem('userRole', resolvedRole);
      sessionStorage.setItem('role', resolvedRole);
      sessionStorage.setItem('userChoise', resolvedRole);

      const resolvedEmail = userObj?.['email'] || fallbackEmail;
      if (resolvedEmail) {
        localStorage.setItem('userEmail', resolvedEmail);
        sessionStorage.setItem('userEmail', resolvedEmail);
      }

      if (userObj && Object.keys(userObj).length > 0) {
        const serialized = JSON.stringify(userObj);
        localStorage.setItem('loggedInUser', serialized);
        localStorage.setItem('user', serialized);
        sessionStorage.setItem('loggedInUser', serialized);

        if (userObj['fullName']) {
          localStorage.setItem('userName', userObj['fullName']);
          localStorage.setItem('Username', userObj['fullName']);
          sessionStorage.setItem('userName', userObj['fullName']);
          sessionStorage.setItem('Username', userObj['fullName']);
        }
        if (userObj['image']) {
          localStorage.setItem('userImage', userObj['image']);
          localStorage.setItem('image', userObj['image']);
        }
        if (userObj['_id']) {
          localStorage.setItem('userId', userObj['_id']);
          sessionStorage.setItem('userId', userObj['_id']);
        }
      }
    },
    { tokenValue: token, userObj: user, fallbackEmail: email, roleFallback: role },
  );

  // ── 5. Navigate to role home ───────────────────────────────────────────────
  if (navigate) {
    await page.goto(landingRoute);
  }

  return { token, user };
}