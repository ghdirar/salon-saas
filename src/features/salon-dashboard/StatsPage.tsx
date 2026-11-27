import { useTranslation } from 'react-i18next'

export function StatsPage() {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="text-xl font-semibold">{t('dashboard.stats')}</h1>
      <p className="mt-2 text-gray-600">
        Statistiques (rendez-vous, CA, no-show) arrivent en Phase 7.
      </p>
    </div>
  )
}
