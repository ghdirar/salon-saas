import { expect, test } from '@playwright/test'

import { login, SALON_ELEGANCE_OWNER_EMAIL } from './helpers'

test('a salon owner can log in, add a service and create an appointment', async ({ page }) => {
  await login(page, SALON_ELEGANCE_OWNER_EMAIL)

  // Add a new service.
  await page.getByTestId('nav-services').click()
  await page.waitForURL(/\/app\/services/)
  const serviceName = `Service e2e ${Date.now()}`
  await page.getByTestId('new-service-name').fill(serviceName)
  await page.getByTestId('new-service-submit').click()
  await expect(page.getByTestId('services-table').getByText(serviceName)).toBeVisible()

  // Create a manual appointment on the agenda.
  await page.getByTestId('nav-agenda').click()
  await page.waitForURL(/\/app\/?$/)
  await page.getByTestId('new-appointment-toggle').click()
  await page.getByTestId('new-appointment-staff').selectOption({ label: 'Samira' })
  await page.getByTestId('new-appointment-service').selectOption({ label: serviceName })
  // A time spread across the whole business day, derived from a high-entropy
  // value, keeps concurrent/repeated local runs from colliding on the same
  // staff/slot (each run creates its own brand-new service, so only the
  // staff+time can collide).
  const minutesPastNine = Math.floor(Math.random() * 9 * 60)
  const hh = String(9 + Math.floor(minutesPastNine / 60)).padStart(2, '0')
  const mm = String(minutesPastNine % 60).padStart(2, '0')
  await page.getByTestId('new-appointment-time').fill(`${hh}:${mm}`)
  const unique = Date.now()
  const clientName = `Client e2e ${unique}`
  await page.getByTestId('new-appointment-client-name').fill(clientName)
  // A phone number unique to this run — client records are upserted by
  // (salon, phone), so reusing a fixed number across parallel/local runs
  // would overwrite the same client's name from another run.
  await page.getByTestId('new-appointment-client-phone').fill(`05${String(unique).slice(-8)}`)
  await page.getByTestId('new-appointment-submit').click()

  await expect(page.getByText(clientName)).toBeVisible()
})
