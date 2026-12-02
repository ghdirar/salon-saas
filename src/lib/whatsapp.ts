/** Renders a message template by replacing {{placeholder}} tokens. */
export function renderMessageTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/{{\s*(\w+)\s*}}/g, (match, key: string) => values[key] ?? match)
}

/**
 * Normalizes a local Algerian-style phone number (e.g. "0550123456") into
 * the international digits-only form wa.me expects (e.g. "213550123456").
 * Numbers already given in international form (+213…) are passed through.
 */
export function toWhatsAppDigits(phone: string, defaultCountryCode = '213'): string {
  const digits = phone.replace(/[^0-9]/g, '')
  if (phone.trim().startsWith('+')) return digits
  if (digits.startsWith('0')) return `${defaultCountryCode}${digits.slice(1)}`
  return digits
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = toWhatsAppDigits(phone)
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

/**
 * Opens a WhatsApp link via a synthetic <a> click rather than
 * window.open(). Browsers are far less likely to treat a simulated anchor
 * click as a pop-up than a script-initiated window.open() call, even when
 * invoked after an `await` inside an event handler.
 */
export function openWhatsApp(url: string): void {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}
