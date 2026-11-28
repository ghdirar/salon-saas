import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AlertCircleIcon, MessageSquareIcon } from '../../components/Icons'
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
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {t('dashboard.clients')}
        </h1>
        <p className="text-xs text-slate-500">
          Fichier clients, historique et notes personnalisées
        </p>
      </div>

      <input
        placeholder="Rechercher par nom ou numéro de téléphone…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
      />

      <div className="grid gap-6 md:grid-cols-2">
        {/* Client List */}
        <div className="glass-card overflow-hidden rounded-2xl shadow-xs">
          <ul className="divide-y divide-slate-100">
            {clients.map((client) => (
              <li key={client.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(client.id)}
                  className={`flex w-full items-center justify-between p-3.5 text-start text-xs transition ${
                    selectedId === client.id
                      ? 'bg-violet-50/80 font-semibold text-violet-900'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 font-bold">
                      {client.name[0]?.toUpperCase() ?? 'C'}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{client.name}</div>
                      <div className="text-slate-400 font-mono text-[11px]">{client.phone}</div>
                    </div>
                  </div>
                  {client.no_show_count > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      <AlertCircleIcon className="h-3 w-3" />
                      <span>{client.no_show_count} absence(s)</span>
                    </span>
                  )}
                </button>
              </li>
            ))}
            {clients.length === 0 && (
              <li className="p-8 text-center text-xs text-slate-400">Aucun client trouvé.</li>
            )}
          </ul>
        </div>

        {/* Selected Client Details */}
        {selected ? (
          <div className="glass-card rounded-2xl p-5 shadow-xs space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selected.name}</h2>
                <div className="text-xs text-slate-500 font-mono">{selected.phone}</div>
              </div>
              <a
                href={buildWhatsAppLink(selected.phone, `Bonjour ${selected.name},`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-2xs hover:bg-emerald-100 transition"
              >
                <MessageSquareIcon className="h-3.5 w-3.5 text-emerald-600" />
                <span>WhatsApp</span>
              </a>
            </div>

            <div>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Notes personnalisées</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Habitudes, formule de coloration, préférences…"
                  rows={3}
                  className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
                />
              </label>
              <button
                type="button"
                onClick={() => void saveNotes()}
                className="mt-2 rounded-lg bg-violet-600 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-700 transition"
              >
                Sauvegarder les notes
              </button>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-900 mb-2">Historique des visites</div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{h.service_name}</span>
                      <span className="text-slate-400 text-[11px] ms-2">
                        {new Date(h.starts_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium border border-slate-200">
                      {STATUS_LABEL[h.status] ?? h.status}
                    </span>
                  </div>
                ))}
                {history.length === 0 && (
                  <div className="text-xs text-slate-400 py-3 text-center">Aucun historique</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card flex min-h-[250px] items-center justify-center rounded-2xl p-6 text-center text-xs text-slate-400">
            Sélectionnez un client dans la liste pour voir sa fiche et ses notes.
          </div>
        )}
      </div>
    </div>
  )
}
