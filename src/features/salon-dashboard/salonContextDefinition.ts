import { createContext } from 'react'

import type { Membership } from '../auth/authContextDefinition'

export interface SalonContextValue {
  membership: Membership
  memberships: Membership[]
  setCurrentSalonId: (salonId: string) => void
}

export const SalonContext = createContext<SalonContextValue | null>(null)
