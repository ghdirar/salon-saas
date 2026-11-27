import { useContext } from 'react'

import { SalonContext, type SalonContextValue } from './salonContextDefinition'

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext)
  if (!ctx) throw new Error('useSalon must be used within a SalonProvider')
  return ctx
}
