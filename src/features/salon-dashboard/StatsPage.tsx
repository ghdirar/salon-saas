import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { computeSalonStats, type SalonStats } from './statsApi'
import { useSalon } from './useSalon'

export function StatsPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [stats, setStats] = useState<SalonStats | null>(null)

  useEffect(() => {
    void computeSalonStats(salonId).then(setStats)
  }, [salonId])

  if (!stats) return <p className="text-gray-500">{t('common.loading')}</p>

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">{t('dashboard.stats')}</h1>
      <p className="mb-4 text-sm text-gray-500">30 derniers jours</p>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Rendez-vous</p>
          <p className="text-xl font-semibold">{stats.totalAppointments}</p>
        </div>
        <div className="rounded border border-gray-200 p-3">
          <p className="text-xs text-gray-500">CA estimé</p>
          <p className="text-xl font-semibold">{stats.estimatedRevenueDa} DA</p>
        </div>
        <div className="rounded border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Taux de no-show</p>
          <p className="text-xl font-semibold">{Math.round(stats.noShowRate * 100)}%</p>
        </div>
      </div>

      <h2 className="mb-2 font-medium">Rendez-vous par jour</h2>
      <ul className="mb-6 flex flex-col gap-1 text-sm">
        {stats.appointmentsPerDay.map((d) => (
          <li key={d.date} className="flex items-center gap-2">
            <span className="w-24 text-gray-500">{d.date}</span>
            <span className="h-3 rounded bg-salon-primary" style={{ width: `${d.count * 16}px` }} />
            <span>{d.count}</span>
          </li>
        ))}
        {stats.appointmentsPerDay.length === 0 && <li className="text-gray-500">Aucune donnée.</li>}
      </ul>

      <h2 className="mb-2 font-medium">Services les plus demandés</h2>
      <ol className="list-decimal ps-5 text-sm">
        {stats.topServices.map((s) => (
          <li key={s.name}>
            {s.name} — {s.count}
          </li>
        ))}
        {stats.topServices.length === 0 && <li className="text-gray-500">Aucune donnée.</li>}
      </ol>
    </div>
  )
}
