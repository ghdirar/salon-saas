import { useTranslation } from 'react-i18next'

export function AgendaPage() {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="text-xl font-semibold">{t('dashboard.agenda')}</h1>
      <p className="mt-2 text-gray-600">
        L&apos;agenda jour/semaine par coiffeur arrive en Phase 7, une fois le moteur de créneaux
        (Phase 5) en place.
      </p>
    </div>
  )
}
