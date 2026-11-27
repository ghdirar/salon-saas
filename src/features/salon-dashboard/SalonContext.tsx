import { useMemo, useState, type ReactNode } from 'react'

import { useAuth } from '../auth/useAuth'
import { SalonContext } from './salonContextDefinition'

export function SalonProvider({ children }: { children: ReactNode }) {
  const { memberships } = useAuth()
  const [currentSalonId, setCurrentSalonId] = useState<string | null>(null)

  const membership = useMemo(() => {
    if (memberships.length === 0) return null
    return memberships.find((m) => m.salon_id === currentSalonId) ?? memberships[0]
  }, [memberships, currentSalonId])

  if (!membership) {
    return (
      <p className="text-gray-600">Vous n&apos;êtes membre d&apos;aucun salon pour le moment.</p>
    )
  }

  return (
    <SalonContext.Provider value={{ membership, memberships, setCurrentSalonId }}>
      {children}
    </SalonContext.Provider>
  )
}
