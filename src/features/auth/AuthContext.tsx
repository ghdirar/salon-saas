import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { supabase } from '../../lib/supabaseClient'
import { AuthContext, type AuthState, type Membership } from './authContextDefinition'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthState['session']>(null)
  const [loading, setLoading] = useState(true)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [memberships, setMemberships] = useState<Membership[]>([])

  useEffect(() => {
    let active = true

    async function loadAccessInfo() {
      const [{ data: superAdminData }, { data: membershipData }] = await Promise.all([
        supabase.rpc('is_super_admin'),
        supabase.rpc('my_memberships'),
      ])
      if (!active) return
      setIsSuperAdmin(Boolean(superAdminData))
      setMemberships((membershipData as Membership[] | null) ?? [])
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      if (data.session) {
        void loadAccessInfo().finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return
      setSession(newSession)
      if (newSession) {
        setLoading(true)
        void loadAccessInfo().finally(() => setLoading(false))
      } else {
        setIsSuperAdmin(false)
        setMemberships([])
      }
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      isSuperAdmin,
      memberships,
      async signInWithPassword(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return { error: error?.message ?? null }
      },
      async signOut() {
        await supabase.auth.signOut()
      },
    }),
    [session, loading, isSuperAdmin, memberships],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
