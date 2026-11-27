import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { getErrorMessage } from '../../lib/errors'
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

  if (!salon) return <p className="text-gray-500">{t('common.loading')}</p>

  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-xl font-semibold">{t('dashboard.settings')}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Nom du salon
          <input
            value={salon.name}
            onChange={(e) => setSalon({ ...salon, name: e.target.value })}
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Couleur principale
          <input
            type="color"
            value={salon.primary_color}
            onChange={(e) => setSalon({ ...salon, primary_color: e.target.value })}
            className="h-10 w-20 rounded border border-gray-300"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Adresse
          <input
            value={salon.address ?? ''}
            onChange={(e) => setSalon({ ...salon, address: e.target.value })}
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Téléphone
          <input
            value={salon.phone ?? ''}
            onChange={(e) => setSalon({ ...salon, phone: e.target.value })}
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Délai minimum de réservation (minutes)
          <input
            type="number"
            min={0}
            value={salon.min_booking_notice_minutes}
            onChange={(e) =>
              setSalon({ ...salon, min_booking_notice_minutes: Number(e.target.value) })
            }
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Fenêtre d&apos;annulation (heures)
          <input
            type="number"
            min={0}
            value={salon.cancellation_window_hours}
            onChange={(e) =>
              setSalon({ ...salon, cancellation_window_hours: Number(e.target.value) })
            }
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Mode de confirmation
          <select
            value={salon.confirmation_mode}
            onChange={(e) =>
              setSalon({ ...salon, confirmation_mode: e.target.value as ConfirmationMode })
            }
            className="rounded border border-gray-300 px-3 py-2"
          >
            <option value="automatic">Automatique</option>
            <option value="manual">Manuelle</option>
          </select>
        </label>

        <h2 className="mt-2 font-medium">Horaires d&apos;ouverture</h2>
        <table className="text-sm">
          <tbody>
            {days.map((day, index) => (
              <tr key={day.weekday}>
                <td className="pe-3 py-1">{WEEKDAYS[day.weekday]}</td>
                <td className="pe-3 py-1">
                  <label className="flex items-center gap-1">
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
                    />
                    Ouvert
                  </label>
                </td>
                {!day.closed && (
                  <>
                    <td className="pe-2 py-1">
                      <input
                        type="time"
                        value={day.open}
                        onChange={(e) =>
                          setDays((prev) =>
                            prev.map((d, i) => (i === index ? { ...d, open: e.target.value } : d)),
                          )
                        }
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                    </td>
                    <td className="py-1">
                      <input
                        type="time"
                        value={day.close}
                        onChange={(e) =>
                          setDays((prev) =>
                            prev.map((d, i) => (i === index ? { ...d, close: e.target.value } : d)),
                          )
                        }
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && <p className="text-sm text-green-600">Enregistré.</p>}
        <button
          type="submit"
          disabled={saving}
          className="mt-2 rounded bg-salon-primary px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {t('common.save')}
        </button>
      </form>

      <MessageTemplatesEditor salonId={salonId} />
    </div>
  )
}
