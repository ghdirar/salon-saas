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
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-xl font-semibold">{t('admin.newSalon')}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Nom du salon
          <input
            required
            data-testid="new-salon-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!slugEdited) setSlug(slugify(e.target.value))
            }}
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Slug (URL publique : /s/…)
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            data-testid="new-salon-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value)
              setSlugEdited(true)
            }}
            className="rounded border border-gray-300 px-3 py-2 font-mono"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Type de salon
          <select
            value={salonType}
            onChange={(e) => setSalonType(e.target.value as SalonType)}
            className="rounded border border-gray-300 px-3 py-2"
          >
            {SALON_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-gray-500">
          Des horaires d&apos;ouverture et des services types seront créés automatiquement selon le
          type choisi. L&apos;association du propriétaire se fait séparément une fois son compte
          créé.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          data-testid="new-salon-submit"
          disabled={submitting}
          className="mt-2 rounded bg-salon-primary px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {submitting ? t('common.loading') : t('common.save')}
        </button>
      </form>
    </div>
  )
}
