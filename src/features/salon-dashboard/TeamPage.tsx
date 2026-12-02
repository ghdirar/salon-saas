import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { PlusIcon } from '../../components/Icons'
import { getErrorMessage } from '../../lib/errors'
import { listServices, type Service } from './servicesApi'
import { StaffEditor } from './StaffEditor'
import { createStaff, listStaff, setStaffActive, type Staff } from './teamApi'
import { useSalon } from './useSalon'

export function TeamPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [staff, setStaff] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function reload() {
    try {
      const [staffList, serviceList] = await Promise.all([
        listStaff(salonId),
        listServices(salonId),
      ])
      setStaff(staffList)
      setServices(serviceList)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
  }, [salonId])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await createStaff(salonId, newName)
    setNewName('')
    await reload()
  }

  async function toggleActive(member: Staff) {
    await setStaffActive(member.id, !member.active)
    await reload()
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

  const selected = staff.find((s) => s.id === selectedId) ?? null

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t('dashboard.team')}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Membres du salon, prestations affectées, plannings & congés
          </p>
        </div>
        <span className="glass-card rounded-2xl px-3.5 py-2 text-xs font-bold text-violet-700 shadow-2xs">
          {staff.length} {staff.length > 1 ? 'coiffeuses' : 'coiffeuse'}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-scale-in">
          {error}
        </div>
      )}

      {/* Staff pills */}
      <div className="glass-card rounded-3xl p-5 shadow-lg shadow-slate-200/40">
        <div className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
          Membres de l’équipe
        </div>
        <ul className="flex flex-wrap gap-3">
          {staff.map((member, idx) => (
            <li
              key={member.id}
              className="animate-card-in inline-flex items-center rounded-2xl border border-slate-200/80 bg-white/90 p-1 shadow-2xs"
              style={{ animationDelay: `${Math.min(idx * 45, 250)}ms` }}
            >
              <button
                type="button"
                onClick={() => setSelectedId(member.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  selectedId === member.id
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-50'
                } ${member.active ? '' : 'opacity-50'}`}
              >
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                    selectedId === member.id
                      ? 'bg-white/20 text-white'
                      : 'bg-violet-100 text-violet-700'
                  }`}
                >
                  {member.display_name[0]?.toUpperCase() ?? 'M'}
                </div>
                <span>{member.display_name}</span>
              </button>
              <button
                type="button"
                onClick={() => void toggleActive(member)}
                className="px-2.5 text-[11px] font-semibold text-slate-400 hover:text-slate-700 hover:underline"
              >
                {member.active ? 'désactiver' : 'activer'}
              </button>
            </li>
          ))}
        </ul>

        {/* Add Staff form */}
        <form
          onSubmit={handleCreate}
          className="mt-5 flex max-w-md items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs"
        >
          <input
            required
            placeholder="Nom de la nouvelle coiffeuse / esthéticienne…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 rounded-xl border-none bg-transparent px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-violet-700 hover:to-indigo-700 transition"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Ajouter</span>
          </button>
        </form>
      </div>

      {selected ? <StaffEditor key={selected.id} staff={selected} services={services} /> : null}
    </div>
  )
}
