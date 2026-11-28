import { useEffect, useState, type FormEvent } from 'react'

import { getErrorMessage } from '../../lib/errors'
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
      setError(getErrorMessage(err))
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
      setError(getErrorMessage(err))
    }
  }

  async function handleRemoveTimeOff(id: string) {
    await deleteTimeOff(id)
    setTimeOff(await listTimeOff(staff.id))
  }

  return (
    <div className="glass-card rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in-up">
      <div className="border-b border-slate-100 pb-3">
        <h3 className="text-base font-bold text-slate-900">Configuration : {staff.display_name}</h3>
        <p className="text-xs text-slate-500">Services autorisés, horaires et congés</p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Services Checklist */}
      <div>
        <h4 className="text-xs font-bold text-slate-700 mb-2">Prestations assurées</h4>
        <div className="flex flex-wrap gap-2">
          {services.map((service) => {
            const isChecked = selectedServiceIds.includes(service.id)
            return (
              <label
                key={service.id}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  isChecked
                    ? 'border-violet-300 bg-violet-50 text-violet-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleService(service.id)}
                  className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                <span>{service.name}</span>
              </label>
            )
          })}
        </div>
      </div>

      {/* Working Hours */}
      <div>
        <h4 className="text-xs font-bold text-slate-700 mb-2">Horaires hebdomadaires de travail</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <tbody>
              {days.map((day, index) => (
                <tr key={day.weekday} className="border-b border-slate-100 last:border-none">
                  <td className="w-28 py-2 font-semibold text-slate-700">
                    {WEEKDAYS[day.weekday]}
                  </td>
                  <td className="w-32 py-2">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!day.closed}
                        onChange={(e) =>
                          setDays((prev) =>
                            prev.map((d, i) =>
                              i === index ? { ...d, closed: !e.target.checked } : d,
                            ),
                          )
                        }
                        className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                      />
                      <span
                        className={
                          !day.closed ? 'font-semibold text-emerald-700' : 'text-slate-400'
                        }
                      >
                        {!day.closed ? 'Travaille' : 'Repos'}
                      </span>
                    </label>
                  </td>
                  {!day.closed ? (
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={day.start}
                          onChange={(e) =>
                            setDays((prev) =>
                              prev.map((d, i) =>
                                i === index ? { ...d, start: e.target.value } : d,
                              ),
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        />
                        <span className="text-slate-400">à</span>
                        <input
                          type="time"
                          value={day.end}
                          onChange={(e) =>
                            setDays((prev) =>
                              prev.map((d, i) => (i === index ? { ...d, end: e.target.value } : d)),
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        />
                      </div>
                    </td>
                  ) : (
                    <td className="py-2 text-slate-400 italic">Journée non travaillée</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void saveAll()}
          className="mt-3 inline-flex items-center rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-violet-700 transition disabled:opacity-50"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer services et horaires'}
        </button>
      </div>

      {/* Time off */}
      <div className="border-t border-slate-100 pt-4">
        <h4 className="text-xs font-bold text-slate-700 mb-2">Congés et absences programmées</h4>
        <ul className="mb-3 space-y-1.5 text-xs">
          {timeOff.map((off) => (
            <li
              key={off.id}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-2 text-slate-700"
            >
              <span>
                {new Date(off.start_at).toLocaleString('fr-FR')} →{' '}
                {new Date(off.end_at).toLocaleString('fr-FR')} {off.reason && `(${off.reason})`}
              </span>
              <button
                type="button"
                onClick={() => void handleRemoveTimeOff(off.id)}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                Supprimer
              </button>
            </li>
          ))}
          {timeOff.length === 0 && (
            <li className="text-slate-400 text-xs py-2">Aucun congé enregistré.</li>
          )}
        </ul>

        <form onSubmit={handleAddTimeOff} className="flex flex-wrap items-end gap-2 text-xs">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-slate-700">Début</span>
            <input
              type="datetime-local"
              required
              value={timeOffStart}
              onChange={(e) => setTimeOffStart(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-slate-700">Fin</span>
            <input
              type="datetime-local"
              required
              value={timeOffEnd}
              onChange={(e) => setTimeOffEnd(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-slate-700">Motif (optionnel)</span>
            <input
              placeholder="Ex. Formation, Congé annuel"
              value={timeOffReason}
              onChange={(e) => setTimeOffReason(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            Ajouter congé
          </button>
        </form>
      </div>
    </div>
  )
}
