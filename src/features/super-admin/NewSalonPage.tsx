import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { getErrorMessage } from '../../lib/errors'
import { createSalon, type SalonType } from './superAdminApi'

const SALON_TYPES: SalonType[] = ['femmes', 'hommes', 'mixte', 'barbier']

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function NewSalonPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [salonType, setSalonType] = useState<SalonType>('mixte')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await createSalon({ slug, name, salonType })
      navigate('/admin')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 animate-fade-in-up">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{t('admin.newSalon')}</h1>
        <p className="text-xs text-slate-500">Créer un nouvel établissement sur la plateforme</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-card rounded-2xl p-6 shadow-xs flex flex-col gap-4"
      >
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
          <span>Nom du salon</span>
          <input
            required
            data-testid="new-salon-name"
            placeholder="Ex. Salon Prestige"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!slugEdited) setSlug(slugify(e.target.value))
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-violet-500"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
          <span>Slug (URL publique de réservation : /s/…)</span>
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            data-testid="new-salon-slug"
            placeholder="salon-prestige"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value)
              setSlugEdited(true)
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-violet-500"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
          <span>Type d’établissement</span>
          <select
            value={salonType}
            onChange={(e) => setSalonType(e.target.value as SalonType)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-violet-500 capitalize"
          >
            {SALON_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <p className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
          ℹ️ Des horaires d&apos;ouverture et des services types seront créés automatiquement selon
          le type choisi. L&apos;association du propriétaire se fait séparément une fois son compte
          créé.
        </p>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          data-testid="new-salon-submit"
          disabled={submitting}
          className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-500/20 hover:bg-violet-700 transition disabled:opacity-50"
        >
          {submitting ? t('common.loading') : t('common.save')}
        </button>
      </form>
    </div>
  )
}
