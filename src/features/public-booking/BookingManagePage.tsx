import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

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
    return <p className="p-8 text-center text-gray-500">{t('common.loading')}</p>
  }
  if (booking === null || !token) {
    return <p className="p-8 text-center text-gray-600">{t('booking.notFound')}</p>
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
    <main className="mx-auto max-w-sm px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">{booking.salon_name}</h1>
        <LanguageSwitcher />
      </div>

      <div className="rounded border border-gray-200 p-4">
        <p className="font-medium">{booking.service_name}</p>
        <p className="text-sm text-gray-600">{booking.staff_name}</p>
        <p className="mt-2">{formatDateTime(booking.starts_at, salon?.timezone ?? 'UTC')}</p>
        <p className="mt-2 text-sm text-gray-500" data-testid="booking-status">
          {t('booking.status')} : {t(STATUS_KEY[booking.status])}
        </p>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!booking.can_modify && (
        <p className="mt-4 text-sm text-gray-500">{t('booking.cannotModify')}</p>
      )}

      {booking.can_modify && mode === 'view' && (
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => setMode('reschedule')}
            className="rounded border border-gray-300 px-4 py-2 text-sm"
          >
            {t('booking.rescheduleBooking')}
          </button>
          <button
            type="button"
            data-testid="cancel-booking"
            disabled={busy}
            onClick={() => void handleCancel()}
            className="rounded bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {t('booking.confirmCancel')}
          </button>
        </div>
      )}

      {booking.can_modify && mode === 'reschedule' && (
        <div className="mt-4">
          <h2 className="mb-2 font-medium">{t('booking.selectNewSlot')}</h2>
          <label className="mb-3 flex flex-col gap-1 text-sm">
            {t('booking.selectDate')}
            <input
              type="date"
              value={date}
              min={todayIsoDate()}
              onChange={(e) => setDate(e.target.value)}
              className="rounded border border-gray-300 px-3 py-2"
            />
          </label>
          {slotsLoading ? (
            <p className="text-gray-500">{t('common.loading')}</p>
          ) : slots.length === 0 ? (
            <p className="text-gray-500">{t('booking.noSlots')}</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {Array.from(new Map(slots.map((s) => [s.slot_start, s])).values()).map((slot) => (
                <button
                  key={slot.slot_start}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleReschedule(slot)}
                  className="rounded border border-gray-300 px-2 py-2 text-sm"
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
            className="mt-4 text-sm text-gray-500"
          >
            {t('common.back')}
          </button>
        </div>
      )}
    </main>
  )
}
