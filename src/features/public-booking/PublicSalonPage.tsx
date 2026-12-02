import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import {
  CalendarIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CopyIcon,
  MapPinIcon,
  PhoneIcon,
  ScissorsIcon,
  ShieldCheckIcon,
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

const WEEKDAYS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function addDaysIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(iso),
  )
}

function formatReadableDate(isoDate: string, lang: string): string {
  const parsed = new Date(`${isoDate}T12:00:00`)
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(parsed)
}

export function PublicSalonPage() {
  const { t, i18n } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const isRtl = i18n.language === 'ar'

  const [salon, setSalon] = useState<PublicSalon | null | undefined>(undefined)
  const [step, setStep] = useState<Step>(1)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [serviceIds, setServiceIds] = useState<string[]>([])
  const [staffId, setStaffId] = useState<string | null>(null) // null = "peu importe"
  const [todayWeekday] = useState(() => new Date().getDay())
  const [date, setDate] = useState(todayIsoDate)
  const [slots, setSlots] = useState<AvailableSlot[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [confirmation, setConfirmation] = useState<{
    status: string
    cancelToken: string
    totalPriceDa: number
  } | null>(null)

  useEffect(() => {
    if (!slug) return
    getPublicSalon(slug)
      .then(setSalon)
      .catch(() => setSalon(null))
  }, [slug])

  const selectedServices = useMemo<PublicService[]>(
    () => salon?.services.filter((s) => serviceIds.includes(s.id)) ?? [],
    [salon, serviceIds],
  )
  const totalPriceDa = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.price_da, 0),
    [selectedServices],
  )
  const totalDurationMinutes = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.duration_minutes, 0),
    [selectedServices],
  )
  const serviceNames = useMemo(
    () => selectedServices.map((s) => s.name).join(' + '),
    [selectedServices],
  )

  function toggleService(id: string) {
    setServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const categories = useMemo(() => {
    if (!salon) return []
    const unique = new Set<string>()
    for (const s of salon.services) {
      if (s.category) unique.add(s.category)
    }
    return Array.from(unique)
  }, [salon])

  const filteredServices = useMemo(() => {
    if (!salon) return []
    if (selectedCategory === 'all') return salon.services
    return salon.services.filter((s) => s.category === selectedCategory)
  }, [salon, selectedCategory])

  const selectedStaffMember = useMemo(
    () => salon?.staff.find((s) => s.id === staffId) ?? null,
    [salon, staffId],
  )

  const eligibleStaff = useMemo(
    () => salon?.staff.filter((s) => serviceIds.every((id) => s.service_ids.includes(id))) ?? [],
    [salon, serviceIds],
  )

  const uniqueSlots = useMemo(
    () => Array.from(new Map(slots.map((s) => [s.slot_start, s])).values()),
    [slots],
  )

  useEffect(() => {
    if (step !== 3 || !salon || serviceIds.length === 0) return
    setSlotsLoading(true)
    setSelectedSlot(null)
    getAvailableSlots({
      salonId: salon.id,
      serviceIds,
      date,
      staffId: staffId ?? undefined,
    })
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [step, salon, serviceIds, staffId, date])

  if (salon === undefined) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50">
        <div className="pointer-events-none absolute -top-32 start-1/3 h-80 w-80 rounded-full bg-violet-300/25 blur-3xl animate-pulse-glow" />
        <div className="pointer-events-none absolute -bottom-32 end-1/3 h-80 w-80 rounded-full bg-pink-300/25 blur-3xl animate-pulse-glow" />
        <div className="glass-card flex flex-col items-center gap-3 rounded-3xl px-8 py-7 shadow-lg animate-scale-in">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-violet-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  if (salon === null) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4">
        <div className="glass-card max-w-md rounded-3xl p-8 text-center shadow-xl animate-fade-in-up">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <ScissorsIcon className="h-7 w-7" />
          </div>
          <p className="text-lg font-bold text-slate-900">{t('booking.notFound')}</p>
          <a
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            {isRtl ? 'العودة إلى الرئيسية' : 'Retour à l’accueil'}
          </a>
        </div>
      </main>
    )
  }

  const primaryColor = salon.primary_color || '#7c3aed'
  const style = { '--salon-primary': primaryColor } as React.CSSProperties
  const todayHours = salon.opening_hours.find((h) => h.weekday === todayWeekday)
  const isTodayOpen = Boolean(todayHours && !todayHours.is_closed)

  async function handleConfirm() {
    if (!slug || serviceIds.length === 0 || !selectedSlot) return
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
        serviceIds,
        date,
        slotStart: selectedSlot.slot_start,
        clientName: name,
        clientPhone: phone,
        staffId: staffId ?? undefined,
        honeypot,
      })
      setConfirmation({
        status: result.status,
        cancelToken: result.cancel_token,
        totalPriceDa: result.total_price_da,
      })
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
      <div
        className="relative min-h-screen overflow-hidden bg-slate-50 px-4 py-12 selection:bg-[var(--salon-primary)] selection:text-white"
        style={style}
      >
        <div
          className="animate-blob-drift pointer-events-none absolute -top-32 start-1/4 -z-0 h-96 w-96 rounded-full blur-[110px] opacity-30"
          style={{ backgroundColor: primaryColor }}
        />
        <div className="animate-float-slow pointer-events-none absolute -bottom-32 end-1/4 -z-0 h-96 w-96 rounded-full bg-emerald-400/20 blur-[110px]" />

        <main
          className="relative z-10 mx-auto max-w-lg animate-fade-in-up"
          data-testid="booking-confirmed"
        >
          <div className="glass-card overflow-hidden rounded-3xl shadow-2xl shadow-slate-300/40">
            {/* Top celebratory banner */}
            <div
              className={`px-6 py-8 text-center text-white ${
                confirmation.status === 'confirmed'
                  ? 'bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600'
                  : 'bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600'
              }`}
            >
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md ring-1 ring-white/30 animate-subtle-bounce">
                {confirmation.status === 'confirmed' ? (
                  <CheckCircle2Icon className="h-9 w-9 text-white" />
                ) : (
                  <ClockIcon className="h-9 w-9 text-white" />
                )}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                {confirmation.status === 'confirmed'
                  ? t('booking.confirmedTitle')
                  : t('booking.pendingTitle')}
              </h1>
              <p className="mt-1.5 text-sm text-emerald-50">
                {confirmation.status === 'confirmed'
                  ? t('booking.confirmedMessage')
                  : t('booking.pendingMessage')}
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              {/* Appointment Ticket Recap */}
              <div className="relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-3.5">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {salon.name}
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-slate-900">{serviceNames}</div>
                  </div>
                  <span
                    className="rounded-xl px-3 py-1.5 text-sm font-extrabold"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--salon-primary) 12%, white)',
                      color: primaryColor,
                    }}
                  >
                    {confirmation.totalPriceDa} DA
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 text-xs text-slate-600 sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                    <CalendarIcon className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                    <span className="font-semibold capitalize text-slate-800">
                      {formatReadableDate(date, i18n.language)}
                    </span>
                  </div>
                  {selectedSlot && (
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                      <ClockIcon className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                      <span className="font-bold text-slate-900">
                        {formatTime(selectedSlot.slot_start, salon.timezone)}
                        {` · ${totalDurationMinutes} ${t('booking.minutes')}`}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:col-span-2">
                    <UserIcon className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                    <span className="font-semibold text-slate-800">
                      {selectedStaffMember
                        ? selectedStaffMember.display_name
                        : t('booking.anyStaff')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Manage Booking Link Card */}
              <div
                className="rounded-2xl border p-4 text-start"
                style={{
                  borderColor: 'color-mix(in srgb, var(--salon-primary) 25%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--salon-primary) 6%, white)',
                }}
              >
                <p className="text-xs font-bold text-slate-800">
                  {t('booking.manageBookingLinkHint')}
                </p>
                <Link
                  to={`/b/${confirmation.cancelToken}`}
                  data-testid="manage-link"
                  className="mt-2 block break-all rounded-lg bg-white/80 px-3 py-2 text-xs font-mono underline transition hover:bg-white"
                  style={{ color: primaryColor }}
                >
                  {manageUrl}
                </Link>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyManageLink(confirmation.cancelToken)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                  >
                    {copiedLink ? (
                      <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <CopyIcon className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedLink
                        ? isRtl
                          ? 'تم النسخ!'
                          : 'Lien copié !'
                        : isRtl
                          ? 'نسخ الرابط'
                          : 'Copier le lien'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (!salon.booking_enabled) {
    return (
      <div
        className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4"
        style={style}
      >
        <main className="glass-card max-w-md rounded-3xl p-8 text-center shadow-xl animate-fade-in-up">
          <div
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
            style={{ backgroundColor: primaryColor }}
          >
            <ScissorsIcon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{salon.name}</h1>
          <p className="mt-3 text-sm text-slate-600">{t('booking.unavailable')}</p>
        </main>
      </div>
    )
  }

  const stepsMeta = [
    { s: 1 as Step, label: isRtl ? 'الخدمة' : 'Prestation' },
    { s: 2 as Step, label: isRtl ? 'المصففة' : 'Coiffeuse' },
    { s: 3 as Step, label: isRtl ? 'الموعد' : 'Créneau' },
    { s: 4 as Step, label: isRtl ? 'التأكيد' : 'Confirmation' },
  ]

  const progressPercent = ((step - 1) / 3) * 100

  return (
    <div
      className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 selection:bg-[var(--salon-primary)] selection:text-white"
      style={style}
    >
      {/* Dynamic Full-Page Animated Background Orbs */}
      <div
        className="animate-blob-drift pointer-events-none fixed -top-40 start-[-60px] -z-0 h-[460px] w-[460px] rounded-full opacity-20 blur-[120px]"
        style={{ backgroundColor: primaryColor }}
        aria-hidden="true"
      />
      <div
        className="animate-float-slow pointer-events-none fixed top-1/3 end-[-80px] -z-0 h-[420px] w-[420px] rounded-full bg-pink-400/20 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="animate-pulse-glow pointer-events-none fixed -bottom-36 start-1/3 -z-0 h-[380px] w-[380px] rounded-full bg-violet-400/15 blur-[110px]"
        aria-hidden="true"
      />

      {/* Sticky Glass Top Bar */}
      <header className="glass-header sticky top-0 z-30 border-b border-slate-200/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            {salon.logo_url ? (
              <img
                src={salon.logo_url}
                alt={salon.name}
                className="h-8 w-8 rounded-xl object-cover shadow-xs"
              />
            ) : (
              <div
                className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs"
                style={{ backgroundColor: primaryColor }}
              >
                <ScissorsIcon className="h-4 w-4" />
              </div>
            )}
            <span className="text-sm font-bold tracking-tight text-slate-900">{salon.name}</span>
            <span className="hidden rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-bold text-pink-700 sm:inline-flex">
              {isRtl ? 'نساء فقط 🌸' : '100% Femmes 🌸'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {salon.phone && (
              <a
                href={`tel:${salon.phone}`}
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white sm:inline-flex"
              >
                <PhoneIcon className="h-3.5 w-3.5" style={{ color: primaryColor }} />
                <span>{salon.phone}</span>
              </a>
            )}
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Luxury Salon Hero Banner */}
        <section className="glass-card relative mb-8 overflow-hidden rounded-3xl p-6 shadow-xl shadow-slate-200/50 sm:p-8 animate-fade-in-up">
          {/* Decorative tinted banner wave */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-25"
            style={{
              background: `linear-gradient(120deg, ${primaryColor}, #ec4899 65%, transparent)`,
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {salon.logo_url ? (
                <img
                  src={salon.logo_url}
                  alt={salon.name}
                  className="h-16 w-16 rounded-2xl object-cover shadow-lg ring-4 ring-white transition-transform duration-300 hover:scale-105 sm:h-20 sm:w-20"
                />
              ) : (
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg ring-4 ring-white transition-transform duration-300 hover:scale-105 sm:h-20 sm:w-20"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, color-mix(in srgb, ${primaryColor} 75%, #ec4899))`,
                  }}
                >
                  <ScissorsIcon className="h-8 w-8 sm:h-9 sm:w-9" />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    {salon.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-pink-100/90 px-2.5 py-0.5 text-[11px] font-bold text-pink-700 ring-1 ring-pink-200">
                    {isRtl ? 'نساء فقط 🌸' : '100% Femmes 🌸'}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                      isTodayOpen
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isTodayOpen ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                    {isTodayOpen && todayHours?.open_time && todayHours?.close_time
                      ? isRtl
                        ? `مفتوح اليوم · ${todayHours.open_time.slice(0, 5)} – ${todayHours.close_time.slice(0, 5)}`
                        : `Ouvert aujourd’hui · ${todayHours.open_time.slice(0, 5)} – ${todayHours.close_time.slice(0, 5)}`
                      : isRtl
                        ? 'مغلق اليوم'
                        : 'Fermé aujourd’hui'}
                  </span>

                  {salon.address && (
                    <span className="inline-flex items-center gap-1">
                      <MapPinIcon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{salon.address}</span>
                    </span>
                  )}

                  {salon.phone && (
                    <a
                      href={`tel:${salon.phone}`}
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <PhoneIcon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{salon.phone}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="hidden text-end sm:block">
              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs">
                <SparklesIcon className="h-4 w-4" style={{ color: primaryColor }} />
                <span>{isRtl ? 'حجز فوري أونلاين' : 'Réservation en ligne 24h/24'}</span>
              </div>
            </div>
          </div>

          {/* Animated Stepper Progress Track */}
          <div className="relative mt-7 border-t border-slate-200/70 pt-6">
            <div className="relative mx-auto max-w-2xl">
              {/* Background Track */}
              <div
                className="absolute top-4 start-6 end-6 h-1 rounded-full bg-slate-200/80"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundColor: primaryColor,
                  }}
                />
              </div>

              <div className="relative grid grid-cols-4 gap-2">
                {stepsMeta.map((item) => {
                  const isCurrent = step === item.s
                  const isPassed = step > item.s
                  const canJumpBack = isPassed
                  return (
                    <button
                      key={item.s}
                      type="button"
                      disabled={!canJumpBack}
                      onClick={() => {
                        if (canJumpBack) setStep(item.s)
                      }}
                      className={`group flex flex-col items-center gap-1.5 text-center ${
                        canJumpBack ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <div
                        className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                          isCurrent
                            ? 'scale-110 text-white shadow-md'
                            : isPassed
                              ? 'bg-emerald-500 text-white shadow-xs group-hover:scale-105'
                              : 'border border-slate-200 bg-white text-slate-400'
                        }`}
                        style={
                          isCurrent
                            ? {
                                backgroundColor: primaryColor,
                                boxShadow: `0 0 0 4px color-mix(in srgb, ${primaryColor} 22%, transparent)`,
                              }
                            : undefined
                        }
                      >
                        {isPassed ? <CheckIcon className="h-4 w-4" /> : item.s}
                      </div>
                      <span
                        className={`text-[11px] transition-colors ${
                          isCurrent
                            ? 'font-bold text-slate-900'
                            : isPassed
                              ? 'font-semibold text-emerald-700'
                              : 'font-medium text-slate-400'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Content Grid */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Left / Main Booking Flow */}
          <div className="lg:col-span-8">
            <div className="glass-card rounded-3xl p-5 shadow-xl shadow-slate-200/50 sm:p-7">
              {/* STEP 1: Services */}
              {step === 1 && (
                <section key="step-1" className="animate-fade-in-up">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                        {t('booking.step1Title')}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {isRtl
                          ? 'اختاري الخدمة المطلوبة للمتابعة'
                          : 'Sélectionnez la prestation de votre choix'}
                      </p>
                    </div>
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--salon-primary) 12%, white)',
                        color: primaryColor,
                      }}
                    >
                      {filteredServices.length}{' '}
                      {isRtl ? 'خدمات' : filteredServices.length > 1 ? 'prestations' : 'prestation'}
                    </span>
                  </div>

                  {/* Category Filter Pills */}
                  {categories.length > 1 && (
                    <div className="mb-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          selectedCategory === 'all'
                            ? 'text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                        style={
                          selectedCategory === 'all' ? { backgroundColor: primaryColor } : undefined
                        }
                      >
                        {isRtl ? 'الكل' : 'Toutes'}
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            selectedCategory === cat
                              ? 'text-white shadow-sm'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                          style={
                            selectedCategory === cat ? { backgroundColor: primaryColor } : undefined
                          }
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}

                  <p className="mb-3 text-xs font-semibold text-slate-500">
                    {isRtl
                      ? 'يمكنك اختيار عدة خدمات معاً'
                      : 'Vous pouvez sélectionner plusieurs prestations'}
                  </p>

                  <ul className="flex flex-col gap-3">
                    {filteredServices.map((s, idx) => {
                      const isSelected = serviceIds.includes(s.id)
                      return (
                        <li
                          key={s.id}
                          className="animate-card-in"
                          style={{ animationDelay: `${Math.min(idx * 55, 350)}ms` }}
                        >
                          <button
                            type="button"
                            data-testid={`service-${s.id}`}
                            onClick={() => toggleService(s.id)}
                            className={`card-hover group flex w-full items-center justify-between rounded-2xl border bg-white/95 p-4 text-start shadow-2xs transition ${
                              isSelected ? 'border-2' : 'border-slate-200/80 hover:border-slate-300'
                            }`}
                            style={isSelected ? { borderColor: primaryColor } : undefined}
                          >
                            <div className="flex items-center gap-3.5">
                              <div
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                                  isSelected ? 'text-white' : 'border-slate-300 bg-white'
                                }`}
                                style={
                                  isSelected
                                    ? { backgroundColor: primaryColor, borderColor: primaryColor }
                                    : undefined
                                }
                              >
                                {isSelected && <CheckIcon className="h-4 w-4" />}
                              </div>
                              <div
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-105"
                                style={{
                                  backgroundColor:
                                    'color-mix(in srgb, var(--salon-primary) 12%, white)',
                                  color: primaryColor,
                                }}
                              >
                                <ScissorsIcon className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="text-sm font-bold text-slate-900 sm:text-base">
                                  {s.name}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                  {s.category && (
                                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                      {s.category}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1">
                                    <ClockIcon className="h-3 w-3 text-slate-400" />
                                    {s.duration_minutes} {t('booking.minutes')}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-base font-extrabold text-slate-900">
                              {s.price_da}{' '}
                              <span className="text-xs font-semibold text-slate-500">DA</span>
                            </div>
                          </button>
                        </li>
                      )
                    })}
                  </ul>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
                    <div className="text-xs text-slate-600">
                      {serviceIds.length > 0 ? (
                        <>
                          <span className="font-bold text-slate-900">{totalPriceDa} DA</span>
                          <span className="text-slate-400">
                            {' '}
                            · {totalDurationMinutes} {t('booking.minutes')}
                          </span>
                        </>
                      ) : isRtl ? (
                        'لم يتم اختيار أي خدمة بعد'
                      ) : (
                        'Aucune prestation sélectionnée'
                      )}
                    </div>
                    <button
                      type="button"
                      data-testid="services-continue"
                      disabled={serviceIds.length === 0}
                      onClick={() => {
                        setStaffId(null)
                        setStep(2)
                      }}
                      style={{ backgroundColor: primaryColor }}
                      className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-40"
                    >
                      <span>{isRtl ? 'متابعة' : 'Continuer'}</span>
                      <ChevronRightIcon className="h-3.5 w-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </section>
              )}

              {/* STEP 2: Staff */}
              {step === 2 && (
                <section key="step-2" className="animate-fade-in-up">
                  <div className="mb-5">
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {t('booking.step2Title')}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {isRtl
                        ? 'اختاري مصففتكِ المفضلة أو أول متاحة'
                        : 'Choisissez votre coiffeuse ou esthéticienne habituelle'}
                    </p>
                  </div>

                  <ul className="grid gap-3 sm:grid-cols-2">
                    <li className="animate-card-in sm:col-span-2">
                      <button
                        type="button"
                        data-testid="staff-any"
                        onClick={() => {
                          setStaffId(null)
                          setStep(3)
                        }}
                        className="card-hover group flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-start shadow-2xs"
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-transform group-hover:scale-105"
                            style={{
                              background: `linear-gradient(135deg, ${primaryColor}, #ec4899)`,
                            }}
                          >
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
                        <ChevronRightIcon className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 rtl:rotate-180" />
                      </button>
                    </li>

                    {eligibleStaff.map((s, idx) => (
                      <li
                        key={s.id}
                        className="animate-card-in"
                        style={{ animationDelay: `${Math.min((idx + 1) * 60, 350)}ms` }}
                      >
                        <button
                          type="button"
                          data-testid={`staff-${s.id}`}
                          onClick={() => {
                            setStaffId(s.id)
                            setStep(3)
                          }}
                          className="card-hover group flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-start shadow-2xs"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold transition-transform group-hover:scale-105"
                              style={{
                                backgroundColor:
                                  'color-mix(in srgb, var(--salon-primary) 12%, white)',
                                color: primaryColor,
                              }}
                            >
                              {s.display_name[0]?.toUpperCase() ?? 'S'}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-slate-900">
                                {s.display_name}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {isRtl ? 'مصففة محترفة' : 'Coiffeuse'}
                              </div>
                            </div>
                          </div>
                          <ChevronRightIcon className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 rtl:rotate-180" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ChevronLeftIcon className="h-3.5 w-3.5 rtl:rotate-180" />
                    <span>{t('common.back')}</span>
                  </button>
                </section>
              )}

              {/* STEP 3: Date & Slots */}
              {step === 3 && (
                <section key="step-3" className="animate-fade-in-up">
                  <div className="mb-5">
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {t('booking.step3Title')}
                    </h2>
                    {selectedServices.length > 0 && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {serviceNames} · {totalDurationMinutes} {t('booking.minutes')}
                      </p>
                    )}
                  </div>

                  {/* Quick Date Chips + Date Input */}
                  <div className="mb-5 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: isRtl ? 'اليوم' : 'Aujourd’hui', iso: todayIsoDate() },
                        { label: isRtl ? 'غداً' : 'Demain', iso: addDaysIso(1) },
                        { label: isRtl ? 'بعد غد' : 'Dans 2 jours', iso: addDaysIso(2) },
                      ].map((quick) => {
                        const active = date === quick.iso
                        return (
                          <button
                            key={quick.iso}
                            type="button"
                            onClick={() => setDate(quick.iso)}
                            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                              active
                                ? 'text-white shadow-sm'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                            style={active ? { backgroundColor: primaryColor } : undefined}
                          >
                            {quick.label}
                          </button>
                        )
                      })}
                    </div>

                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                      <span>{t('booking.selectDate')}</span>
                      <input
                        type="date"
                        data-testid="date-input"
                        value={date}
                        min={todayIsoDate()}
                        onChange={(e) => setDate(e.target.value)}
                        className="salon-ring-focus rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition"
                      />
                    </label>
                  </div>

                  {slotsLoading ? (
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <div key={idx} className="h-11 animate-pulse rounded-xl bg-slate-200/70" />
                      ))}
                    </div>
                  ) : uniqueSlots.length === 0 ? (
                    <div
                      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-8 text-center animate-scale-in"
                      data-testid="no-slots"
                    >
                      <ClockIcon className="mx-auto mb-2 h-9 w-9 text-slate-400" />
                      <p className="text-sm font-bold text-slate-700">{t('booking.noSlots')}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {isRtl ? 'يرجى اختيار تاريخ آخر' : 'Veuillez sélectionner un autre jour.'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="mb-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-600">
                          {isRtl ? 'الأوقات المتوفرة' : 'Créneaux disponibles'}
                        </span>
                        <span className="text-slate-400 capitalize">
                          {formatReadableDate(date, i18n.language)}
                        </span>
                      </div>
                      <div
                        className="grid grid-cols-3 gap-2.5 sm:grid-cols-4"
                        data-testid="slot-list"
                      >
                        {uniqueSlots.map((slot, idx) => (
                          <button
                            key={slot.slot_start}
                            type="button"
                            data-testid={`slot-${slot.slot_start}`}
                            onClick={() => {
                              setSelectedSlot(slot)
                              setStep(4)
                            }}
                            style={{ animationDelay: `${Math.min(idx * 25, 300)}ms` }}
                            className="animate-card-in group flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-800 shadow-2xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                          >
                            <ClockIcon
                              className="h-3.5 w-3.5 text-slate-400 transition group-hover:scale-110"
                              style={{ color: primaryColor }}
                            />
                            <span>{formatTime(slot.slot_start, salon.timezone)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ChevronLeftIcon className="h-3.5 w-3.5 rtl:rotate-180" />
                    <span>{t('common.back')}</span>
                  </button>
                </section>
              )}

              {/* STEP 4: Client Details */}
              {step === 4 && selectedSlot && selectedServices.length > 0 && (
                <section key="step-4" className="animate-fade-in-up">
                  <div className="mb-5">
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {t('booking.step4Title')}
                    </h2>
                    <div
                      className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--salon-primary) 10%, white)',
                        color: primaryColor,
                      }}
                    >
                      <ScissorsIcon className="h-3.5 w-3.5" />
                      <span>{serviceNames}</span>
                      <span>·</span>
                      <CalendarIcon className="h-3.5 w-3.5" />
                      <span className="capitalize">{formatReadableDate(date, i18n.language)}</span>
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
                    className="flex flex-col gap-4"
                  >
                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                      <span>{t('booking.name')}</span>
                      <div className="relative flex items-center">
                        <div className="pointer-events-none absolute start-3.5 text-slate-400">
                          <UserIcon className="h-4 w-4" />
                        </div>
                        <input
                          required
                          data-testid="client-name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={isRtl ? 'الاسم الكامل' : 'Votre nom complet'}
                          className="salon-ring-focus w-full rounded-xl border border-slate-200 bg-white py-3 ps-10 pe-3.5 text-sm text-slate-900 shadow-2xs transition"
                        />
                      </div>
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
                      <span>{t('booking.phone')}</span>
                      <div className="relative flex items-center">
                        <div className="pointer-events-none absolute start-3.5 text-slate-400">
                          <PhoneIcon className="h-4 w-4" />
                        </div>
                        <input
                          required
                          type="tel"
                          data-testid="client-phone"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="05 XX XX XX XX"
                          className="salon-ring-focus w-full rounded-xl border border-slate-200 bg-white py-3 ps-10 pe-3.5 text-sm text-slate-900 shadow-2xs transition"
                        />
                      </div>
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
                      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 animate-scale-in">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      data-testid="confirm-booking"
                      disabled={submitting}
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor}, color-mix(in srgb, ${primaryColor} 78%, #ec4899))`,
                      }}
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white shadow-lg transition hover:scale-[1.01] hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span>{t('common.loading')}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2Icon className="h-4 w-4" />
                          <span>{t('booking.confirmBooking')}</span>
                        </>
                      )}
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ChevronLeftIcon className="h-3.5 w-3.5 rtl:rotate-180" />
                    <span>{t('common.back')}</span>
                  </button>
                </section>
              )}
            </div>
          </div>

          {/* Right Sticky Summary & Salon Info Sidebar */}
          <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-20">
            {/* Live Booking Recap Card */}
            <div className="glass-card rounded-3xl p-5 shadow-lg shadow-slate-200/40 animate-fade-in-up">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {isRtl ? 'ملخص الحجز' : 'Votre rendez-vous'}
                </h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                  {step}/4
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                {/* Service Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor:
                          selectedServices.length > 0
                            ? 'color-mix(in srgb, var(--salon-primary) 14%, white)'
                            : '#f1f5f9',
                        color: selectedServices.length > 0 ? primaryColor : '#94a3b8',
                      }}
                    >
                      <ScissorsIcon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {isRtl
                          ? 'الخدمة'
                          : selectedServices.length > 1
                            ? 'Prestations'
                            : 'Prestation'}
                      </div>
                      <div className="font-bold text-slate-800">
                        {selectedServices.length > 0
                          ? serviceNames
                          : isRtl
                            ? 'لم يتم الاختيار'
                            : 'À sélectionner'}
                      </div>
                      {selectedServices.length > 0 && (
                        <div className="text-[11px] text-slate-500">
                          {totalDurationMinutes} {t('booking.minutes')}
                        </div>
                      )}
                    </div>
                  </div>
                  {selectedServices.length > 0 && (
                    <span className="font-extrabold text-slate-900">{totalPriceDa} DA</span>
                  )}
                </div>

                {/* Staff Row */}
                <div className="flex items-start gap-2.5 border-t border-slate-100 pt-3">
                  <div
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor:
                        step >= 2
                          ? 'color-mix(in srgb, var(--salon-primary) 14%, white)'
                          : '#f1f5f9',
                      color: step >= 2 ? primaryColor : '#94a3b8',
                    }}
                  >
                    <UserIcon className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {isRtl ? 'المصففة' : 'Coiffeuse'}
                    </div>
                    <div className="font-bold text-slate-800">
                      {step < 2
                        ? isRtl
                          ? 'الخطوة التالية'
                          : 'À choisir'
                        : selectedStaffMember
                          ? selectedStaffMember.display_name
                          : t('booking.anyStaff')}
                    </div>
                  </div>
                </div>

                {/* Date & Slot Row */}
                <div className="flex items-start gap-2.5 border-t border-slate-100 pt-3">
                  <div
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: selectedSlot
                        ? 'color-mix(in srgb, var(--salon-primary) 14%, white)'
                        : '#f1f5f9',
                      color: selectedSlot ? primaryColor : '#94a3b8',
                    }}
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {isRtl ? 'التاريخ والوقت' : 'Date & heure'}
                    </div>
                    <div className="font-bold text-slate-800">
                      {selectedSlot ? (
                        <span className="capitalize">
                          {formatReadableDate(date, i18n.language)} ·{' '}
                          {formatTime(selectedSlot.slot_start, salon.timezone)}
                        </span>
                      ) : isRtl ? (
                        'لم يحدد بعد'
                      ) : (
                        'À définir'
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Trust badges */}
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    {isRtl
                      ? 'تأكيد فوري وخصوصية تامة للزبونات'
                      : 'Salon 100% femmes · Intimité préservée'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <SparklesIcon className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                  <span>
                    {isRtl
                      ? 'إمكانية تعديل أو إلغاء الموعد بسهولة'
                      : 'Modification ou annulation facile en ligne'}
                  </span>
                </div>
              </div>
            </div>

            {/* Opening Hours Card */}
            {salon.opening_hours.length > 0 && (
              <div className="glass-card rounded-3xl p-5 shadow-lg shadow-slate-200/40 animate-fade-in-up">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <ClockIcon className="h-4 w-4" style={{ color: primaryColor }} />
                  <span>{isRtl ? 'أوقات العمل' : 'Horaires d’ouverture'}</span>
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {Array.from({ length: 7 }, (_, wd) => {
                    const row = salon.opening_hours.find((h) => h.weekday === wd)
                    const isToday = wd === todayWeekday
                    const dayName = isRtl ? WEEKDAYS_AR[wd] : WEEKDAYS_FR[wd]
                    return (
                      <li
                        key={wd}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                          isToday ? 'bg-slate-100/90 font-bold text-slate-900' : 'text-slate-600'
                        }`}
                      >
                        <span>{dayName}</span>
                        <span>
                          {row && !row.is_closed && row.open_time && row.close_time
                            ? `${row.open_time.slice(0, 5)} – ${row.close_time.slice(0, 5)}`
                            : isRtl
                              ? 'مغلق'
                              : 'Fermé'}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
