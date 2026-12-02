import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal'
import { PlusIcon, TrashIcon } from '../../components/Icons'
import { getErrorMessage } from '../../lib/errors'
import {
  assignSalonOwner,
  deleteSalon,
  listSalons,
  setSalonStatus,
  type Salon,
} from './superAdminApi'

export function SalonsListPage() {
  const { t } = useTranslation()
  const [salons, setSalons] = useState<Salon[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ownerEmailDrafts, setOwnerEmailDrafts] = useState<Record<string, string>>({})
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assigningSalonId, setAssigningSalonId] = useState<string | null>(null)
  const [confirmDeleteSalon, setConfirmDeleteSalon] = useState<Salon | null>(null)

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

  async function handleConfirmDeleteSalon(salon: Salon) {
    await deleteSalon(salon.id)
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

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
          <p className="text-sm text-slate-500">{t('common.loading')}</p>
        </div>
      </div>
    )
  }
  if (error) return <p className="p-4 text-rose-600 text-sm">{error}</p>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{t('admin.salons')}</h1>
          <p className="text-xs text-slate-500">Supervision globale et abonnements des salons</p>
        </div>
        <Link
          to="/admin/new"
          data-testid="new-salon-link"
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-violet-500/20 hover:bg-violet-700 transition"
        >
          <PlusIcon className="h-4 w-4" />
          <span>{t('admin.newSalon')}</span>
        </Link>
      </div>

      {assignError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {assignError}
        </div>
      )}

      <div className="glass-card overflow-hidden rounded-2xl shadow-xs">
        <table className="w-full border-collapse text-xs" data-testid="salons-table">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/70 text-slate-500">
              <th className="p-3 text-start font-semibold">Nom</th>
              <th className="p-3 text-start font-semibold">Slug URL</th>
              <th className="p-3 text-start font-semibold">Statut</th>
              <th className="p-3 text-start font-semibold">{t('admin.paidUntil')}</th>
              <th className="p-3 text-start font-semibold">Propriétaire</th>
              <th className="p-3 text-end font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {salons.map((salon) => (
              <tr
                key={salon.id}
                className="hover:bg-violet-50/30 transition"
                data-testid={`salon-row-${salon.slug}`}
              >
                <td className="p-3 font-semibold text-slate-900">
                  <div className="flex items-center gap-2">
                    {salon.logo_url ? (
                      <img
                        src={salon.logo_url}
                        alt=""
                        className="h-7 w-7 rounded-lg object-cover ring-1 ring-slate-200"
                      />
                    ) : (
                      <div className="h-7 w-7 rounded-lg bg-slate-100" />
                    )}
                    <span>{salon.name}</span>
                  </div>
                </td>
                <td className="p-3">
                  <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                    /s/{salon.slug}
                  </code>
                </td>
                <td className="p-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      salon.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {salon.status}
                  </span>
                </td>
                <td className="p-3 text-slate-600">{salon.subscription_paid_until ?? '—'}</td>
                <td className="p-3">
                  <form
                    onSubmit={(e) => void handleAssignOwner(e, salon)}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="email"
                      placeholder="email du gérant"
                      value={ownerEmailDrafts[salon.id] ?? ''}
                      onChange={(e) =>
                        setOwnerEmailDrafts((prev) => ({ ...prev, [salon.id]: e.target.value }))
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-800 focus:border-violet-500"
                    />
                    <button
                      type="submit"
                      disabled={assigningSalonId === salon.id}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
                    >
                      Associer
                    </button>
                  </form>
                </td>
                <td className="p-3 text-end">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => void toggleStatus(salon)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        salon.status === 'active'
                          ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {salon.status === 'active' ? t('admin.suspend') : t('admin.reactivate')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSalon(salon)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 shadow-2xs transition hover:border-rose-300 hover:bg-rose-100"
                    >
                      <TrashIcon className="h-3 w-3" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmDeleteSalon && (
        <ConfirmDeleteModal
          title="Supprimer le salon"
          description={`Êtes-vous sûr de vouloir supprimer définitivement le salon "${confirmDeleteSalon.name}" ? Ceci supprimera aussi ses services, son équipe, ses clientes et tous ses rendez-vous.`}
          onClose={() => setConfirmDeleteSalon(null)}
          onConfirm={() => handleConfirmDeleteSalon(confirmDeleteSalon)}
          details={
            <div className="flex items-center justify-between rounded-2xl border border-rose-100 bg-rose-50/40 p-4 text-xs">
              <div>
                <div className="font-bold text-slate-900">{confirmDeleteSalon.name}</div>
                <code className="mt-0.5 inline-block text-[11px] text-slate-500">
                  /s/{confirmDeleteSalon.slug}
                </code>
              </div>
              <span className="rounded-full border border-rose-200 bg-white px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                {confirmDeleteSalon.status}
              </span>
            </div>
          }
        />
      )}
    </div>
  )
}
