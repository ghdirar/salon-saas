import { expect, test } from '@playwright/test'

import { login, SUPER_ADMIN_EMAIL } from './helpers'

test('a super admin can create a new salon', async ({ page }) => {
  await login(page, SUPER_ADMIN_EMAIL)
  await page.waitForURL(/\/app|\/admin/)
  if (!page.url().includes('/admin')) {
    await page.goto('/admin')
  }

  await page.getByTestId('new-salon-link').click()
  await page.waitForURL(/\/admin\/new/)

  const salonName = `Salon e2e ${Date.now()}`
  await page.getByTestId('new-salon-name').fill(salonName)
  await page.getByTestId('new-salon-submit').click()

  await page.waitForURL(/\/admin\/?$/)
  await expect(page.getByTestId('salons-table').getByText(salonName)).toBeVisible()
})
