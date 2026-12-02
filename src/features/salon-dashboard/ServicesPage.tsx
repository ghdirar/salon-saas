import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { PlusIcon } from '../../components/Icons'
import { getErrorMessage } from '../../lib/errors'
import { createService, listServices, updateService, type Service } from './servicesApi'
import { useSalon } from './useSalon'

export function ServicesPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [priceDa, setPriceDa] = useState(1000)
  const [durationMinutes, setDurationMinutes] = useState(30)

  async function reload() {
    try {
      setServices(await listServices(salonId))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
  }, [salonId])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await createService({
        salon_id: salonId,
        name,
        category: category || null,
        price_da: priceDa,
        duration_minutes: durationMinutes,
      })
      setName('')
      setCategory('')
      setPriceDa(1000)
      setDurationMinutes(30)
      await reload()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function toggleActive(service: Service) {
    await updateService(service.id, { active: !service.active })
    await reload()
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t('dashboard.services')}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Configurez votre carte de prestations et tarifs
          </p>
        </div>
        <span className="glass-card rounded-2xl px-3.5 py-2 text-xs font-bold text-violet-700 shadow-2xs">
          {services.length} prestations
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-scale-in">
          {error}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Services Table Card */}
        <div className="glass-card overflow-hidden rounded-3xl shadow-xl shadow-slate-200/40 lg:col-span-8">
          <table className="w-full border-collapse text-xs" data-testid="services-table">
            <thead>
              <tr className="border-b border-slate-200/80 bg-white/70 text-slate-500">
                <th className="p-3.5 text-start font-bold">Prestation</th>
                <th className="p-3.5 text-start font-bold">Catégorie</th>
                <th className="p-3.5 text-start font-bold">Prix</th>
                <th className="p-3.5 text-start font-bold">Durée</th>
                <th className="p-3.5 text-end font-bold">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((service, idx) => (
                <tr
                  key={service.id}
                  className="animate-card-in transition hover:bg-violet-50/40"
                  style={{ animationDelay: `${Math.min(idx * 35, 300)}ms` }}
                >
                  <td className="p-3.5 font-bold text-slate-900">{service.name}</td>
                  <td className="p-3.5 text-slate-500">
                    {service.category ? (
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                        {service.category}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-3.5 font-extrabold text-slate-900">{service.price_da} DA</td>
                  <td className="p-3.5 text-slate-600">{service.duration_minutes} min</td>
                  <td className="p-3.5 text-end">
                    <button
                      type="button"
                      onClick={() => void toggleActive(service)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        service.active
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {service.active ? 'Actif' : 'Désactivé'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Service Card */}
        <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/40 lg:col-span-4">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
              <PlusIcon className="h-4 w-4" />
            </div>
            <span>Nouvelle prestation</span>
          </h2>
          <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Nom du service</span>
              <input
                required
                data-testid="new-service-name"
                placeholder="Ex. Brushing & Soin Kératine"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
              <span>Catégorie (optionnel)</span>
              <input
                placeholder="Ex. Coiffage, Couleur, Soin"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Prix (DA)</span>
                <input
                  type="number"
                  required
                  min={0}
                  value={priceDa}
                  onChange={(e) => setPriceDa(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Durée (min)</span>
                <input
                  type="number"
                  required
                  min={5}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
                />
              </label>
            </div>

            <button
              type="submit"
              data-testid="new-service-submit"
              className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-violet-500/20 transition hover:from-violet-700 hover:to-indigo-700"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Enregistrer la prestation</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
