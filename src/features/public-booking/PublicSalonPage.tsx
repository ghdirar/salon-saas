import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { LanguageSwitcher } from '../../components/LanguageSwitcher'
import { getErrorMessage } from '../../lib/errors'
import {
  createPublicBooking,
  getAvailableSlots,
  getPublicSalon,
  type AvailableSlot,
  type PublicSalon,
  type PublicService,
} from './publicBookingApi'

type Step = 1 | 2 | 3 | 4

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(iso),
  )
}

export function PublicSalonPage() {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()

  const [salon, setSalon] = useState<PublicSalon | null | undefined>(undefined)
  const [step, setStep] = useState<Step>(1)
  const [serviceId, setServiceId] = useState<string | null>(null)
  const [staffId, setStaffId] = useState<string | null>(null) // null = "peu importe"
  const [date, setDate] = useState(todayIsoDate())
  const [slots, setSlots] = useState<AvailableSlot[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<{ status: string; cancelToken: string } | null>(
    null,
  )

  useEffect(() => {
    if (!slug) return
    getPublicSalon(slug)
      .then(setSalon)
      .catch(() => setSalon(null))
  }, [slug])

  const service = useMemo<PublicService | null>(
    () => salon?.services.find((s) => s.id === serviceId) ?? null,
    [salon, serviceId],
  )

  const eligibleStaff = useMemo(
    () => salon?.staff.filter((s) => !serviceId || s.service_ids.includes(serviceId)) ?? [],
    [salon, serviceId],
  )

  useEffect(() => {
    if (step !== 3 || !salon || !serviceId) return
    setSlotsLoading(true)
    setSelectedSlot(null)
    getAvailableSlots({
      salonId: salon.id,
      serviceId,
      date,
      staffId: staffId ?? undefined,
    })
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [step, salon, serviceId, staffId, date])

  if (salon === undefined) {
    return <p className="p-8 text-center text-gray-500">{t('common.loading')}</p>
  }
  if (salon === null) {
    return <p className="p-8 text-center text-gray-600">{t('booking.notFound')}</p>
  }

  const style = { '--salon-primary': salon.primary_color } as React.CSSProperties

  async function handleConfirm() {
    if (!slug || !serviceId || !selectedSlot) return
    if (!name.trim()) {
      setError(t('booking.nameRequired'))
      return
    }
    if (!/^[0-9+ ]{8,20}$/.test(phone.trim())) {
      setError(t('booking.phoneInvalid'))
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const result = await createPublicBooking({
        slug,
        serviceId,
        date,
        slotStart: selectedSlot.slot_start,
        clientName: name,
        clientPhone: phone,
        staffId: staffId ?? undefined,
        honeypot,
      })
      setConfirmation({ status: result.status, cancelToken: result.cancel_token })
    } catch (err) {
      const message = getErrorMessage(err)
      setError(
        message.includes('no longer available')
          ? t('booking.slotTaken')
          : t('booking.genericError'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmation) {
    return (
      <main
        className="mx-auto max-w-sm px-4 py-10 text-center"
        style={style}
        data-testid="booking-confirmed"
      >
        <h1 className="text-xl font-semibold text-[var(--salon-primary)]">
          {t('booking.confirmedTitle')}
        </h1>
        <p className="mt-2 text-gray-600">
          {confirmation.status === 'confirmed'
            ? t('booking.confirmedMessage')
            : t('booking.pendingMessage')}
        </p>
        <p className="mt-4 text-sm text-gray-500">{t('booking.manageBookingLinkHint')}</p>
        <Link
          to={`/b/${confirmation.cancelToken}`}
          data-testid="manage-link"
          className="mt-1 block break-all text-sm text-[var(--salon-primary)] underline"
        >
          {window.location.origin}/b/{confirmation.cancelToken}
        </Link>
      </main>
    )
  }

  if (!salon.booking_enabled) {
    return (
      <main className="mx-auto max-w-sm px-4 py-10 text-center" style={style}>
        <h1 className="text-xl font-semibold">{salon.name}</h1>
        <p className="mt-4 text-gray-600">{t('booking.unavailable')}</p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-6" style={style}>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">{salon.name}</h1>
        <LanguageSwitcher />
      </div>
      {salon.address && <p className="mb-4 text-sm text-gray-500">{salon.address}</p>}

      {step === 1 && (
        <section>
          <h2 className="mb-3 font-medium">{t('booking.step1Title')}</h2>
          <ul className="flex flex-col gap-2">
            {salon.services.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  data-testid={`service-${s.id}`}
                  onClick={() => {
                    setServiceId(s.id)
                    setStaffId(null)
                    setStep(2)
                  }}
                  className="flex w-full items-center justify-between rounded border border-gray-300 px-4 py-3 text-start"
                >
                  <span>{s.name}</span>
                  <span className="text-sm text-gray-500">
                    {s.price_da} DA · {s.duration_minutes} {t('booking.minutes')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {step === 2 && (
        <section>
          <h2 className="mb-3 font-medium">{t('booking.step2Title')}</h2>
          <ul className="flex flex-col gap-2">
            <li>
              <button
                type="button"
                data-testid="staff-any"
                onClick={() => {
                  setStaffId(null)
                  setStep(3)
                }}
                className="w-full rounded border border-gray-300 px-4 py-3 text-start"
              >
                {t('booking.anyStaff')}
              </button>
            </li>
            {eligibleStaff.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  data-testid={`staff-${s.id}`}
                  onClick={() => {
                    setStaffId(s.id)
                    setStep(3)
                  }}
                  className="w-full rounded border border-gray-300 px-4 py-3 text-start"
                >
                  {s.display_name}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setStep(1)} className="mt-4 text-sm text-gray-500">
            {t('common.back')}
          </button>
        </section>
      )}

      {step === 3 && (
        <section>
          <h2 className="mb-3 font-medium">{t('booking.step3Title')}</h2>
          <label className="mb-3 flex flex-col gap-1 text-sm">
            {t('booking.selectDate')}
            <input
              type="date"
              data-testid="date-input"
              value={date}
              min={todayIsoDate()}
              onChange={(e) => setDate(e.target.value)}
              className="rounded border border-gray-300 px-3 py-2"
            />
          </label>
          {slotsLoading ? (
            <p className="text-gray-500">{t('common.loading')}</p>
          ) : slots.length === 0 ? (
            <p className="text-gray-500" data-testid="no-slots">
              {t('booking.noSlots')}
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2" data-testid="slot-list">
              {Array.from(new Map(slots.map((s) => [s.slot_start, s])).values()).map((slot) => (
                <button
                  key={slot.slot_start}
                  type="button"
                  data-testid={`slot-${slot.slot_start}`}
                  onClick={() => {
                    setSelectedSlot(slot)
                    setStep(4)
                  }}
                  className="rounded border border-gray-300 px-2 py-2 text-sm"
                >
                  {formatTime(slot.slot_start, salon.timezone)}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => setStep(2)} className="mt-4 text-sm text-gray-500">
            {t('common.back')}
          </button>
        </section>
      )}

      {step === 4 && selectedSlot && service && (
        <section>
          <h2 className="mb-3 font-medium">{t('booking.step4Title')}</h2>
          <p className="mb-3 text-sm text-gray-600">
            {service.name} — {formatTime(selectedSlot.slot_start, salon.timezone)}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleConfirm()
            }}
            className="flex flex-col gap-3"
          >
            <label className="flex flex-col gap-1 text-sm">
              {t('booking.name')}
              <input
                required
                data-testid="client-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {t('booking.phone')}
              <input
                required
                type="tel"
                data-testid="client-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded border border-gray-300 px-3 py-2"
              />
            </label>
            {/* Honeypot: hidden from real visitors, off-screen rather than display:none
                so basic bots that only check visibility still fill it in. */}
            <label
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
              tabIndex={-1}
            >
              Website
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              data-testid="confirm-booking"
              disabled={submitting}
              className="mt-2 rounded bg-[var(--salon-primary)] px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              {submitting ? t('common.loading') : t('booking.confirmBooking')}
            </button>
          </form>
          <button type="button" onClick={() => setStep(3)} className="mt-4 text-sm text-gray-500">
            {t('common.back')}
          </button>
        </section>
      )}
    </main>
  )
}
