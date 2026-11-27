import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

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

  if (loading) return <p className="text-gray-500">{t('common.loading')}</p>

  const selected = staff.find((s) => s.id === selectedId) ?? null

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">{t('dashboard.team')}</h1>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <ul className="mb-4 flex flex-wrap gap-2">
        {staff.map((member) => (
          <li key={member.id}>
            <button
              type="button"
              onClick={() => setSelectedId(member.id)}
              className={`rounded border px-3 py-1.5 text-sm ${
                selectedId === member.id
                  ? 'border-salon-primary bg-salon-primary text-white'
                  : 'border-gray-300'
              } ${member.active ? '' : 'opacity-50'}`}
            >
              {member.display_name}
            </button>
            <button
              type="button"
              onClick={() => void toggleActive(member)}
              className="ms-1 text-xs text-gray-500 hover:underline"
            >
              {member.active ? 'désactiver' : 'activer'}
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleCreate} className="mb-6 flex gap-2">
        <input
          required
          placeholder="Nom du coiffeur"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="rounded border border-gray-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded bg-salon-primary px-3 py-2 text-sm text-white">
          Ajouter
        </button>
      </form>

      {selected && <StaffEditor key={selected.id} staff={selected} services={services} />}
    </div>
  )
}
