import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import {
  AlertCircleIcon,
  CalendarIcon,
  ChevronLeftIcon,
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

function formatDateTime(iso: string, timeZone: string, lang: string): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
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
  const { t, i18n } = useTranslation()
  const { token } = useParams<{ token: string }>()
  const isRtl = i18n.language === 'ar'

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
    const serviceIds = booking.services
      .map((bs) => salon.services.find((s) => s.name === bs.name)?.id)
      .filter((id): id is string => Boolean(id))
    getAvailableSlots({
      salonId: salon.id,
      serviceIds,
      date,
    })
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [mode, salon, booking, date])

  if (booking === undefined) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-slate-50">
        <div className="glass-card flex flex-col items-center gap-3 rounded-3xl px-8 py-7 shadow-lg animate-scale-in">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-violet-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  if (booking === null || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <main className="glass-card max-w-md rounded-3xl p-8 text-center shadow-xl animate-fade-in-up">
          <p className="text-lg font-bold text-slate-800">{t('booking.notFound')}</p>
        </main>
      </div>
    )
  }

  const primaryColor = salon?.primary_color || '#7c3aed'
  const style = { '--salon-primary': primaryColor } as React.CSSProperties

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
    <div
      className="relative min-h-screen overflow-hidden bg-slate-50 py-10 selection:bg-[var(--salon-primary)] selection:text-white"
      style={style}
    >
      {/* Ambient Background */}
      <div
        className="animate-blob-drift pointer-events-none fixed -top-32 start-1/4 -z-0 h-96 w-96 rounded-full opacity-20 blur-[110px]"
        style={{ backgroundColor: primaryColor }}
      />
      <div className="animate-float-slow pointer-events-none fixed -bottom-32 end-1/4 -z-0 h-96 w-96 rounded-full bg-pink-400/20 blur-[110px]" />

      <main className="relative z-10 mx-auto max-w-lg px-4 animate-fade-in-up">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <Link to={`/s/${booking.salon_slug}`} className="group flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md transition group-hover:scale-105"
              style={{ backgroundColor: primaryColor }}
            >
              <ScissorsIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">{booking.salon_name}</h1>
              <p className="text-xs text-slate-500">
                {isRtl ? 'إدارة الموعد' : 'Gestion de votre rendez-vous'}
              </p>
            </div>
          </Link>
          <LanguageSwitcher />
        </div>

        {/* Appointment Card */}
        <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/50 sm:p-7">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="text-lg font-extrabold text-slate-900">
                {booking.services.map((s) => s.name).join(' + ')}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <UserIcon className="h-3.5 w-3.5" style={{ color: primaryColor }} />
                <span>{booking.staff_name}</span>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span
                data-testid="booking-status"
                className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_STYLES[booking.status]}`}
              >
                {t(STATUS_KEY[booking.status])}
              </span>
              <span
                className="rounded-lg px-2.5 py-1 text-xs font-extrabold"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--salon-primary) 12%, white)',
                  color: primaryColor,
                }}
              >
                {booking.total_price_da} DA
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-slate-50/90 p-3.5 text-sm text-slate-700">
            <ClockIcon className="h-4.5 w-4.5 shrink-0" style={{ color: primaryColor }} />
            <span className="font-bold capitalize text-slate-900">
              {formatDateTime(booking.starts_at, salon?.timezone ?? 'UTC', i18n.language)}
            </span>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 animate-scale-in">
              <AlertCircleIcon className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!booking.can_modify && (
            <p className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-center text-xs font-medium text-slate-500">
              {t('booking.cannotModify')}
            </p>
          )}

          {booking.can_modify && mode === 'view' && (
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setMode('reschedule')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <CalendarIcon className="h-4 w-4" style={{ color: primaryColor }} />
                <span>{t('booking.rescheduleBooking')}</span>
              </button>

              <button
                type="button"
                data-testid="cancel-booking"
                disabled={busy}
                onClick={() => void handleCancel()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-sm font-bold text-white shadow-md shadow-rose-500/20 transition hover:bg-rose-700 disabled:opacity-50"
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
              <label className="mb-4 flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                <span>{t('booking.selectDate')}</span>
                <input
                  type="date"
                  value={date}
                  min={todayIsoDate()}
                  onChange={(e) => setDate(e.target.value)}
                  className="salon-ring-focus rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs"
                />
              </label>

              {slotsLoading ? (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="h-10 animate-pulse rounded-xl bg-slate-200/70" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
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
                      className="rounded-xl border border-slate-200 bg-white py-2.5 text-center text-xs font-bold text-slate-800 shadow-2xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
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
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5 rtl:rotate-180" />
                <span>{t('common.back')}</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
