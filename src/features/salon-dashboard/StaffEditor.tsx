import { useEffect, useState, type FormEvent } from 'react'

import type { Service } from './servicesApi'
import {
  createTimeOff,
  deleteTimeOff,
  listStaffServiceIds,
  listTimeOff,
  listWorkingHours,
  replaceWorkingHours,
  setStaffServices,
  type Staff,
  type TimeOff,
  type WorkingHours,
} from './teamApi'

const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

interface DayRow {
  weekday: number
  closed: boolean
  start: string
  end: string
}

function defaultDays(existing: WorkingHours[]): DayRow[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const found = existing.find((h) => h.weekday === weekday)
    return {
      weekday,
      closed: !found,
      start: found?.start_time.slice(0, 5) ?? '09:00',
      end: found?.end_time.slice(0, 5) ?? '18:00',
    }
  })
}

export function StaffEditor({ staff, services }: { staff: Staff; services: Service[] }) {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([])
  const [days, setDays] = useState<DayRow[]>(defaultDays([]))
  const [timeOff, setTimeOff] = useState<TimeOff[]>([])
  const [timeOffStart, setTimeOffStart] = useState('')
  const [timeOffEnd, setTimeOffEnd] = useState('')
  const [timeOffReason, setTimeOffReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const [serviceIds, hours, offs] = await Promise.all([
        listStaffServiceIds(staff.id),
        listWorkingHours(staff.id),
        listTimeOff(staff.id),
      ])
      setSelectedServiceIds(serviceIds)
      setDays(defaultDays(hours))
      setTimeOff(offs)
    }
    void load()
  }, [staff.id])

  function toggleService(serviceId: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId],
    )
  }

  async function saveAll() {
    setSaving(true)
    setError(null)
    try {
      await setStaffServices(staff.id, selectedServiceIds)
      await replaceWorkingHours(
        staff.id,
        days
          .filter((d) => !d.closed)
          .map((d) => ({ weekday: d.weekday, start_time: d.start, end_time: d.end })),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleAddTimeOff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await createTimeOff(staff.id, timeOffStart, timeOffEnd, timeOffReason)
      setTimeOffStart('')
      setTimeOffEnd('')
      setTimeOffReason('')
      setTimeOff(await listTimeOff(staff.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function handleRemoveTimeOff(id: string) {
    await deleteTimeOff(id)
    setTimeOff(await listTimeOff(staff.id))
  }

  return (
    <div className="rounded border border-gray-200 bg-white p-4">
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <h3 className="mb-2 font-medium">Services autorisés</h3>
      <div className="mb-4 flex flex-wrap gap-3">
        {services.map((service) => (
          <label key={service.id} className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={selectedServiceIds.includes(service.id)}
              onChange={() => toggleService(service.id)}
            />
            {service.name}
          </label>
        ))}
      </div>

      <h3 className="mb-2 font-medium">Horaires hebdomadaires</h3>
      <table className="mb-4 text-sm">
        <tbody>
          {days.map((day, index) => (
            <tr key={day.weekday}>
              <td className="pe-3 py-1">{WEEKDAYS[day.weekday]}</td>
              <td className="pe-3 py-1">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={!day.closed}
                    onChange={(e) =>
                      setDays((prev) =>
                        prev.map((d, i) => (i === index ? { ...d, closed: !e.target.checked } : d)),
                      )
                    }
                  />
                  Travaille
                </label>
              </td>
              {!day.closed && (
                <>
                  <td className="pe-2 py-1">
                    <input
                      type="time"
                      value={day.start}
                      onChange={(e) =>
                        setDays((prev) =>
                          prev.map((d, i) => (i === index ? { ...d, start: e.target.value } : d)),
                        )
                      }
                      className="rounded border border-gray-300 px-2 py-1"
                    />
                  </td>
                  <td className="py-1">
                    <input
                      type="time"
                      value={day.end}
                      onChange={(e) =>
                        setDays((prev) =>
                          prev.map((d, i) => (i === index ? { ...d, end: e.target.value } : d)),
                        )
                      }
                      className="rounded border border-gray-300 px-2 py-1"
                    />
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <button
        type="button"
        disabled={saving}
        onClick={() => void saveAll()}
        className="mb-6 rounded bg-salon-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        Enregistrer services et horaires
      </button>

      <h3 className="mb-2 font-medium">Congés</h3>
      <ul className="mb-3 text-sm">
        {timeOff.map((off) => (
          <li key={off.id} className="flex items-center justify-between border-b py-1">
            <span>
              {new Date(off.start_at).toLocaleString('fr-FR')} →{' '}
              {new Date(off.end_at).toLocaleString('fr-FR')} {off.reason && `(${off.reason})`}
            </span>
            <button
              type="button"
              onClick={() => void handleRemoveTimeOff(off.id)}
              className="text-xs text-red-600"
            >
              Supprimer
            </button>
          </li>
        ))}
        {timeOff.length === 0 && <li className="text-gray-500">Aucun congé enregistré.</li>}
      </ul>

      <form onSubmit={handleAddTimeOff} className="flex flex-wrap items-end gap-2 text-sm">
        <label className="flex flex-col gap-1">
          Début
          <input
            type="datetime-local"
            required
            value={timeOffStart}
            onChange={(e) => setTimeOffStart(e.target.value)}
            className="rounded border border-gray-300 px-2 py-1"
          />
        </label>
        <label className="flex flex-col gap-1">
          Fin
          <input
            type="datetime-local"
            required
            value={timeOffEnd}
            onChange={(e) => setTimeOffEnd(e.target.value)}
            className="rounded border border-gray-300 px-2 py-1"
          />
        </label>
        <label className="flex flex-col gap-1">
          Motif
          <input
            value={timeOffReason}
            onChange={(e) => setTimeOffReason(e.target.value)}
            className="rounded border border-gray-300 px-2 py-1"
          />
        </label>
        <button type="submit" className="rounded border border-gray-300 px-3 py-1.5">
          Ajouter
        </button>
      </form>
    </div>
  )
}
