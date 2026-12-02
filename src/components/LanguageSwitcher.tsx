import { useTranslation } from 'react-i18next'

import { GlobeIcon } from './Icons'
import { SUPPORTED_LANGUAGES } from '../i18n'

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation()

  return (
    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
      <span className="sr-only">{t('common.language')}</span>
      <div className="relative inline-flex items-center">
        <div className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-slate-400">
          <GlobeIcon className="h-3.5 w-3.5" />
        </div>
        <select
          value={i18n.language}
          onChange={(event) => void i18n.changeLanguage(event.target.value)}
          className="cursor-pointer appearance-none rounded-xl border border-slate-200/90 bg-white/90 py-1.5 ps-8 pe-7 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-xs transition hover:border-slate-300 hover:bg-white focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
        >
          {SUPPORTED_LANGUAGES.map((lng) => (
            <option key={lng} value={lng}>
              {lng === 'fr' ? 'Français' : 'العربية'}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400">
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </label>
  )
}
