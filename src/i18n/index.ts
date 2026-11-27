import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

import ar from './locales/ar.json'
import fr from './locales/fr.json'

export const SUPPORTED_LANGUAGES = ['fr', 'ar'] as const
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]
export const RTL_LANGUAGES: SupportedLanguage[] = ['ar']

export function isRtl(language: string): boolean {
  return RTL_LANGUAGES.includes(language as SupportedLanguage)
}

export function applyDocumentDirection(language: string): void {
  document.documentElement.lang = language
  document.documentElement.dir = isRtl(language) ? 'rtl' : 'ltr'
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      ar: { translation: ar },
    },
    fallbackLng: 'fr',
    supportedLngs: SUPPORTED_LANGUAGES,
    interpolation: { escapeValue: false },
  })

i18n.on('languageChanged', applyDocumentDirection)
applyDocumentDirection(i18n.language ?? 'fr')

export default i18n
