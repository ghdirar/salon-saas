import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'

export interface Membership {
  salon_id: string
  salon_slug: string
  salon_name: string
  role: 'owner' | 'staff' | 'reception'
}

export interface AuthState {
  session: Session | null
  loading: boolean
  isSuperAdmin: boolean
  memberships: Membership[]
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)
