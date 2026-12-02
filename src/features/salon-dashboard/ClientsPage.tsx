import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  MessageSquareIcon,
  PhoneIcon,
  SearchIcon,
  SparklesIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
} from '../../components/Icons'
import { buildWhatsAppLink } from '../../lib/whatsapp'
import {
  deleteClient,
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

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  no_show: 'bg-slate-200 text-slate-700 border-slate-300',
}

const AVATAR_GRADIENTS = [
  'from-violet-500 to-indigo-600',
  'from-pink-500 to-rose-500',
  'from-amber-500 to-orange-500',
  'from-emerald-500 to-teal-600',
  'from-cyan-500 to-blue-600',
]

export function ClientsPage() {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.language === 'ar'
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<ClientAppointment[]>([])
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [notesSaved, setNotesSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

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
    setNotesSaved(false)
    void listClientAppointments(selected.id).then(setHistory)
  }, [selected?.id])

  async function saveNotes() {
    if (!selected) return
    setSavingNotes(true)
    setNotesSaved(false)
    try {
      await updateClientNotes(selected.id, notes)
      await reload()
      setNotesSaved(true)
      setTimeout(() => setNotesSaved(false), 2500)
    } finally {
      setSavingNotes(false)
    }
  }

  async function handleConfirmDeleteClient() {
    if (!selected) return
    await deleteClient(selected.id)
    setSelectedId(null)
    await reload()
  }

  const noShowClientsCount = useMemo(
    () => clients.filter((c) => c.no_show_count > 0).length,
    [clients],
  )

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <div className="glass-card flex flex-col items-center gap-3 rounded-3xl px-8 py-7 shadow-md animate-scale-in">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-violet-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header & KPI Badges */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t('dashboard.clients')}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {isRtl
              ? 'ملفات الزبونات، سجل الزيارات والملاحظات المخصصة'
              : 'Fichier clientes, historique des visites et notes personnalisées'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="glass-card inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs">
            <UsersIcon className="h-4 w-4 text-violet-600" />
            <span>
              {clients.length} {isRtl ? 'زبونة' : clients.length > 1 ? 'clientes' : 'cliente'}
            </span>
          </div>
          {noShowClientsCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-bold text-rose-700 shadow-2xs">
              <AlertCircleIcon className="h-4 w-4" />
              <span>
                {noShowClientsCount} {isRtl ? 'غيابات' : 'avec absence(s)'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Modern Search Bar */}
      <div className="glass-card flex flex-col gap-3 rounded-2xl p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex flex-1 items-center">
          <div className="pointer-events-none absolute start-3.5 text-slate-400">
            <SearchIcon className="h-4 w-4" />
          </div>
          <input
            placeholder={
              isRtl
                ? 'ابحثي بالاسم أو رقم الهاتف…'
                : 'Rechercher une cliente par nom ou numéro de téléphone…'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200/80 bg-white py-2.5 ps-10 pe-8 text-xs font-medium text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute end-3 text-xs font-bold text-slate-400 hover:text-slate-700"
              title="Effacer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 2-Column Interactive Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Client Cards List */}
        <div className="glass-card overflow-hidden rounded-3xl shadow-lg shadow-slate-200/40 lg:col-span-5">
          <div className="border-b border-slate-100 bg-white/60 px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isRtl ? 'قائمة الزبونات' : 'Répertoire clientes'}
          </div>
          <ul className="max-h-[560px] divide-y divide-slate-100/80 overflow-y-auto p-2 space-y-1">
            {clients.map((client, idx) => {
              const isSelected = selectedId === client.id
              const gradient = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length]
              return (
                <li
                  key={client.id}
                  className="animate-card-in"
                  style={{ animationDelay: `${Math.min(idx * 35, 300)}ms` }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(client.id)}
                    className={`group flex w-full items-center justify-between rounded-2xl p-3 text-start text-xs transition-all duration-200 ${
                      isSelected
                        ? 'bg-gradient-to-r from-violet-600/10 via-purple-500/10 to-pink-500/5 ring-1 ring-violet-300 shadow-xs'
                        : 'hover:bg-white hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-sm font-extrabold text-white shadow-xs transition-transform group-hover:scale-105`}
                      >
                        {client.name[0]?.toUpperCase() ?? 'C'}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">
                          {client.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-slate-500">
                          <PhoneIcon className="h-3 w-3 text-slate-400" />
                          <span>{client.phone}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {client.no_show_count > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          <AlertCircleIcon className="h-3 w-3" />
                          <span>{client.no_show_count}</span>
                        </span>
                      )}
                      {client.notes && (
                        <span
                          className="h-2 w-2 rounded-full bg-violet-500"
                          title="Contient des notes"
                        />
                      )}
                    </div>
                  </button>
                </li>
              )
            })}
            {clients.length === 0 && (
              <li className="p-10 text-center">
                <UserIcon className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                <p className="text-xs font-semibold text-slate-500">
                  {isRtl ? 'لم يتم العثور على أي زبونة.' : 'Aucune cliente trouvée.'}
                </p>
              </li>
            )}
          </ul>
        </div>

        {/* Right: Selected Client Profile & History */}
        <div className="lg:col-span-7">
          {selected ? (
            <div
              key={selected.id}
              className="glass-card overflow-hidden rounded-3xl shadow-xl shadow-slate-200/50 animate-scale-in"
            >
              {/* Profile Hero Banner */}
              <div className="relative border-b border-slate-100 bg-gradient-to-r from-violet-600/10 via-purple-500/10 to-pink-500/10 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-xl font-extrabold text-white shadow-md ring-4 ring-white">
                      {selected.name[0]?.toUpperCase() ?? 'C'}
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900">{selected.name}</h2>
                      <a
                        href={`tel:${selected.phone}`}
                        className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-600 hover:text-violet-700"
                      >
                        <PhoneIcon className="h-3.5 w-3.5 text-violet-600" />
                        <span>{selected.phone}</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsAppLink(selected.phone, `Bonjour ${selected.name},`)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition hover:-translate-y-0.5 hover:bg-emerald-700"
                    >
                      <MessageSquareIcon className="h-4 w-4" />
                      <span>{isRtl ? 'تواصل عبر واتساب' : 'Contacter sur WhatsApp'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs font-bold text-rose-600 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      <span>{isRtl ? 'حذف' : 'Supprimer'}</span>
                    </button>
                  </div>
                </div>

                {/* Mini Stats Row */}
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-white/80 p-3 shadow-2xs backdrop-blur-xs">
                    <div className="text-[11px] font-medium text-slate-400">
                      {isRtl ? 'إجمالي الزيارات' : 'Visites'}
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                      {history.length}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/80 p-3 shadow-2xs backdrop-blur-xs">
                    <div className="text-[11px] font-medium text-slate-400">
                      {isRtl ? 'آخر موعد' : 'Dernière visite'}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-slate-800 truncate">
                      {history[0]
                        ? new Date(history[0].starts_at).toLocaleDateString('fr-FR')
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/80 p-3 shadow-2xs backdrop-blur-xs">
                    <div className="text-[11px] font-medium text-slate-400">
                      {isRtl ? 'الغيابات' : 'Absences'}
                    </div>
                    <div
                      className={`mt-0.5 text-lg font-extrabold ${
                        selected.no_show_count > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {selected.no_show_count}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6 p-6">
                {/* Notes Section */}
                <div>
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-800">
                    <span>
                      {isRtl
                        ? 'ملاحظات خاصة (صبغة، تفضيلات…)'
                        : 'Notes personnalisées (formule couleur, préférences…)'}
                    </span>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        isRtl
                          ? 'أضيفي ملاحظات حول العناية أو الصبغة المفضلة…'
                          : 'Habitudes, formule de coloration, allergies, préférences…'
                      }
                      rows={3}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                    />
                  </label>
                  <div className="mt-2.5 flex items-center gap-3">
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={() => void saveNotes()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-violet-500/20 transition hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50"
                    >
                      {savingNotes
                        ? t('common.loading')
                        : isRtl
                          ? 'حفظ الملاحظات'
                          : 'Sauvegarder les notes'}
                    </button>
                    {notesSaved && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 animate-scale-in">
                        <CheckIcon className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'تم الحفظ' : 'Notes enregistrées !'}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* History Timeline */}
                <div className="border-t border-slate-100 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      <CalendarIcon className="h-4 w-4 text-violet-600" />
                      <span>{isRtl ? 'سجل المواعيد' : 'Historique des visites'}</span>
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {history.length} RDV
                    </span>
                  </div>

                  <div className="max-h-60 space-y-2 overflow-y-auto pe-1">
                    {history.map((h, idx) => (
                      <div
                        key={h.id}
                        className="animate-card-in flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-3 text-xs shadow-2xs"
                        style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <ClockIcon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{h.service_name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {new Date(h.starts_at).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}{' '}
                              · {h.staff_name}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              STATUS_BADGE[h.status] ??
                              'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {STATUS_LABEL[h.status] ?? h.status}
                          </span>
                          <span className="text-[11px] font-bold text-slate-700">
                            {h.total_price_da} DA
                          </span>
                        </div>
                      </div>
                    ))}
                    {history.length === 0 && (
                      <div className="rounded-2xl bg-slate-50/80 py-6 text-center text-xs text-slate-400">
                        {isRtl ? 'لا توجد زيارات مسجلة.' : 'Aucun rendez-vous enregistré.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card flex min-h-[380px] flex-col items-center justify-center rounded-3xl p-8 text-center shadow-lg shadow-slate-200/40 animate-fade-in-up">
              <div className="animate-float mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-pink-100 text-violet-600 shadow-sm">
                <SparklesIcon className="h-8 w-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800">
                {isRtl ? 'اختاري زبونة من القائمة' : 'Sélectionnez une cliente'}
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
                {isRtl
                  ? 'اضغطي على أي اسم على اليمين لعرض سجل الزيارات، إرسال رسالة واتساب، أو حفظ ملاحظات خاصة.'
                  : 'Cliquez sur une cliente dans le répertoire pour consulter son historique, ses notes techniques ou lui écrire sur WhatsApp.'}
              </p>
              {clients[0] && (
                <button
                  type="button"
                  onClick={() => setSelectedId(clients[0]?.id ?? null)}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                >
                  <UserIcon className="h-3.5 w-3.5" />
                  <span>
                    {isRtl ? `عرض ملف ${clients[0].name}` : `Ouvrir la fiche de ${clients[0].name}`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {confirmDeleteOpen && selected && (
        <ConfirmDeleteModal
          dir={isRtl ? 'rtl' : 'ltr'}
          title={isRtl ? 'حذف ملف الزبونة' : 'Supprimer la fiche cliente'}
          subtitle={
            isRtl ? 'هذا الإجراء نهائي ولا يمكن التراجع عنه' : 'Cette action est irréversible'
          }
          description={
            isRtl
              ? `هل أنتِ متأكدة من حذف ملف "${selected.name}" نهائياً؟ سيتم أيضاً حذف جميع مواعيدها المسجلة.`
              : `Êtes-vous sûre de vouloir supprimer définitivement la fiche de "${selected.name}" ? Son historique de rendez-vous sera également supprimé.`
          }
          confirmLabel={isRtl ? 'حذف نهائياً' : 'Supprimer définitivement'}
          cancelLabel={isRtl ? 'إلغاء' : 'Annuler'}
          deletingLabel={isRtl ? 'جاري الحذف…' : 'Suppression…'}
          onClose={() => setConfirmDeleteOpen(false)}
          onConfirm={handleConfirmDeleteClient}
          details={
            <div className="flex items-center justify-between rounded-2xl border border-rose-100 bg-rose-50/40 p-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 text-sm font-extrabold text-white shadow-xs">
                  {selected.name[0]?.toUpperCase() ?? 'C'}
                </div>
                <div>
                  <div className="font-bold text-slate-900">{selected.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-slate-500">
                    <PhoneIcon className="h-3 w-3 text-slate-400" />
                    <span>{selected.phone}</span>
                  </div>
                </div>
              </div>
              <span className="rounded-full border border-rose-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                {history.length} {isRtl ? 'مواعيد' : 'RDV'}
              </span>
            </div>
          }
        />
      )}
    </div>
  )
}
