import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type MessageTemplate = Database['public']['Tables']['message_templates']['Row']
export type MessageEvent = Database['public']['Enums']['message_event']

const DEFAULT_TEMPLATES: Record<MessageEvent, string> = {
  reminder:
    'Bonjour {{client_name}}, rappel de votre rendez-vous chez {{salon_name}} le {{date}} à {{time}}.',
  confirmation: 'Votre rendez-vous chez {{salon_name}} le {{date}} à {{time}} est confirmé.',
}

export async function listMessageTemplates(salonId: string): Promise<MessageTemplate[]> {
  const { data, error } = await supabase
    .from('message_templates')
    .select('*')
    .eq('salon_id', salonId)
    .order('event')
    .order('language')
  if (error) throw error
  return data
}

export async function upsertMessageTemplate(
  salonId: string,
  event: MessageEvent,
  language: string,
  bodyTemplate: string,
): Promise<void> {
  const { error } = await supabase.from('message_templates').upsert(
    {
      salon_id: salonId,
      channel: 'whatsapp',
      event,
      language,
      body_template: bodyTemplate,
    },
    { onConflict: 'salon_id,channel,event,language' },
  )
  if (error) throw error
}

export function defaultTemplateFor(event: MessageEvent): string {
  return DEFAULT_TEMPLATES[event]
}
