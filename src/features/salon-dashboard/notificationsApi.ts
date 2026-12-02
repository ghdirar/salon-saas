import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Notification = Database['public']['Tables']['notifications']['Row']

export async function listNotifications(salonId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('salon_id', salonId)
    .order('created_at', { ascending: false })
    .limit(30)
  if (error) throw error
  return data
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  if (error) throw error
}

export async function markAllNotificationsRead(salonId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('salon_id', salonId)
    .eq('is_read', false)
  if (error) throw error
}

export function subscribeToNotifications(
  salonId: string,
  onInsert: (notification: Notification) => void,
): () => void {
  const channel = supabase
    .channel(`notifications:${salonId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `salon_id=eq.${salonId}`,
      },
      (payload) => onInsert(payload.new as Notification),
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
