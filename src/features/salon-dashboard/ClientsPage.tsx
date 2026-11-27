import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { buildWhatsAppLink } from '../../lib/whatsapp'
import {
  listClientAppointments,
  listClients,
  updateClientNotes,
  type Client,
  type ClientAppointment,
} from './clientsApi'
import { useSalon } from './useSalon'

const STATUS_LABEL: Record<string, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  completed: 'Terminé',
  cancelled: 'Annulé',
  no_show: 'Absence',
}

export function ClientsPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<ClientAppointment[]>([])
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)

  async function reload() {
    setClients(await listClients(salonId, search))
    setLoading(false)
  }

  useEffect(() => {
    void reload()
  }, [salonId, search])

  const selected = clients.find((c) => c.id === selectedId) ?? null

  useEffect(() => {
    if (!selected) return
    setNotes(selected.notes ?? '')
    void listClientAppointments(selected.id).then(setHistory)
  }, [selected?.id])

  async function saveNotes() {
    if (!selected) return
    await updateClientNotes(selected.id, notes)
    await reload()
  }

  if (loading) return <p className="text-gray-500">{t('common.loading')}</p>

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">{t('dashboard.clients')}</h1>
      <input
        placeholder="Rechercher par nom ou téléphone…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 w-full max-w-sm rounded border border-gray-300 px-3 py-2 text-sm"
      />

      <div className="grid gap-4 md:grid-cols-2">
        <ul className="divide-y rounded border border-gray-200">
          {clients.map((client) => (
            <li key={client.id}>
              <button
                type="button"
                onClick={() => setSelectedId(client.id)}
                className={`flex w-full items-center justify-between px-3 py-2 text-start text-sm ${
                  selectedId === client.id ? 'bg-salon-primary/10' : ''
                }`}
              >
                <span>
                  {client.name} — {client.phone}
                </span>
                {client.no_show_count > 0 && (
                  <span className="text-xs text-red-600">{client.no_show_count} absence(s)</span>
                )}
              </button>
            </li>
          ))}
          {clients.length === 0 && <li className="p-3 text-sm text-gray-500">Aucun client.</li>}
        </ul>

        {selected && (
          <div className="rounded border border-gray-200 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-medium">{selected.name}</h2>
              <a
                href={buildWhatsAppLink(selected.phone, `Bonjour ${selected.name},`)}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-green-700 underline"
              >
                {t('dashboard.remindByWhatsApp')}
              </a>
            </div>
            <p className="text-sm text-gray-500">{selected.phone}</p>
            <p className="text-sm text-gray-500">
              {selected.no_show_count} absence(s) enregistrée(s)
            </p>

            <label className="mt-3 flex flex-col gap-1 text-sm">
              Notes
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => void saveNotes()}
                rows={3}
                className="rounded border border-gray-300 px-3 py-2"
              />
            </label>

            <h3 className="mt-4 mb-2 text-sm font-medium">Historique</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {history.map((appt) => (
                <li key={appt.id} className="flex justify-between border-b py-1">
                  <span>
                    {new Date(appt.starts_at).toLocaleString('fr-FR')} — {appt.service_name} (
                    {appt.staff_name})
                  </span>
                  <span className="text-gray-500">{STATUS_LABEL[appt.status] ?? appt.status}</span>
                </li>
              ))}
              {history.length === 0 && <li className="text-gray-500">Aucun rendez-vous.</li>}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
