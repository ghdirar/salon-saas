import type { ReactNode } from 'react'

import { LogOutIcon, ScissorsIcon } from './Icons'
import { LanguageSwitcher } from './LanguageSwitcher'
import { useAuth } from '../features/auth/useAuth'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth()

  const userInitial = session?.user?.email ? (session.user.email[0]?.toUpperCase() ?? 'U') : 'U'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-violet-500 selection:text-white">
      {/* Background ambient subtle glow */}
      <div
        className="pointer-events-none fixed -top-40 end-0 -z-10 h-96 w-96 rounded-full bg-violet-200/30 blur-3xl"
        aria-hidden="true"
      />

      <header className="glass-header sticky top-0 z-30 border-b border-slate-200/80 shadow-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <a href="/" className="group flex items-center gap-2.5 transition">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-500/25 ring-1 ring-white/20 transition group-hover:scale-105">
                <ScissorsIcon className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-tight text-slate-900 group-hover:text-violet-600">
                  Salon SaaS
                </span>
                <span className="text-[10px] font-medium text-slate-400 -mt-1">Espace Gestion</span>
              </div>
            </a>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />

            {session && (
              <div className="flex items-center gap-2 border-s border-slate-200 ps-3">
                <div className="flex items-center gap-2 rounded-full bg-slate-100/90 py-1 ps-1.5 pe-3 text-xs text-slate-700 shadow-2xs ring-1 ring-slate-200/60">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-600 font-semibold text-white text-[11px]">
                    {userInitial}
                  </div>
                  <span
                    className="max-w-[140px] truncate sm:max-w-[200px]"
                    title={session.user.email}
                  >
                    {session.user.email}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void signOut()}
                  title="Se déconnecter"
                  className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                >
                  <LogOutIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 animate-fade-in-up">{children}</main>
    </div>
  )
}
