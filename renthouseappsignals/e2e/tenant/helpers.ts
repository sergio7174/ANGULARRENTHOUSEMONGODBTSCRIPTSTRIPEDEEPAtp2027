// Path: renthouseappsignals/e2e/helpers.ts
import { APIRequestContext, Page, expect } from '@playwright/test';

export const API_URL = process.env['E2E_API_URL'] || 'http://localhost:3001';
export const LOGIN_API_PATH = process.env['E2E_LOGIN_API_PATH'] || '/api/auth/login';
export const SIGNUP_API_PATH = process.env['E2E_SIGNUP_API_PATH'] || '/api/auth/signup';

export interface Credentials {
  email: string;
  password: string;
}

export async function authenticateViaApi(
  page: Page,
  request: APIRequestContext,
  creds: Credentials,
): Promise<void> {
  const email = creds.email || 'lala@yahoo.com';
  const password = creds.password || 'lalala';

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

  if (!payload?.token && payload?.message === 'User does not exists') {
    const signupResponse = await request.post(`${API_URL}${SIGNUP_API_PATH}`, {
      data: {
        fullName: 'lala',
        email,
        password,
        ide: 'E2E-1001',
        phoneNumber: '5550001234',
        role: 'Tenant',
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

  const token: string = payload?.token || payload?.accessToken || '';
  const user = payload?.user || {};

  expect(
    token,
    `Login endpoint returned no token. message="${payload?.message ?? ''}". Check E2E_USER_EMAIL / E2E_USER_PASSWORD or E2E_SIGNUP_API_PATH.`,
  ).toBeTruthy();

  // Runs before Angular initializes so guards & AuthService see auth state immediately
  await page.addInitScript(
    ({ tokenValue, userObj, fallbackEmail }) => {
      localStorage.setItem('token', tokenValue);
      localStorage.setItem('accessToken', tokenValue);
      sessionStorage.setItem('token', tokenValue);

      const resolvedRole = userObj?.role || 'Tenant';
      localStorage.setItem('userRole', resolvedRole);
      localStorage.setItem('role', resolvedRole);
      sessionStorage.setItem('userRole', resolvedRole);
      sessionStorage.setItem('role', resolvedRole);
      sessionStorage.setItem('userChoise', resolvedRole);

      const resolvedEmail = userObj?.email || fallbackEmail;
      if (resolvedEmail) {
        localStorage.setItem('userEmail', resolvedEmail);
        sessionStorage.setItem('userEmail', resolvedEmail);
      }

      if (userObj && Object.keys(userObj).length > 0) {
        const serialized = JSON.stringify(userObj);
        localStorage.setItem('loggedInUser', serialized);
        localStorage.setItem('user', serialized);
        sessionStorage.setItem('loggedInUser', serialized);

        if (userObj.fullName) {
          localStorage.setItem('userName', userObj.fullName);
          localStorage.setItem('Username', userObj.fullName);
          sessionStorage.setItem('userName', userObj.fullName);
          sessionStorage.setItem('Username', userObj.fullName);
        }
        if (userObj.image) {
          localStorage.setItem('userImage', userObj.image);
          localStorage.setItem('image', userObj.image);
        }
        if (userObj._id) {
          localStorage.setItem('userId', userObj._id);
          sessionStorage.setItem('userId', userObj._id);
        }
      }
    },
    { tokenValue: token, userObj: user, fallbackEmail: email },
  );

  await page.goto('/tenantdashboard');
}