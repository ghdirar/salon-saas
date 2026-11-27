import { describe, expect, it } from 'vitest'

import { buildWhatsAppLink, renderMessageTemplate, toWhatsAppDigits } from './whatsapp'

describe('renderMessageTemplate', () => {
  it('replaces known placeholders', () => {
    expect(
      renderMessageTemplate('Bonjour {{client_name}}, à {{time}}', {
        client_name: 'Amira',
        time: '14:00',
      }),
    ).toBe('Bonjour Amira, à 14:00')
  })

  it('leaves unknown placeholders untouched', () => {
    expect(renderMessageTemplate('Hello {{unknown}}', {})).toBe('Hello {{unknown}}')
  })
})

describe('toWhatsAppDigits', () => {
  it('converts a local 0-prefixed number to international digits', () => {
    expect(toWhatsAppDigits('0550123456')).toBe('213550123456')
  })

  it('strips spaces and punctuation', () => {
    expect(toWhatsAppDigits('05 50 12 34 56')).toBe('213550123456')
  })

  it('passes through an already-international number', () => {
    expect(toWhatsAppDigits('+213550123456')).toBe('213550123456')
  })
})

describe('buildWhatsAppLink', () => {
  it('builds a wa.me link with an encoded message', () => {
    const link = buildWhatsAppLink('0550123456', 'Bonjour Amira')
    expect(link).toBe('https://wa.me/213550123456?text=Bonjour%20Amira')
  })
})
