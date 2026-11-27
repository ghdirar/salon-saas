import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '../components/LanguageSwitcher'

export function LandingPage() {
  const { t } = useTranslation()

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="absolute end-4 top-4">
        <LanguageSwitcher />
      </div>
      <h1 className="text-3xl font-bold text-salon-primary">{t('common.appName')}</h1>
      <p className="text-gray-600">
        Application de gestion de rendez-vous multi-salons. Chaque salon dispose de sa page publique
        à l&apos;adresse <code>/s/votre-salon</code>.
      </p>
    </main>
  )
}
