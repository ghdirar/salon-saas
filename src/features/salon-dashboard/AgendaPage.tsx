import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { ClockIcon, MessageSquareIcon, PlusIcon, TrashIcon, UserIcon } from '../../components/Icons'
import { buildWhatsAppLink, openWhatsApp, renderMessageTemplate } from '../../lib/whatsapp'
import { AgendaSelectMenu, DeleteAppointmentModal, RescheduleModal } from './AgendaControls'
import {
  createManualAppointment,
  deleteAppointment,
  listAllAppointments,
  listAppointmentsInRange,
  rescheduleAppointment,
  setAppointmentStaff,
  setAppointmentStatus,
  type AgendaAppointment,
  type AppointmentStatus,
} from './agendaApi'
import { defaultTemplateFor } from './messageTemplatesApi'
import { listServices, type Service } from './servicesApi'
import { listStaff, type Staff } from './teamApi'
import { useSalon } from './useSalon'

type View = 'day' | 'week' | 'all'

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

const STATUS_PILL_CLASS: Record<AppointmentStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  no_show: 'bg-slate-100 text-slate-800 border-slate-200',
}

const STATUS_DOT_CLASS: Record<AppointmentStatus, string> = {
  pending: 'bg-amber-500',
  confirmed: 'bg-emerald-500',
  completed: 'bg-blue-500',
  cancelled: 'bg-rose-500',
  no_show: 'bg-slate-500',
}

const STATUS_TRIGGER_CLASS: Record<AppointmentStatus, string> = {
  pending: 'border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100/80',
  confirmed: 'border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100/80',
  completed: 'border-blue-200 bg-blue-50/80 text-blue-800 hover:bg-blue-100/80',
  cancelled: 'border-rose-200 bg-rose-50/80 text-rose-800 hover:bg-rose-100/80',
  no_show: 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/80',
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
    membership: { salon_id: salonId, salon_name: salonName },
  } = useSalon()

  const [view, setView] = useState<View>('all')
  const [date, setDate] = useState(toIsoDate(new Date()))
  const [allFilterDate, setAllFilterDate] = useState<string | null>(null)
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [appointments, setAppointments] = useState<AgendaAppointment[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [movingAppt, setMovingAppt] = useState<AgendaAppointment | null>(null)
  const [deletingAppt, setDeletingAppt] = useState<AgendaAppointment | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [formStaffId, setFormStaffId] = useState('')
  const [formServiceId, setFormServiceId] = useState('')
  const [formTime, setFormTime] = useState('09:00')
  const [formName, setFormName] = useState('')
  const [formPhone, setFormPhone] = useState('')

  async function reload() {
    const [staffData, serviceData, appts] = await Promise.all([
      listStaff(salonId),
      listServices(salonId),
      (() => {
        if (view === 'all') return listAllAppointments(salonId)
        const anchor = new Date(`${date}T00:00:00`)
        const rangeStart = view === 'day' ? anchor : startOfWeek(anchor)
        const rangeEnd = new Date(rangeStart)
        rangeEnd.setDate(rangeEnd.getDate() + (view === 'day' ? 1 : 7))
        return listAppointmentsInRange(salonId, rangeStart.toISOString(), rangeEnd.toISOString())
      })(),
    ])
    setStaffList(staffData.filter((s) => s.active))
    setServices(serviceData.filter((s) => s.active))
    setAppointments(appts)
    setLoading(false)
  }

  useEffect(() => {
    void reload()
    // Picks up new client bookings (and cancellations/reschedules) without
    // the staff member having to manually reload the page.
    const interval = setInterval(() => void reload(), 20_000)
    return () => clearInterval(interval)
  }, [salonId, date, view])

  async function handleStatusChange(appt: AgendaAppointment, status: AppointmentStatus) {
    const wasConfirmed = appt.status === 'confirmed'
    // Opened synchronously, before the await, so the browser still treats
    // it as a direct result of the user's click and doesn't block it as a pop-up.
    if (status === 'confirmed' && !wasConfirmed) {
      openWhatsApp(confirmationUrl(appt))
    }
    await setAppointmentStatus(appt.id, status)
    await reload()
  }

  async function handleStaffChange(appt: AgendaAppointment, staffId: string) {
    setError(null)
    try {
      await setAppointmentStaff(appt.id, staffId)
      await reload()
    } catch {
      setError('Cette coiffeuse a déjà un rendez-vous sur ce créneau.')
    }
  }

  async function handleDeleteConfirm(appt: AgendaAppointment) {
    await deleteAppointment(appt.id)
    await reload()
  }

  async function handleRescheduleSubmit(appt: AgendaAppointment, newDate: string, newTime: string) {
    // Opened synchronously, before any await, so the browser still treats
    // it as a direct result of the user's click and doesn't block it.
    openWhatsApp(rescheduledUrl(appt, newDate, newTime))
    await rescheduleAppointment(appt.id, `${newDate}T${newTime}:00`, appt.duration_minutes)
    await reload()
  }

  function appointmentPlaceholders(appt: AgendaAppointment) {
    return {
      client_name: appt.client_name,
      salon_name: salonName,
      date: new Date(appt.starts_at).toLocaleDateString('fr-FR'),
      time: new Date(appt.starts_at).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }
  }

  function remindUrl(appt: AgendaAppointment): string {
    const message = renderMessageTemplate(
      defaultTemplateFor('reminder'),
      appointmentPlaceholders(appt),
    )
    return buildWhatsAppLink(appt.client_phone, message)
  }

  function confirmationUrl(appt: AgendaAppointment): string {
    const message = renderMessageTemplate(
      defaultTemplateFor('confirmation'),
      appointmentPlaceholders(appt),
    )
    return buildWhatsAppLink(appt.client_phone, message)
  }

  function rescheduledUrl(appt: AgendaAppointment, newDate: string, newTime: string): string {
    const newStartsAt = new Date(`${newDate}T${newTime}:00`)
    const message = renderMessageTemplate(
      'Bonjour {{client_name}}, votre rendez-vous chez {{salon_name}} a été déplacé au {{date}} à {{time}}.',
      {
        client_name: appt.client_name,
        salon_name: salonName,
        date: newStartsAt.toLocaleDateString('fr-FR'),
        time: newStartsAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      },
    )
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

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t('dashboard.agenda')}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">Planning et suivi des rendez-vous</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white/90 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setView('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === 'all'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tous
            </button>
            <button
              type="button"
              onClick={() => setView('day')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === 'day'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Jour
            </button>
            <button
              type="button"
              onClick={() => setView('week')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === 'week'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semaine
            </button>
          </div>

          {view === 'all' ? (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={allFilterDate ?? ''}
                onChange={(e) => setAllFilterDate(e.target.value || null)}
                className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-violet-500"
              />
              {allFilterDate && (
                <button
                  type="button"
                  onClick={() => setAllFilterDate(null)}
                  className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-600 shadow-2xs hover:bg-slate-50"
                >
                  Tous les jours
                </button>
              )}
            </div>
          ) : (
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-violet-500"
            />
          )}

          <button
            type="button"
            data-testid="new-appointment-toggle"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-violet-500/20 hover:from-violet-700 hover:to-indigo-700 transition"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Nouveau rendez-vous</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Manual Appointment Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="glass-card mb-6 rounded-2xl p-5 shadow-md animate-fade-in-up"
        >
          <div className="mb-3 text-sm font-bold text-slate-900">Ajouter un rendez-vous manuel</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Coiffeuse</span>
              <select
                required
                data-testid="new-appointment-staff"
                value={formStaffId}
                onChange={(e) => setFormStaffId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="" disabled>
                  Sélectionner…
                </option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.display_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Prestation</span>
              <select
                required
                data-testid="new-appointment-service"
                value={formServiceId}
                onChange={(e) => setFormServiceId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="" disabled>
                  Sélectionner…
                </option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Heure</span>
              <input
                type="time"
                required
                data-testid="new-appointment-time"
                value={formTime}
                onChange={(e) => setFormTime(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Nom du client</span>
              <input
                required
                placeholder="Ex. Amira"
                data-testid="new-appointment-client-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Téléphone</span>
              <input
                required
                placeholder="05 XX XX XX XX"
                data-testid="new-appointment-client-phone"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              data-testid="new-appointment-submit"
              className="rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-violet-700"
            >
              Créer le rendez-vous
            </button>
          </div>
        </form>
      )}

      {/* Agenda Grid */}
      {view === 'all' ? (
        <div className="space-y-4">
          {(() => {
            const filtered = allFilterDate
              ? appointments.filter((a) => a.starts_at.slice(0, 10) === allFilterDate)
              : appointments
            const byDate = new Map<string, AgendaAppointment[]>()
            for (const appt of filtered) {
              const day = appt.starts_at.slice(0, 10)
              byDate.set(day, [...(byDate.get(day) ?? []), appt])
            }
            const sortedDays = Array.from(byDate.keys()).sort()
            if (sortedDays.length === 0) {
              return (
                <p className="glass-card rounded-3xl py-12 text-center text-sm text-slate-500">
                  Aucun rendez-vous.
                </p>
              )
            }
            return sortedDays.map((day) => (
              <div key={day} className="glass-card rounded-3xl p-4 shadow-lg shadow-slate-200/40">
                <h3 className="mb-3 border-b border-slate-100 pb-2 text-sm font-bold text-slate-900">
                  {new Date(`${day}T00:00:00`).toLocaleDateString('fr-FR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {byDate
                    .get(day)!
                    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
                    .map((appt) => (
                      <li
                        key={appt.id}
                        className="card-hover rounded-xl border border-slate-200/90 bg-white p-3 text-xs shadow-2xs"
                      >
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span className="inline-flex items-center gap-1 text-violet-700">
                            <ClockIcon className="h-3 w-3" />
                            {appt.starts_at.slice(11, 16)}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_PILL_CLASS[appt.status]}`}
                          >
                            {STATUS_LABEL[appt.status]}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">{appt.service_name}</span>
                          <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                            {appt.total_price_da} DA
                          </span>
                        </div>
                        <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                          <UserIcon className="h-3 w-3" />
                          <span>{appt.client_name}</span>
                          <span className="text-slate-300">·</span>
                          <span>{appt.staff_name}</span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                          <AgendaSelectMenu
                            value={appt.staff_id}
                            ariaLabel="Changer la coiffeuse"
                            options={staffList.map((s) => ({
                              value: s.id,
                              label: s.display_name,
                              initial: s.display_name[0]?.toUpperCase() ?? 'S',
                            }))}
                            onChange={(nextStaffId) => void handleStaffChange(appt, nextStaffId)}
                          />

                          <AgendaSelectMenu
                            value={appt.status}
                            ariaLabel="Changer le statut"
                            triggerClassName={STATUS_TRIGGER_CLASS[appt.status]}
                            options={STATUS_OPTIONS.map((s) => ({
                              value: s,
                              label: STATUS_LABEL[s],
                              dotClass: STATUS_DOT_CLASS[s],
                            }))}
                            onChange={(nextStatus) => void handleStatusChange(appt, nextStatus)}
                          />

                          <button
                            type="button"
                            onClick={() => setMovingAppt(appt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                          >
                            <ClockIcon className="h-3 w-3" />
                            <span>Déplacer</span>
                          </button>

                          <a
                            href={remindUrl(appt)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-100"
                          >
                            <MessageSquareIcon className="h-3 w-3 text-emerald-600" />
                            <span>{t('dashboard.remindByWhatsApp')}</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => setDeletingAppt(appt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 shadow-2xs transition hover:border-rose-300 hover:bg-rose-100"
                          >
                            <TrashIcon className="h-3 w-3" />
                            <span>Supprimer</span>
                          </button>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            ))
          })()}
        </div>
      ) : view === 'day' ? (
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${Math.max(staffList.length, 1)}, minmax(0,1fr))` }}
        >
          {staffList.map((staff, idx) => (
            <div
              key={staff.id}
              className="glass-card animate-card-in rounded-3xl p-4 shadow-lg shadow-slate-200/40"
              style={{ animationDelay: `${Math.min(idx * 55, 300)}ms` }}
            >
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700 text-xs font-bold">
                    {staff.display_name[0]?.toUpperCase() ?? 'S'}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{staff.display_name}</h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  {appointments.filter((a) => a.staff_id === staff.id).length} RDV
                </span>
              </div>

              <ul className="flex flex-col gap-2.5">
                {appointments
                  .filter((a) => a.staff_id === staff.id)
                  .map((appt) => (
                    <li
                      key={appt.id}
                      className="card-hover rounded-xl border border-slate-200/90 bg-white p-3 text-xs shadow-2xs"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="inline-flex items-center gap-1 text-violet-700">
                          <ClockIcon className="h-3 w-3" />
                          {appt.starts_at.slice(11, 16)}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_PILL_CLASS[appt.status]}`}
                        >
                          {STATUS_LABEL[appt.status]}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">{appt.service_name}</span>
                        <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                          {appt.total_price_da} DA
                        </span>
                      </div>
                      <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                        <UserIcon className="h-3 w-3" />
                        <span>{appt.client_name}</span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                        <AgendaSelectMenu
                          value={appt.staff_id}
                          ariaLabel="Changer la coiffeuse"
                          options={staffList.map((s) => ({
                            value: s.id,
                            label: s.display_name,
                            initial: s.display_name[0]?.toUpperCase() ?? 'S',
                          }))}
                          onChange={(nextStaffId) => void handleStaffChange(appt, nextStaffId)}
                        />

                        <AgendaSelectMenu
                          value={appt.status}
                          ariaLabel="Changer le statut"
                          triggerClassName={STATUS_TRIGGER_CLASS[appt.status]}
                          options={STATUS_OPTIONS.map((s) => ({
                            value: s,
                            label: STATUS_LABEL[s],
                            dotClass: STATUS_DOT_CLASS[s],
                          }))}
                          onChange={(nextStatus) => void handleStatusChange(appt, nextStatus)}
                        />

                        <button
                          type="button"
                          onClick={() => setMovingAppt(appt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                        >
                          <ClockIcon className="h-3 w-3" />
                          <span>Déplacer</span>
                        </button>

                        <a
                          href={remindUrl(appt)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-100"
                        >
                          <MessageSquareIcon className="h-3 w-3 text-emerald-600" />
                          <span>{t('dashboard.remindByWhatsApp')}</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => setDeletingAppt(appt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 shadow-2xs transition hover:border-rose-300 hover:bg-rose-100"
                        >
                          <TrashIcon className="h-3 w-3" />
                          <span>Supprimer</span>
                        </button>
                      </div>
                    </li>
                  ))}
                {appointments.filter((a) => a.staff_id === staff.id).length === 0 && (
                  <li className="py-8 text-center text-xs text-slate-400">Aucun rendez-vous</li>
                )}
              </ul>
            </div>
          ))}
          {staffList.length === 0 && (
            <p className="text-center text-sm text-slate-500 py-12">
              Ajoutez un coiffeur dans l&apos;onglet Équipe pour afficher l'agenda.
            </p>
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
              <div key={dayIso} className="glass-card rounded-xl p-2.5">
                <div className="mb-2 font-bold text-slate-800 text-center border-b border-slate-100 pb-1">
                  {day.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}
                </div>
                <ul className="flex flex-col gap-1.5">
                  {dayAppts.map((appt) => (
                    <li
                      key={appt.id}
                      className="rounded-lg bg-violet-50/80 p-1.5 border border-violet-100 text-[11px]"
                    >
                      <div className="font-bold text-violet-900">
                        {appt.starts_at.slice(11, 16)}
                      </div>
                      <div className="truncate font-medium text-slate-700">{appt.client_name}</div>
                    </li>
                  ))}
                  {dayAppts.length === 0 && (
                    <li className="text-center text-slate-400 py-3 text-[10px]">—</li>
                  )}
                </ul>
              </div>
            )
          })}
        </div>
      )}
      {movingAppt && (
        <RescheduleModal
          appointment={movingAppt}
          onClose={() => setMovingAppt(null)}
          onSubmit={(newDate, newTime) => handleRescheduleSubmit(movingAppt, newDate, newTime)}
        />
      )}
      {deletingAppt && (
        <DeleteAppointmentModal
          appointment={deletingAppt}
          onClose={() => setDeletingAppt(null)}
          onConfirm={() => handleDeleteConfirm(deletingAppt)}
        />
      )}
    </div>
  )
}
