import type { Page } from '@playwright/test'

/** Credentials for every seeded account (see supabase/seed.sql). */
export const TEST_PASSWORD = 'Test1234!'
export const SUPER_ADMIN_EMAIL = 'superadmin@salon-saas.test'
export const SALON_ELEGANCE_OWNER_EMAIL = 'owner@salon-elegance.test'

export async function login(page: Page, email: string, password = TEST_PASSWORD): Promise<void> {
  await page.goto('/login')
  await page.getByTestId('login-email').fill(email)
  await page.getByTestId('login-password').fill(password)
  await page.getByTestId('login-submit').click()
  await page.waitForURL(/\/app|\/admin/)
}

/** A date 7 days out, far enough that any salon's cancellation window has passed. */
export function farFutureIsoDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return d.toISOString().slice(0, 10)
}
