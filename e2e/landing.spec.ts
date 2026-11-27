import { expect, test } from '@playwright/test'

test('landing page loads and shows a heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading')).toBeVisible()
})

test('language switcher toggles RTL for Arabic', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox').selectOption('ar')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('heading')).toHaveText('صالون ساس')
})

test('language switcher toggles LTR for French', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox').selectOption('fr')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByRole('heading')).toHaveText('Salon SaaS')
})
