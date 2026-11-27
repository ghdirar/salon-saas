import { describe, expect, it } from 'vitest'

import { getErrorMessage } from './errors'

describe('getErrorMessage', () => {
  it('extracts the message from a native Error', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom')
  })

  it('extracts the message from a plain object with a message property (e.g. PostgrestError)', () => {
    expect(getErrorMessage({ message: 'relation does not exist', code: 'PGRST205' })).toBe(
      'relation does not exist',
    )
  })

  it('returns a plain string unchanged', () => {
    expect(getErrorMessage('oops')).toBe('oops')
  })

  it('falls back to JSON for anything else', () => {
    expect(getErrorMessage({ code: 42 })).toBe('{"code":42}')
  })
})
