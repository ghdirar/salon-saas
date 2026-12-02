import type { ReactNode } from 'react'

import { LogOutIcon, ScissorsIcon } from './Icons'
import { LanguageSwitcher } from './LanguageSwitcher'
import { useAuth } from '../features/auth/useAuth'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth()

  const userInitial = session?.user?.email ? (session.user.email[0]?.toUpperCase() ?? 'U') : 'U'

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 selection:bg-violet-500 selection:text-white">
      {/* Dynamic Full-Page Animated Ambient Orbs */}
      <div
        className="animate-blob-drift pointer-events-none fixed -top-40 start-[-60px] -z-0 h-[440px] w-[440px] rounded-full bg-violet-400/20 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="animate-float-slow pointer-events-none fixed top-1/3 end-[-80px] -z-0 h-[400px] w-[400px] rounded-full bg-pink-400/15 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="animate-pulse-glow pointer-events-none fixed -bottom-36 start-1/3 -z-0 h-[360px] w-[360px] rounded-full bg-indigo-400/15 blur-[110px]"
        aria-hidden="true"
      />

      <header className="glass-header sticky top-0 z-30 border-b border-slate-200/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <a href="/" className="group flex items-center gap-2.5 transition">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white shadow-md shadow-violet-500/25 ring-1 ring-white/20 transition group-hover:scale-105">
                <ScissorsIcon className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-violet-600 transition">
                  Salon SaaS
                </span>
                <span className="-mt-0.5 text-[10px] font-semibold text-slate-400">
                  Espace Gestion
                </span>
              </div>
            </a>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher />

            {session && (
              <div className="flex items-center gap-2 border-s border-slate-200/80 ps-2.5 sm:ps-3">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 py-1 ps-1.5 pe-3 text-xs font-medium text-slate-700 shadow-2xs backdrop-blur-xs">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-[11px] font-bold text-white shadow-2xs">
                    {userInitial}
                  </div>
                  <span
                    className="hidden max-w-[140px] truncate sm:inline sm:max-w-[200px]"
                    title={session.user.email}
                  >
                    {session.user.email}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void signOut()}
                  title="Se déconnecter"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200/80 bg-white/85 p-2 text-slate-500 shadow-2xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOutIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 animate-fade-in-up">
        {children}
      </main>
    </div>
  )
}
