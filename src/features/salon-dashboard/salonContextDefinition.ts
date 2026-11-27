import { createContext } from 'react'

import type { Membership } from '../auth/authContextDefinition'

export interface SalonContextValue {
  membership: Membership
  memberships: Membership[]
  setCurrentSalonId: (salonId: string) => void
  /** false once the salon's subscription has expired or it has been suspended. */
  isWritable: boolean
}

export const SalonContext = createContext<SalonContextValue | null>(null)
