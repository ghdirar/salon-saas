import { useEffect, useState } from 'react'

import { CheckIcon, MessageSquareIcon } from '../../components/Icons'
import {
  defaultTemplateFor,
  listMessageTemplates,
  upsertMessageTemplate,
  type MessageEvent,
} from './messageTemplatesApi'

const EVENTS: MessageEvent[] = ['reminder', 'confirmation']
const LANGUAGES = ['fr', 'ar']

const EVENT_LABEL: Record<MessageEvent, string> = {
  reminder: 'Rappel de rendez-vous',
  confirmation: 'Confirmation de rendez-vous',
}

export function MessageTemplatesEditor({ salonId }: { salonId: string }) {
  const [bodies, setBodies] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)

  function key(event: MessageEvent, language: string): string {
    return `${event}:${language}`
  }

  useEffect(() => {
    void listMessageTemplates(salonId).then((templates) => {
      const next: Record<string, string> = {}
      for (const event of EVENTS) {
        for (const language of LANGUAGES) {
          const existing = templates.find((t) => t.event === event && t.language === language)
          next[key(event, language)] = existing?.body_template ?? defaultTemplateFor(event)
        }
      }
      setBodies(next)
    })
  }, [salonId])

  async function save(event: MessageEvent, language: string) {
    await upsertMessageTemplate(salonId, event, language, bodies[key(event, language)] ?? '')
    setSaved(key(event, language))
    setTimeout(() => setSaved(null), 2000)
  }

  return (
    <div className="space-y-4">
      <div className="border-b border-slate-100 pb-2">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <MessageSquareIcon className="h-4 w-4 text-emerald-600" />
          <span>Modèles de messages WhatsApp</span>
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Variables dynamiques disponibles :{' '}
          <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] text-violet-700">
            {'{{client_name}}'}
          </code>
          ,{' '}
          <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] text-violet-700">
            {'{{salon_name}}'}
          </code>
          ,{' '}
          <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] text-violet-700">
            {'{{date}}'}
          </code>
          ,{' '}
          <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] text-violet-700">
            {'{{time}}'}
          </code>
        </p>
      </div>

      <div className="space-y-6">
        {EVENTS.map((event) => (
          <div key={event} className="space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {EVENT_LABEL[event]}
            </h3>
            {LANGUAGES.map((language) => {
              const k = key(event, language)
              const isSaved = saved === k
              return (
                <div
                  key={language}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700 uppercase">
                      Langue : {language === 'fr' ? '🇫🇷 Français' : '🇩🇿 العربية'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void save(event, language)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        isSaved
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs'
                      }`}
                    >
                      {isSaved ? <CheckIcon className="h-3.5 w-3.5" /> : null}
                      <span>{isSaved ? 'Enregistré !' : 'Enregistrer'}</span>
                    </button>
                  </div>
                  <textarea
                    value={bodies[k] ?? ''}
                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                    onChange={(e) => setBodies((prev) => ({ ...prev, [k]: e.target.value }))}
                    rows={3}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 shadow-2xs focus:border-violet-500"
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
