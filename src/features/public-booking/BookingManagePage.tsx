import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import {
  AlertCircleIcon,
  CalendarIcon,
  ClockIcon,
  ScissorsIcon,
  UserIcon,
} from '../../components/Icons'
import { LanguageSwitcher } from '../../components/LanguageSwitcher'
import {
  cancelBookingByToken,
  getAvailableSlots,
  getBookingByToken,
  getPublicSalon,
  rescheduleBookingByToken,
  type AvailableSlot,
  type BookingDetails,
  type PublicSalon,
} from './publicBookingApi'

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatDateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso))
}

const STATUS_KEY: Record<BookingDetails['status'], string> = {
  pending: 'booking.statusPending',
  confirmed: 'booking.statusConfirmed',
  completed: 'booking.statusCompleted',
  cancelled: 'booking.statusCancelled',
  no_show: 'booking.statusNoShow',
}

const STATUS_STYLES: Record<BookingDetails['status'], string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  no_show: 'bg-slate-100 text-slate-800 border-slate-200',
}

export function BookingManagePage() {
  const { t } = useTranslation()
  const { token } = useParams<{ token: string }>()

  const [booking, setBooking] = useState<BookingDetails | null | undefined>(undefined)
  const [salon, setSalon] = useState<PublicSalon | null>(null)
  const [mode, setMode] = useState<'view' | 'reschedule'>('view')
  const [date, setDate] = useState(todayIsoDate())
  const [slots, setSlots] = useState<AvailableSlot[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function load() {
    if (!token) return
    const b = await getBookingByToken(token)
    setBooking(b)
    if (b) setSalon(await getPublicSalon(b.salon_slug))
  }

  useEffect(() => {
    void load().catch(() => setBooking(null))
  }, [token])

  useEffect(() => {
    if (mode !== 'reschedule' || !salon || !booking) return
    setSlotsLoading(true)
    getAvailableSlots({
      salonId: salon.id,
      serviceId: salon.services.find((s) => s.name === booking.service_name)?.id ?? '',
      date,
    })
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [mode, salon, booking, date])

  if (booking === undefined) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-violet-600 border-t-transparent" />
          <p className="text-sm text-slate-500">{t('common.loading')}</p>
        </div>
      </div>
    )
  }
  if (booking === null || !token) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800">{t('booking.notFound')}</p>
      </main>
    )
  }

  async function handleCancel() {
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      await cancelBookingByToken(token)
      await load()
    } catch {
      setError(t('booking.genericError'))
    } finally {
      setBusy(false)
    }
  }

  async function handleReschedule(slot: AvailableSlot) {
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      await rescheduleBookingByToken(token, date, slot.slot_start)
      setMode('view')
      await load()
    } catch {
      setError(t('booking.slotTaken'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 selection:bg-violet-500 selection:text-white">
      <main className="mx-auto max-w-md px-4 animate-fade-in-up">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-md shadow-violet-500/20">
              <ScissorsIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">{booking.salon_name}</h1>
              <p className="text-xs text-slate-500">Gestion de rendez-vous</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        {/* Appointment Card */}
        <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/50">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="text-lg font-bold text-slate-900">{booking.service_name}</div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                <UserIcon className="h-3.5 w-3.5" />
                <span>{booking.staff_name}</span>
              </div>
            </div>
            <span
              data-testid="booking-status"
              className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_STYLES[booking.status]}`}
            >
              {t(STATUS_KEY[booking.status])}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <ClockIcon className="h-4 w-4 text-violet-600" />
            <span className="font-semibold">
              {formatDateTime(booking.starts_at, salon?.timezone ?? 'UTC')}
            </span>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircleIcon className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!booking.can_modify && (
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
              {t('booking.cannotModify')}
            </p>
          )}

          {booking.can_modify && mode === 'view' && (
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => setMode('reschedule')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-violet-700 transition"
              >
                <CalendarIcon className="h-4 w-4 text-violet-600" />
                <span>{t('booking.rescheduleBooking')}</span>
              </button>

              <button
                type="button"
                data-testid="cancel-booking"
                disabled={busy}
                onClick={() => void handleCancel()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-500/20 hover:bg-rose-700 transition disabled:opacity-50"
              >
                <span>{t('booking.confirmCancel')}</span>
              </button>
            </div>
          )}

          {booking.can_modify && mode === 'reschedule' && (
            <div className="mt-6 animate-fade-in-up">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                {t('booking.selectNewSlot')}
              </h2>
              <label className="mb-3 flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                <span>{t('booking.selectDate')}</span>
                <input
                  type="date"
                  value={date}
                  min={todayIsoDate()}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs focus:border-violet-500"
                />
              </label>

              {slotsLoading ? (
                <div className="flex min-h-[120px] items-center justify-center text-xs text-slate-500">
                  {t('common.loading')}
                </div>
              ) : slots.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  {t('booking.noSlots')}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from(new Map(slots.map((s) => [s.slot_start, s])).values()).map((slot) => (
                    <button
                      key={slot.slot_start}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReschedule(slot)}
                      className="rounded-xl border border-slate-200 bg-white py-2 text-center text-xs font-semibold text-slate-800 shadow-2xs hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700 transition"
                    >
                      {new Intl.DateTimeFormat('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: salon?.timezone ?? 'UTC',
                      }).format(new Date(slot.slot_start))}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setMode('view')}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <span>← {t('common.back')}</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
