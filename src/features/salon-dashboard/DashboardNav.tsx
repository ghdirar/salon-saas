import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'

import {
  BarChart3Icon,
  Building2Icon,
  CalendarIcon,
  ExternalLinkIcon,
  LayersIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from '../../components/Icons'
import { supabase } from '../../lib/supabaseClient'
import { NotificationBell } from './NotificationBell'
import { useSalon } from './useSalon'

const TAB_CONFIG: Record<
  string,
  { labelKey: string; icon: React.ComponentType<{ className?: string; style?: CSSProperties }> }
> = {
  '': { labelKey: 'dashboard.agenda', icon: CalendarIcon },
  services: { labelKey: 'dashboard.services', icon: LayersIcon },
  team: { labelKey: 'dashboard.team', icon: UsersIcon },
  clients: { labelKey: 'dashboard.clients', icon: UserIcon },
  stats: { labelKey: 'dashboard.stats', icon: BarChart3Icon },
  settings: { labelKey: 'dashboard.settings', icon: SettingsIcon },
}

export function DashboardNav() {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.language === 'ar'
  const { membership, memberships, setCurrentSalonId } = useSalon()
  const [salonMeta, setSalonMeta] = useState<{
    logo_url: string | null
    primary_color: string | null
    slug: string | null
  }>({ logo_url: null, primary_color: null, slug: null })

  useEffect(() => {
    let active = true
    supabase
      .from('salons')
      .select('logo_url, primary_color, slug')
      .eq('id', membership.salon_id)
      .single()
      .then(({ data }) => {
        if (!active) return
        setSalonMeta({
          logo_url: data?.logo_url ?? null,
          primary_color: data?.primary_color ?? null,
          slug: data?.slug ?? null,
        })
      })
    return () => {
      active = false
    }
  }, [membership.salon_id])

  const primaryColor = salonMeta.primary_color || '#7c3aed'

  return (
    <div
      className="glass-card relative z-20 mb-7 rounded-3xl p-5 shadow-xl shadow-slate-200/40 sm:p-6 animate-fade-in-up"
      style={{ '--salon-primary': primaryColor } as React.CSSProperties}
    >
      {/* Decorative gradient accent wave */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden rounded-t-3xl opacity-20"
        style={{
          background: `linear-gradient(120deg, ${primaryColor}, #ec4899 65%, transparent)`,
        }}
        aria-hidden="true"
      />

      {/* Salon Selector / Header Row */}
      <div className="relative mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {salonMeta.logo_url ? (
            <img
              src={salonMeta.logo_url}
              alt={membership.salon_name}
              className="h-12 w-12 rounded-2xl object-cover shadow-md ring-2 ring-white transition hover:scale-105"
            />
          ) : (
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md ring-2 ring-white transition hover:scale-105"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, color-mix(in srgb, ${primaryColor} 75%, #ec4899))`,
              }}
            >
              <Building2Icon className="h-6 w-6" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {isRtl ? 'الصالون النشط' : 'Salon actif'}
              </span>
              <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                {isRtl ? 'نساء فقط 🌸' : '100% Femmes 🌸'}
              </span>
            </div>
            <div className="text-xl font-extrabold tracking-tight text-slate-900 leading-tight">
              {membership.salon_name}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <NotificationBell salonId={membership.salon_id} />
          {salonMeta.slug && (
            <a
              href={`/s/${salonMeta.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-sm"
            >
              <ExternalLinkIcon className="h-3.5 w-3.5" style={{ color: primaryColor }} />
              <span>{isRtl ? 'صفحة الحجز' : 'Page de réservation'}</span>
            </a>
          )}

          {memberships.length > 1 && (
            <div className="flex items-center gap-2">
              <select
                value={membership.salon_id}
                onChange={(e) => setCurrentSalonId(e.target.value)}
                className="rounded-xl border border-slate-200/90 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-violet-500"
              >
                {memberships.map((m) => (
                  <option key={m.salon_id} value={m.salon_id}>
                    {m.salon_name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Modern Pill Navigation Bar */}
      <nav className="relative flex gap-1.5 overflow-x-auto rounded-2xl bg-slate-100/80 p-1.5 text-xs sm:text-sm">
        {Object.entries(TAB_CONFIG).map(([path, config]) => {
          const Icon = config.icon
          return (
            <NavLink
              key={path}
              to={`/app/${path}`}
              end={path === ''}
              data-testid={`nav-${path || 'agenda'}`}
              className={({ isActive }) =>
                `group inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 font-semibold whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70'
                    : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 transition ${
                      isActive ? 'scale-110' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                    style={isActive ? { color: primaryColor } : undefined}
                  />
                  <span>{t(config.labelKey)}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
