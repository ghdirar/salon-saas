import { useEffect, useState } from 'react'

import {
  listMessageTemplates,
  upsertMessageTemplate,
  defaultTemplateFor,
  type MessageEvent,
} from './messageTemplatesApi'

const EVENTS: MessageEvent[] = ['reminder', 'confirmation']
const LANGUAGES = ['fr', 'ar']

const EVENT_LABEL: Record<MessageEvent, string> = {
  reminder: 'Rappel',
  confirmation: 'Confirmation',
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
    <div className="mt-8 max-w-xl">
      <h2 className="mb-2 font-medium">Modèles de messages WhatsApp</h2>
      <p className="mb-3 text-xs text-gray-500">
        Variables disponibles : {'{{client_name}}'}, {'{{salon_name}}'}, {'{{date}}'}, {'{{time}}'}
      </p>
      {EVENTS.map((event) => (
        <div key={event} className="mb-4">
          <h3 className="mb-1 text-sm font-medium">{EVENT_LABEL[event]}</h3>
          {LANGUAGES.map((language) => (
            <div key={language} className="mb-2 flex items-start gap-2">
              <span className="mt-2 w-8 text-xs uppercase text-gray-500">{language}</span>
              <textarea
                value={bodies[key(event, language)] ?? ''}
                onChange={(e) =>
                  setBodies((prev) => ({ ...prev, [key(event, language)]: e.target.value }))
                }
                rows={2}
                className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
              />
              <button
                type="button"
                onClick={() => void save(event, language)}
                className="mt-1 rounded border border-gray-300 px-2 py-1 text-xs"
              >
                {saved === key(event, language) ? 'Enregistré ✓' : 'Enregistrer'}
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
