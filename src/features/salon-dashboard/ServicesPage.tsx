import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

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
      setError(err instanceof Error ? err.message : String(err))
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
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function toggleActive(service: Service) {
    await updateService(service.id, { active: !service.active })
    await reload()
  }

  if (loading) return <p className="text-gray-500">{t('common.loading')}</p>

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">{t('dashboard.services')}</h1>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <table className="mb-6 w-full border-collapse text-sm" data-testid="services-table">
        <thead>
          <tr className="border-b">
            <th className="p-2 text-start">Nom</th>
            <th className="p-2 text-start">Catégorie</th>
            <th className="p-2 text-start">Prix (DA)</th>
            <th className="p-2 text-start">Durée (min)</th>
            <th className="p-2 text-start">Actif</th>
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr key={service.id} className="border-b">
              <td className="p-2">{service.name}</td>
              <td className="p-2">{service.category ?? '—'}</td>
              <td className="p-2">{service.price_da}</td>
              <td className="p-2">{service.duration_minutes}</td>
              <td className="p-2">
                <button
                  type="button"
                  onClick={() => void toggleActive(service)}
                  className="rounded border border-gray-300 px-2 py-1 text-xs"
                >
                  {service.active ? 'Désactiver' : 'Activer'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form onSubmit={handleCreate} className="flex max-w-lg flex-col gap-3">
        <h2 className="font-medium">Nouveau service</h2>
        <label className="flex flex-col gap-1 text-sm">
          Nom
          <input
            required
            data-testid="new-service-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Catégorie
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2"
          />
        </label>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Prix (DA)
            <input
              type="number"
              min={0}
              required
              value={priceDa}
              onChange={(e) => setPriceDa(Number(e.target.value))}
              className="rounded border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Durée (min)
            <input
              type="number"
              min={5}
              step={5}
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="rounded border border-gray-300 px-3 py-2"
            />
          </label>
        </div>
        <button
          type="submit"
          data-testid="new-service-submit"
          className="mt-1 rounded bg-salon-primary px-4 py-2 font-medium text-white"
        >
          {t('common.save')}
        </button>
      </form>
    </div>
  )
}
