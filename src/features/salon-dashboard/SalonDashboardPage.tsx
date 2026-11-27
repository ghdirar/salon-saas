import { useTranslation } from 'react-i18next'

import { DashboardLayout } from '../../components/DashboardLayout'
import { useAuth } from '../auth/useAuth'

/**
 * Authenticated salon dashboard (owner/staff/reception).
 * Agenda, services, team, clients, reminders and stats land in Phases 4 & 7.
 */
export function SalonDashboardPage() {
  const { t } = useTranslation()
  const { memberships } = useAuth()

  return (
    <DashboardLayout>
      <h1 className="text-xl font-semibold">{t('dashboard.agenda')}</h1>
      {memberships.length === 0 ? (
        <p className="text-gray-600">Vous n&apos;êtes membre d&apos;aucun salon pour le moment.</p>
      ) : (
        <ul className="mt-4 list-disc ps-5 text-gray-700">
          {memberships.map((m) => (
            <li key={m.salon_id}>
              {m.salon_name} — <code>{m.salon_slug}</code> ({m.role})
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm text-gray-500">
        Agenda, services, équipe, clients et statistiques arrivent en Phases 4 et 7.
      </p>
    </DashboardLayout>
  )
}
