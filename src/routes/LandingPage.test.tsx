import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import '../i18n'
import { LandingPage } from './LandingPage'

describe('LandingPage', () => {
  it('renders the app name', () => {
    render(<LandingPage />)
    expect(screen.getByText('Salon SaaS')).toBeInTheDocument()
  })
})
