import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { CheckIcon } from '../../components/Icons'
import { getErrorMessage } from '../../lib/errors'
import { uploadSalonLogo } from '../../lib/logoUpload'
import type { Database } from '../../types/database'
import { MessageTemplatesEditor } from './MessageTemplatesEditor'
import {
  getSalon,
  listOpeningHours,
  updateSalonSettings,
  upsertOpeningHour,
  type OpeningHours,
  type Salon,
} from './settingsApi'
import { useSalon } from './useSalon'

const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

type ConfirmationMode = Database['public']['Enums']['confirmation_mode']
type SalonType = Database['public']['Enums']['salon_type']

const AVAILABLE_SALON_TYPES: SalonType[] = ['femmes']

const SALON_TYPE_LABEL: Record<SalonType, string> = {
  femmes: 'Femmes',
  hommes: 'Hommes',
  mixte: 'Mixte',
  barbier: 'Barbier',
}

interface DayRow {
  weekday: number
  closed: boolean
  open: string
  close: string
}

function toDayRows(hours: OpeningHours[]): DayRow[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const found = hours.find((h) => h.weekday === weekday)
    return {
      weekday,
      closed: found?.is_closed ?? true,
      open: found?.open_time?.slice(0, 5) ?? '09:00',
      close: found?.close_time?.slice(0, 5) ?? '18:00',
    }
  })
}

export function SettingsPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [salon, setSalon] = useState<Salon | null>(null)
  const [days, setDays] = useState<DayRow[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [logoUploading, setLogoUploading] = useState(false)

  async function handleLogoChange(file: File | null) {
    if (!file || !salon) return
    setLogoUploading(true)
    setError(null)
    try {
      const logoUrl = await uploadSalonLogo(salonId, file)
      setSalon({ ...salon, logo_url: logoUrl })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLogoUploading(false)
    }
  }

  useEffect(() => {
    async function load() {
      const [salonData, hours] = await Promise.all([getSalon(salonId), listOpeningHours(salonId)])
      setSalon(salonData)
      setDays(toDayRows(hours))
    }
    void load()
  }, [salonId])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!salon) return
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await updateSalonSettings(salonId, {
        name: salon.name,
        primary_color: salon.primary_color,
        address: salon.address,
        phone: salon.phone,
        min_booking_notice_minutes: salon.min_booking_notice_minutes,
        cancellation_window_hours: salon.cancellation_window_hours,
        confirmation_mode: salon.confirmation_mode,
        salon_type: salon.salon_type,
      })
      await Promise.all(
        days.map((d) => upsertOpeningHour(salonId, d.weekday, d.closed, d.open, d.close)),
      )
      setSaved(true)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!salon) {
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
    <div className="max-w-3xl space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          {t('dashboard.settings')}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Coordonnées, logo, horaires d’ouverture et paramètres de réservation
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/40 space-y-5 sm:p-7"
      >
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
          <span>Logo du salon</span>
          <div className="flex items-center gap-3">
            {salon.logo_url ? (
              <img
                src={salon.logo_url}
                alt="Logo du salon"
                className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-200"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-[10px] text-slate-400">
                Aucun logo
              </div>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={logoUploading}
              onChange={(e) => void handleLogoChange(e.target.files?.[0] ?? null)}
              className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-violet-700 hover:file:bg-violet-100 disabled:opacity-50"
            />
            {logoUploading && <span className="text-xs text-slate-400">Envoi…</span>}
          </div>
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Nom du salon</span>
            <input
              value={salon.name}
              onChange={(e) => setSalon({ ...salon, name: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Couleur principale de marque</span>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={salon.primary_color}
                onChange={(e) => setSalon({ ...salon, primary_color: e.target.value })}
                className="h-9 w-14 cursor-pointer rounded-lg border border-slate-200 p-0.5"
              />
              <span className="font-mono text-xs text-slate-600 uppercase font-semibold">
                {salon.primary_color}
              </span>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Adresse</span>
            <input
              value={salon.address ?? ''}
              onChange={(e) => setSalon({ ...salon, address: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Téléphone</span>
            <input
              value={salon.phone ?? ''}
              onChange={(e) => setSalon({ ...salon, phone: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Type de salon</span>
            <select
              value={salon.salon_type}
              onChange={(e) => setSalon({ ...salon, salon_type: e.target.value as SalonType })}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            >
              {AVAILABLE_SALON_TYPES.map((type) => (
                <option key={type} value={type}>
                  {SALON_TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Délai min. réservation (min)</span>
            <input
              type="number"
              min={0}
              value={salon.min_booking_notice_minutes}
              onChange={(e) =>
                setSalon({ ...salon, min_booking_notice_minutes: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Fenêtre d&apos;annulation (heures)</span>
            <input
              type="number"
              min={0}
              value={salon.cancellation_window_hours}
              onChange={(e) =>
                setSalon({ ...salon, cancellation_window_hours: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
            <span>Mode de confirmation</span>
            <select
              value={salon.confirmation_mode}
              onChange={(e) =>
                setSalon({ ...salon, confirmation_mode: e.target.value as ConfirmationMode })
              }
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
            >
              <option value="automatic">Automatique</option>
              <option value="manual">Manuelle</option>
            </select>
          </label>
        </div>

        {/* Opening Hours */}
        <div className="border-t border-slate-100 pt-4">
          <h2 className="text-xs font-bold text-slate-900 mb-3">
            Horaires d&apos;ouverture du salon
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <tbody>
                {days.map((day, index) => (
                  <tr key={day.weekday} className="border-b border-slate-100 last:border-none">
                    <td className="w-28 py-2 font-semibold text-slate-700">
                      {WEEKDAYS[day.weekday]}
                    </td>
                    <td className="w-28 py-2">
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
                          {!day.closed ? 'Ouvert' : 'Fermé'}
                        </span>
                      </label>
                    </td>
                    {!day.closed ? (
                      <td className="py-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            value={day.open}
                            onChange={(e) =>
                              setDays((prev) =>
                                prev.map((d, i) =>
                                  i === index ? { ...d, open: e.target.value } : d,
                                ),
                              )
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                          <span className="text-slate-400">à</span>
                          <input
                            type="time"
                            value={day.close}
                            onChange={(e) =>
                              setDays((prev) =>
                                prev.map((d, i) =>
                                  i === index ? { ...d, close: e.target.value } : d,
                                ),
                              )
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                        </div>
                      </td>
                    ) : (
                      <td className="py-2 text-slate-400 italic">Fermé toute la journée</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 font-semibold">
            <CheckIcon className="h-4 w-4" />
            <span>Paramètres enregistrés avec succès !</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-500/20 hover:bg-violet-700 transition disabled:opacity-50"
        >
          {saving ? 'Enregistrement…' : t('common.save')}
        </button>
      </form>

      <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/40 sm:p-7">
        <MessageTemplatesEditor salonId={salonId} />
      </div>
    </div>
  )
}
