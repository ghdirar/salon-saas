import { useTranslation } from 'react-i18next'

export function ClientsPage() {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="text-xl font-semibold">{t('dashboard.clients')}</h1>
      <p className="mt-2 text-gray-600">Fiches clients et rappels WhatsApp arrivent en Phase 7.</p>
    </div>
  )
}
