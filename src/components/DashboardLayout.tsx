import type { ReactNode } from 'react'

import { useAuth } from '../features/auth/useAuth'
import { LanguageSwitcher } from './LanguageSwitcher'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between border-b bg-white px-4 py-3">
        <span className="font-semibold">Salon SaaS</span>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          {session && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="text-sm text-gray-600 hover:underline"
            >
              {session.user.email}
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  )
}
