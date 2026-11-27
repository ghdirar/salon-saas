import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../auth/useAuth'
import { SalonContext } from './salonContextDefinition'

export function SalonProvider({ children }: { children: ReactNode }) {
  const { memberships, isSuperAdmin } = useAuth()
  const [currentSalonId, setCurrentSalonId] = useState<string | null>(null)
  const [isWritable, setIsWritable] = useState(true)

  const membership = useMemo(() => {
    if (memberships.length === 0) return null
    return memberships.find((m) => m.salon_id === currentSalonId) ?? memberships[0]
  }, [memberships, currentSalonId])

  useEffect(() => {
    if (!membership) return
    if (isSuperAdmin) {
      setIsWritable(true)
      return
    }
    supabase
      .from('salons')
      .select('status, subscription_paid_until')
      .eq('id', membership.salon_id)
      .single()
      .then(({ data }) => {
        if (!data) return
        const today = new Date().toISOString().slice(0, 10)
        setIsWritable(
          data.status === 'active' &&
            (data.subscription_paid_until === null || data.subscription_paid_until >= today),
        )
      })
  }, [membership, isSuperAdmin])

  if (!membership) {
    return (
      <p className="text-gray-600">Vous n&apos;êtes membre d&apos;aucun salon pour le moment.</p>
    )
  }

  return (
    <SalonContext.Provider value={{ membership, memberships, setCurrentSalonId, isWritable }}>
      {!isWritable && (
        <div className="mb-4 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Abonnement expiré ou salon suspendu : l&apos;espace salon est en lecture seule. Contactez
          l&apos;administrateur pour réactiver votre compte.
        </div>
      )}
      {children}
    </SalonContext.Provider>
  )
}
