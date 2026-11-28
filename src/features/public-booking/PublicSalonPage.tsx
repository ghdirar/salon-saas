import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import {
  CalendarIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronLeftIcon,
  ClockIcon,
  CopyIcon,
  ScissorsIcon,
  SparklesIcon,
  UserIcon,
} from '../../components/Icons'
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
  const { t, i18n } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const isRtl = i18n.language === 'ar'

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
  const [copiedLink, setCopiedLink] = useState(false)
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

  const selectedStaffMember = useMemo(
    () => salon?.staff.find((s) => s.id === staffId) ?? null,
    [salon, staffId],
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
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-violet-600 border-t-transparent" />
          <p className="text-sm text-slate-500">{t('common.loading')}</p>
        </div>
      </div>
    )
  }
  if (salon === null) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <ScissorsIcon className="h-6 w-6" />
        </div>
        <p className="text-lg font-semibold text-slate-800">{t('booking.notFound')}</p>
        <a href="/" className="mt-4 inline-block text-sm text-violet-600 hover:underline">
          Retour à l'accueil
        </a>
      </main>
    )
  }

  const primaryColor = salon.primary_color || '#7c3aed'
  const style = { '--salon-primary': primaryColor } as React.CSSProperties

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

  function copyManageLink(token: string) {
    const url = `${window.location.origin}/b/${token}`
    void navigator.clipboard.writeText(url)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 3000)
  }

  // Confirmation screen
  if (confirmation) {
    const manageUrl = `${window.location.origin}/b/${confirmation.cancelToken}`
    return (
      <main
        className="mx-auto max-w-md px-4 py-12 animate-fade-in-up"
        style={style}
        data-testid="booking-confirmed"
      >
        <div className="glass-card overflow-hidden rounded-3xl p-6 sm:p-8 text-center shadow-xl shadow-slate-200/50">
          {/* Celebratory Checkmark Icon */}
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-md shadow-emerald-500/10 animate-scale-in">
            <CheckCircle2Icon className="h-10 w-10" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t('booking.confirmedTitle')}
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            {confirmation.status === 'confirmed'
              ? t('booking.confirmedMessage')
              : t('booking.pendingMessage')}
          </p>

          {/* Appointment Ticket Recap */}
          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-start">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {salon.name}
            </div>
            <div className="mt-1 text-base font-bold text-slate-900">{service?.name}</div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="h-3.5 w-3.5 text-violet-600" />
                {date}
              </span>
              {selectedSlot && (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <ClockIcon className="h-3.5 w-3.5 text-violet-600" />
                  {formatTime(selectedSlot.slot_start, salon.timezone)}
                </span>
              )}
              {selectedStaffMember && (
                <span className="inline-flex items-center gap-1">
                  <UserIcon className="h-3.5 w-3.5 text-violet-600" />
                  {selectedStaffMember.display_name}
                </span>
              )}
            </div>
          </div>

          {/* Manage Booking Link Card */}
          <div className="mt-6 rounded-2xl border border-violet-100 bg-violet-50/60 p-4 text-start">
            <p className="text-xs font-semibold text-violet-900">
              {t('booking.manageBookingLinkHint')}
            </p>
            <Link
              to={`/b/${confirmation.cancelToken}`}
              data-testid="manage-link"
              className="mt-2 block break-all text-xs font-mono text-violet-700 underline hover:text-violet-900"
            >
              {manageUrl}
            </Link>

            <button
              type="button"
              onClick={() => copyManageLink(confirmation.cancelToken)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-2xs hover:bg-violet-50"
            >
              {copiedLink ? (
                <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5" />
              )}
              <span>{copiedLink ? 'Lien copié !' : 'Copier le lien'}</span>
            </button>
          </div>
        </div>
      </main>
    )
  }

  if (!salon.booking_enabled) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center" style={style}>
        <div className="glass-card rounded-3xl p-8 shadow-lg">
          <h1 className="text-xl font-bold text-slate-900">{salon.name}</h1>
          <p className="mt-3 text-sm text-slate-600">{t('booking.unavailable')}</p>
        </div>
      </main>
    )
  }

  return (
    <div
      className="min-h-screen bg-slate-50 py-8 selection:bg-[var(--salon-primary)] selection:text-white"
      style={style}
    >
      <main className="mx-auto max-w-lg px-4">
        {/* Salon Branding Card Header */}
        <div className="glass-card mb-6 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {salon.logo_url ? (
                <img
                  src={salon.logo_url}
                  alt={salon.name}
                  className="h-11 w-11 rounded-2xl object-cover shadow-md"
                />
              ) : (
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
                  style={{ backgroundColor: primaryColor }}
                >
                  <ScissorsIcon className="h-5 w-5" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-slate-900 leading-tight">{salon.name}</h1>
                  <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                    {isRtl ? 'نساء فقط 🌸' : '100% Femmes 🌸'}
                  </span>
                </div>
                {salon.address && <p className="text-xs text-slate-500 mt-0.5">{salon.address}</p>}
              </div>
            </div>
            <LanguageSwitcher />
          </div>

          {/* Interactive Stepper Indicator */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="grid grid-cols-4 gap-2">
              {[
                { s: 1, label: isRtl ? 'الخدمة' : 'Service' },
                { s: 2, label: isRtl ? 'المصففة' : 'Coiffeuse' },
                { s: 3, label: isRtl ? 'الموعد' : 'Créneau' },
                { s: 4, label: isRtl ? 'التأكيد' : 'Infos' },
              ].map((item) => {
                const isCurrent = step === item.s
                const isPassed = step > item.s
                return (
                  <div key={item.s} className="flex flex-col items-center gap-1 text-center">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                        isCurrent
                          ? 'text-white shadow-sm ring-2 ring-violet-200'
                          : isPassed
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                      style={isCurrent ? { backgroundColor: primaryColor } : undefined}
                    >
                      {isPassed ? <CheckIcon className="h-3.5 w-3.5" /> : item.s}
                    </div>
                    <span
                      className={`text-[10px] font-medium hidden sm:inline ${
                        isCurrent ? 'font-bold text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Step Content Container */}
        <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/50">
          {/* STEP 1: Services */}
          {step === 1 && (
            <section className="animate-fade-in-up">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{t('booking.step1Title')}</h2>
                  <p className="text-xs text-slate-500">
                    {isRtl
                      ? 'اختر الخدمة المطلوبة للمتابعة'
                      : 'Sélectionnez la prestation souhaitée'}
                  </p>
                </div>
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                  {salon.services.length} services
                </span>
              </div>

              <ul className="flex flex-col gap-2.5">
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
                      className="group flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-start shadow-2xs transition hover:border-violet-300 hover:shadow-md hover:scale-[1.01]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-600 group-hover:text-white">
                          <ScissorsIcon className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{s.name}</div>
                          {s.category && <div className="text-xs text-slate-400">{s.category}</div>}
                        </div>
                      </div>

                      <div className="text-end">
                        <div className="text-sm font-bold text-slate-900">
                          {s.price_da}{' '}
                          <span className="text-xs font-normal text-slate-500">DA</span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {s.duration_minutes} {t('booking.minutes')}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* STEP 2: Staff */}
          {step === 2 && (
            <section className="animate-fade-in-up">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">{t('booking.step2Title')}</h2>
                <p className="text-xs text-slate-500">
                  {isRtl
                    ? 'اختاري مصففتكِ المفضلة أو أول متاحة'
                    : 'Choisissez votre coiffeuse ou esthéticienne habituelle'}
                </p>
              </div>

              <ul className="flex flex-col gap-2.5">
                <li>
                  <button
                    type="button"
                    data-testid="staff-any"
                    onClick={() => {
                      setStaffId(null)
                      setStep(3)
                    }}
                    className="group flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-start shadow-2xs transition hover:border-violet-300 hover:shadow-md hover:scale-[1.01]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-xs">
                        <SparklesIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {t('booking.anyStaff')}
                        </div>
                        <div className="text-xs text-slate-500">
                          {isRtl ? 'الخيار الأسرع للحجز' : 'Premier créneau disponible'}
                        </div>
                      </div>
                    </div>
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
                      className="group flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-start shadow-2xs transition hover:border-violet-300 hover:shadow-md hover:scale-[1.01]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-bold text-sm">
                          {s.display_name[0]?.toUpperCase() ?? 'S'}
                        </div>
                        <div className="text-sm font-semibold text-slate-900">{s.display_name}</div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-violet-600 transition"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
                <span>{t('common.back')}</span>
              </button>
            </section>
          )}

          {/* STEP 3: Date & Slots */}
          {step === 3 && (
            <section className="animate-fade-in-up">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">{t('booking.step3Title')}</h2>
                {service && (
                  <p className="text-xs text-slate-500">
                    {service.name} · {service.duration_minutes} min
                  </p>
                )}
              </div>

              <label className="mb-4 flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                <span>{t('booking.selectDate')}</span>
                <input
                  type="date"
                  data-testid="date-input"
                  value={date}
                  min={todayIsoDate()}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                />
              </label>

              {slotsLoading ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center gap-2">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
                  <p className="text-xs text-slate-500">{t('common.loading')}</p>
                </div>
              ) : slots.length === 0 ? (
                <div
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center"
                  data-testid="no-slots"
                >
                  <ClockIcon className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                  <p className="text-sm font-medium text-slate-600">{t('booking.noSlots')}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {isRtl ? 'يرجى اختيار تاريخ آخر' : 'Veuillez sélectionner un autre jour.'}
                  </p>
                </div>
              ) : (
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-2">
                    {isRtl ? 'الأوقات المتوفرة' : 'Créneaux disponibles'}
                  </div>
                  <div className="grid grid-cols-3 gap-2" data-testid="slot-list">
                    {Array.from(new Map(slots.map((s) => [s.slot_start, s])).values()).map(
                      (slot) => (
                        <button
                          key={slot.slot_start}
                          type="button"
                          data-testid={`slot-${slot.slot_start}`}
                          onClick={() => {
                            setSelectedSlot(slot)
                            setStep(4)
                          }}
                          className="group flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 px-2 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700 hover:scale-[1.02]"
                        >
                          <span>{formatTime(slot.slot_start, salon.timezone)}</span>
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setStep(2)}
                className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-violet-600 transition"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
                <span>{t('common.back')}</span>
              </button>
            </section>
          )}

          {/* STEP 4: Client Details */}
          {step === 4 && selectedSlot && service && (
            <section className="animate-fade-in-up">
              <div className="mb-4">
                <h2 className="text-base font-bold text-slate-900">{t('booking.step4Title')}</h2>
                <div className="mt-1 flex items-center gap-2 rounded-xl bg-violet-50 p-2.5 text-xs text-violet-900 font-medium">
                  <ScissorsIcon className="h-3.5 w-3.5" />
                  <span>{service.name}</span>
                  <span>·</span>
                  <ClockIcon className="h-3.5 w-3.5" />
                  <span>{formatTime(selectedSlot.slot_start, salon.timezone)}</span>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void handleConfirm()
                }}
                className="flex flex-col gap-3.5"
              >
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                  <span>{t('booking.name')}</span>
                  <input
                    required
                    data-testid="client-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Votre nom complet"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                  <span>{t('booking.phone')}</span>
                  <input
                    required
                    type="tel"
                    data-testid="client-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05 XX XX XX XX"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />
                </label>

                {/* Honeypot for bots */}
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

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="confirm-booking"
                  disabled={submitting}
                  style={{ backgroundColor: primaryColor }}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-md shadow-violet-500/25 transition hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>{t('common.loading')}</span>
                    </>
                  ) : (
                    <span>{t('booking.confirmBooking')}</span>
                  )}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-violet-600 transition"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
                <span>{t('common.back')}</span>
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
