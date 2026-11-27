import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { buildWhatsAppLink, renderMessageTemplate } from '../../lib/whatsapp'
import {
  createManualAppointment,
  listAppointmentsInRange,
  rescheduleAppointment,
  setAppointmentStatus,
  type AgendaAppointment,
  type AppointmentStatus,
} from './agendaApi'
import { defaultTemplateFor } from './messageTemplatesApi'
import { listServices, type Service } from './servicesApi'
import { listStaff, type Staff } from './teamApi'
import { useSalon } from './useSalon'

type View = 'day' | 'week'

const STATUS_OPTIONS: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
]

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  completed: 'Terminé',
  cancelled: 'Annulé',
  no_show: 'Absence',
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function startOfWeek(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay() === 0 ? 7 : d.getDay() // treat Monday as day 1
  d.setDate(d.getDate() - (day - 1))
  d.setHours(0, 0, 0, 0)
  return d
}

export function AgendaPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()

  const [view, setView] = useState<View>('day')
  const [date, setDate] = useState(toIsoDate(new Date()))
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [appointments, setAppointments] = useState<AgendaAppointment[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formStaffId, setFormStaffId] = useState('')
  const [formServiceId, setFormServiceId] = useState('')
  const [formTime, setFormTime] = useState('09:00')
  const [formName, setFormName] = useState('')
  const [formPhone, setFormPhone] = useState('')

  async function reload() {
    const anchor = new Date(`${date}T00:00:00`)
    const rangeStart = view === 'day' ? anchor : startOfWeek(anchor)
    const rangeEnd = new Date(rangeStart)
    rangeEnd.setDate(rangeEnd.getDate() + (view === 'day' ? 1 : 7))

    const [staffData, serviceData, appts] = await Promise.all([
      listStaff(salonId),
      listServices(salonId),
      listAppointmentsInRange(salonId, rangeStart.toISOString(), rangeEnd.toISOString()),
    ])
    setStaffList(staffData.filter((s) => s.active))
    setServices(serviceData.filter((s) => s.active))
    setAppointments(appts)
    setLoading(false)
  }

  useEffect(() => {
    void reload()
  }, [salonId, date, view])

  async function handleStatusChange(appt: AgendaAppointment, status: AppointmentStatus) {
    await setAppointmentStatus(appt.id, status)
    await reload()
  }

  async function handleMove(appt: AgendaAppointment) {
    const newTime = window.prompt('Nouvelle heure (HH:MM) :', appt.starts_at.slice(11, 16))
    if (!newTime) return
    const day = appt.starts_at.slice(0, 10)
    try {
      await rescheduleAppointment(appt.id, `${day}T${newTime}:00`, appt.duration_minutes)
      await reload()
    } catch {
      setError('Ce créneau est déjà pris pour ce coiffeur.')
    }
  }

  function remindUrl(appt: AgendaAppointment): string {
    const message = renderMessageTemplate(defaultTemplateFor('reminder'), {
      client_name: appt.client_name,
      salon_name: '',
      date: new Date(appt.starts_at).toLocaleDateString('fr-FR'),
      time: new Date(appt.starts_at).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    })
    return buildWhatsAppLink(appt.client_phone, message)
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const service = services.find((s) => s.id === formServiceId)
    if (!service) return
    setError(null)
    try {
      await createManualAppointment({
        salonId,
        staffId: formStaffId,
        serviceId: formServiceId,
        durationMinutes: service.duration_minutes,
        startsAt: `${date}T${formTime}:00`,
        clientName: formName,
        clientPhone: formPhone,
      })
      setShowForm(false)
      setFormName('')
      setFormPhone('')
      await reload()
    } catch {
      setError('Ce créneau est déjà pris pour ce coiffeur.')
    }
  }

  if (loading) return <p className="text-gray-500">{t('common.loading')}</p>

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t('dashboard.agenda')}</h1>
        <div className="flex items-center gap-2">
          <select
            value={view}
            onChange={(e) => setView(e.target.value as View)}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="day">Jour</option>
            <option value="week">Semaine</option>
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <button
            type="button"
            data-testid="new-appointment-toggle"
            onClick={() => setShowForm((v) => !v)}
            className="rounded bg-salon-primary px-3 py-1.5 text-sm text-white"
          >
            Nouveau rendez-vous
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 flex flex-wrap items-end gap-2 rounded border border-gray-200 p-3 text-sm"
        >
          <label className="flex flex-col gap-1">
            Coiffeur
            <select
              required
              data-testid="new-appointment-staff"
              value={formStaffId}
              onChange={(e) => setFormStaffId(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1"
            >
              <option value="" disabled>
                —
              </option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.display_name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            Service
            <select
              required
              data-testid="new-appointment-service"
              value={formServiceId}
              onChange={(e) => setFormServiceId(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1"
            >
              <option value="" disabled>
                —
              </option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            Heure
            <input
              type="time"
              required
              data-testid="new-appointment-time"
              value={formTime}
              onChange={(e) => setFormTime(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            Client
            <input
              required
              data-testid="new-appointment-client-name"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            Téléphone
            <input
              required
              data-testid="new-appointment-client-phone"
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <button
            type="submit"
            data-testid="new-appointment-submit"
            className="rounded bg-salon-primary px-3 py-1.5 text-white"
          >
            Créer
          </button>
        </form>
      )}

      {view === 'day' ? (
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${Math.max(staffList.length, 1)}, minmax(0,1fr))` }}
        >
          {staffList.map((staff) => (
            <div key={staff.id} className="rounded border border-gray-200 p-2">
              <h3 className="mb-2 text-sm font-medium">{staff.display_name}</h3>
              <ul className="flex flex-col gap-2">
                {appointments
                  .filter((a) => a.staff_id === staff.id)
                  .map((appt) => (
                    <li key={appt.id} className="rounded border border-gray-200 p-2 text-xs">
                      <p className="font-medium">
                        {appt.starts_at.slice(11, 16)} — {appt.service_name}
                      </p>
                      <p>{appt.client_name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <select
                          value={appt.status}
                          onChange={(e) =>
                            void handleStatusChange(appt, e.target.value as AppointmentStatus)
                          }
                          className="rounded border border-gray-300 px-1 py-0.5 text-xs"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_LABEL[s]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleMove(appt)}
                          className="rounded border border-gray-300 px-1 py-0.5"
                        >
                          Déplacer
                        </button>
                        <a
                          href={remindUrl(appt)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded border border-green-300 px-1 py-0.5 text-green-700"
                        >
                          {t('dashboard.remindByWhatsApp')}
                        </a>
                      </div>
                    </li>
                  ))}
                {appointments.filter((a) => a.staff_id === staff.id).length === 0 && (
                  <li className="text-gray-400">—</li>
                )}
              </ul>
            </div>
          ))}
          {staffList.length === 0 && (
            <p className="text-gray-500">Ajoutez un coiffeur dans l&apos;onglet Équipe.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2 text-xs">
          {Array.from({ length: 7 }, (_, i) => {
            const day = new Date(startOfWeek(new Date(`${date}T00:00:00`)))
            day.setDate(day.getDate() + i)
            const dayIso = toIsoDate(day)
            const dayAppts = appointments.filter((a) => a.starts_at.slice(0, 10) === dayIso)
            return (
              <div key={dayIso} className="rounded border border-gray-200 p-2">
                <p className="mb-1 font-medium">
                  {day.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}
                </p>
                <ul className="flex flex-col gap-1">
                  {dayAppts.map((appt) => (
                    <li key={appt.id} className="rounded bg-gray-50 p-1">
                      {appt.starts_at.slice(11, 16)} {appt.staff_name.slice(0, 1)}.{' '}
                      {appt.client_name}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
