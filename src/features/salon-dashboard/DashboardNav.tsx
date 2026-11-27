import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'

import { useSalon } from './useSalon'

const TAB_KEY_BY_PATH: Record<string, string> = {
  '': 'dashboard.agenda',
  services: 'dashboard.services',
  team: 'dashboard.team',
  clients: 'dashboard.clients',
  stats: 'dashboard.stats',
  settings: 'dashboard.settings',
}

export function DashboardNav() {
  const { t } = useTranslation()
  const { membership, memberships, setCurrentSalonId } = useSalon()

  return (
    <div className="mb-4">
      {memberships.length > 1 && (
        <select
          value={membership.salon_id}
          onChange={(e) => setCurrentSalonId(e.target.value)}
          className="mb-3 rounded border border-gray-300 px-2 py-1 text-sm"
        >
          {memberships.map((m) => (
            <option key={m.salon_id} value={m.salon_id}>
              {m.salon_name}
            </option>
          ))}
        </select>
      )}
      <nav className="flex gap-4 border-b text-sm">
        {Object.entries(TAB_KEY_BY_PATH).map(([path, labelKey]) => (
          <NavLink
            key={path}
            to={`/app/${path}`}
            end={path === ''}
            data-testid={`nav-${path || 'agenda'}`}
            className={({ isActive }) =>
              `border-b-2 px-1 pb-2 ${
                isActive
                  ? 'border-salon-primary font-medium text-salon-primary'
                  : 'border-transparent text-gray-500'
              }`
            }
          >
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
