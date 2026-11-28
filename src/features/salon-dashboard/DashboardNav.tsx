import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'

import {
  BarChart3Icon,
  Building2Icon,
  CalendarIcon,
  LayersIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from '../../components/Icons'
import { supabase } from '../../lib/supabaseClient'
import { useSalon } from './useSalon'

const TAB_CONFIG: Record<
  string,
  { labelKey: string; icon: React.ComponentType<{ className?: string }> }
> = {
  '': { labelKey: 'dashboard.agenda', icon: CalendarIcon },
  services: { labelKey: 'dashboard.services', icon: LayersIcon },
  team: { labelKey: 'dashboard.team', icon: UsersIcon },
  clients: { labelKey: 'dashboard.clients', icon: UserIcon },
  stats: { labelKey: 'dashboard.stats', icon: BarChart3Icon },
  settings: { labelKey: 'dashboard.settings', icon: SettingsIcon },
}

export function DashboardNav() {
  const { t } = useTranslation()
  const { membership, memberships, setCurrentSalonId } = useSalon()
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  useEffect(() => {
    setLogoUrl(null)
    supabase
      .from('salons')
      .select('logo_url')
      .eq('id', membership.salon_id)
      .single()
      .then(({ data }) => setLogoUrl(data?.logo_url ?? null))
  }, [membership.salon_id])

  return (
    <div className="mb-6">
      {/* Salon Selector / Title */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt=""
              className="h-8 w-8 rounded-lg object-cover ring-1 ring-slate-200"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
              <Building2Icon className="h-4 w-4" />
            </div>
          )}
          <div>
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Salon actif
            </div>
            <div className="text-lg font-bold text-slate-900 leading-tight">
              {membership.salon_name}
            </div>
          </div>
        </div>

        {memberships.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Changer :</span>
            <select
              value={membership.salon_id}
              onChange={(e) => setCurrentSalonId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-2xs focus:border-violet-500"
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

      {/* Modern navigation tabs */}
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-px text-sm">
        {Object.entries(TAB_CONFIG).map(([path, config]) => {
          const Icon = config.icon
          return (
            <NavLink
              key={path}
              to={`/app/${path}`}
              end={path === ''}
              data-testid={`nav-${path || 'agenda'}`}
              className={({ isActive }) =>
                `group inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'border-violet-600 text-violet-700 bg-violet-50/60 rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 transition ${
                      isActive ? 'text-violet-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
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
