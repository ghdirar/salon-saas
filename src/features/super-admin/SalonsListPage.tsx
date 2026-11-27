import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { getErrorMessage } from '../../lib/errors'
import { assignSalonOwner, listSalons, setSalonStatus, type Salon } from './superAdminApi'

export function SalonsListPage() {
  const { t } = useTranslation()
  const [salons, setSalons] = useState<Salon[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ownerEmailDrafts, setOwnerEmailDrafts] = useState<Record<string, string>>({})
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assigningSalonId, setAssigningSalonId] = useState<string | null>(null)

  async function reload() {
    try {
      setSalons(await listSalons())
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
  }, [])

  async function toggleStatus(salon: Salon) {
    await setSalonStatus(salon.id, salon.status === 'active' ? 'suspended' : 'active')
    await reload()
  }

  async function handleAssignOwner(event: FormEvent<HTMLFormElement>, salon: Salon) {
    event.preventDefault()
    const email = ownerEmailDrafts[salon.id]?.trim()
    if (!email) return
    setAssignError(null)
    setAssigningSalonId(salon.id)
    try {
      await assignSalonOwner(salon.id, email)
      setOwnerEmailDrafts((prev) => ({ ...prev, [salon.id]: '' }))
    } catch (err) {
      setAssignError(getErrorMessage(err))
    } finally {
      setAssigningSalonId(null)
    }
  }

  if (loading) return <p className="p-4 text-gray-500">{t('common.loading')}</p>
  if (error) return <p className="p-4 text-red-600">{error}</p>

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('admin.salons')}</h1>
        <Link
          to="/admin/new"
          data-testid="new-salon-link"
          className="rounded bg-salon-primary px-3 py-2 text-sm text-white"
        >
          {t('admin.newSalon')}
        </Link>
      </div>
      {assignError && <p className="mb-2 text-sm text-red-600">{assignError}</p>}
      <table className="w-full border-collapse text-sm" data-testid="salons-table">
        <thead>
          <tr className="border-b text-start">
            <th className="p-2 text-start">Nom</th>
            <th className="p-2 text-start">Slug</th>
            <th className="p-2 text-start">Statut</th>
            <th className="p-2 text-start">{t('admin.paidUntil')}</th>
            <th className="p-2 text-start">Propriétaire</th>
            <th className="p-2 text-start"></th>
          </tr>
        </thead>
        <tbody>
          {salons.map((salon) => (
            <tr key={salon.id} className="border-b" data-testid={`salon-row-${salon.slug}`}>
              <td className="p-2">{salon.name}</td>
              <td className="p-2">
                <code>{salon.slug}</code>
              </td>
              <td className="p-2">{salon.status}</td>
              <td className="p-2">{salon.subscription_paid_until ?? '—'}</td>
              <td className="p-2">
                <form
                  onSubmit={(e) => void handleAssignOwner(e, salon)}
                  className="flex items-center gap-1"
                >
                  <input
                    type="email"
                    placeholder="email du propriétaire"
                    value={ownerEmailDrafts[salon.id] ?? ''}
                    onChange={(e) =>
                      setOwnerEmailDrafts((prev) => ({ ...prev, [salon.id]: e.target.value }))
                    }
                    className="rounded border border-gray-300 px-2 py-1 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={assigningSalonId === salon.id}
                    className="rounded border border-gray-300 px-2 py-1 text-xs disabled:opacity-50"
                  >
                    Associer
                  </button>
                </form>
              </td>
              <td className="p-2">
                <button
                  type="button"
                  onClick={() => void toggleStatus(salon)}
                  className="rounded border border-gray-300 px-2 py-1 text-xs"
                >
                  {salon.status === 'active' ? t('admin.suspend') : t('admin.reactivate')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
