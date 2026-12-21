// e2e/fixtures/users.ts
export const TENANT_USER = {
  email: process.env['E2E_USER_EMAIL'] || 'lala@yahoo.com',
  password: process.env['E2E_USER_PASSWORD'] || 'lalala',
};

export const OWNER_USER = {
  email: process.env['E2E_OWNER_EMAIL'] || 'lulu@yahoo.com',
  password: process.env['E2E_OWNER_PASSWORD'] || 'lululu',
};

export const ADMIN_USER = {
  email: process.env['E2E_ADMIN_EMAIL'] || 'sergio@yahoo.com',
  password: process.env['E2E_ADMIN_PASSWORD'] || 'sergio7',
};