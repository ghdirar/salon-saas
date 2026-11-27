import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

import { useAuth } from './useAuth'

interface ProtectedRouteProps {
  children: ReactNode
  requireSuperAdmin?: boolean
  requireSalonMember?: boolean
}

export function ProtectedRoute({
  children,
  requireSuperAdmin = false,
  requireSalonMember = false,
}: ProtectedRouteProps) {
  const { session, loading, isSuperAdmin, memberships } = useAuth()

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Chargement…</div>
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return <Navigate to="/" replace />
  }

  if (requireSalonMember && memberships.length === 0 && !isSuperAdmin) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
