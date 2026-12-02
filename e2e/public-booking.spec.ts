import { expect, test } from '@playwright/test'

import { farFutureIsoDate } from './helpers'

const COUPE_FEMME_SERVICE_ID = '21000000-0000-0000-0000-000000000001'

test('a client can book an appointment and then cancel it', async ({ page }) => {
  await page.goto('/s/salon-elegance')

  // Step 1: choose a service (now a multi-select — toggle it, then continue).
  await page.getByTestId(`service-${COUPE_FEMME_SERVICE_ID}`).click()
  await page.getByTestId('services-continue').click()

  // Step 2: no staff preference.
  await page.getByTestId('staff-any').click()

  // Step 3: pick a date far enough in the future. A random slot (rather than
  // always the first) avoids concurrent test runs colliding on the exact
  // same staff/time — the app itself still guarantees no double-booking.
  await page.getByTestId('date-input').fill(farFutureIsoDate())
  const slotButtons = page.getByTestId('slot-list').locator('button')
  await expect(slotButtons.first()).toBeVisible({ timeout: 10_000 })
  const slotCount = await slotButtons.count()
  await slotButtons.nth(Math.floor(Math.random() * slotCount)).click()

  // Step 4: contact details.
  const unique = Date.now()
  await page.getByTestId('client-name').fill('Amira Playwright')
  await page.getByTestId('client-phone').fill(`05${String(unique).slice(-8)}`)
  await page.getByTestId('confirm-booking').click()

  // Confirmation screen with the manage link.
  await expect(page.getByTestId('booking-confirmed')).toBeVisible()
  const manageLink = page.getByTestId('manage-link')
  const href = await manageLink.getAttribute('href')
  expect(href).toMatch(/^\/b\//)

  // Follow the link and cancel the booking.
  await manageLink.click()
  await expect(page.getByTestId('booking-status')).toBeVisible()
  const cancelButton = page.getByTestId('cancel-booking')
  await expect(cancelButton).toBeVisible()
  await cancelButton.click()

  // Once cancelled, the booking can no longer be modified.
  await expect(cancelButton).not.toBeVisible()
})
