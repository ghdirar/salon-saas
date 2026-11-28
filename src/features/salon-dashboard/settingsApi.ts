import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Salon = Database['public']['Tables']['salons']['Row']
export type OpeningHours = Database['public']['Tables']['salon_opening_hours']['Row']

export async function getSalon(salonId: string): Promise<Salon> {
  const { data, error } = await supabase.from('salons').select('*').eq('id', salonId).single()
  if (error) throw error
  return data
}

export async function updateSalonSettings(
  salonId: string,
  changes: Partial<
    Pick<
      Salon,
      | 'name'
      | 'primary_color'
      | 'address'
      | 'phone'
      | 'timezone'
      | 'min_booking_notice_minutes'
      | 'cancellation_window_hours'
      | 'confirmation_mode'
      | 'salon_type'
    >
  >,
): Promise<Salon> {
  const { data, error } = await supabase
    .from('salons')
    .update(changes)
    .eq('id', salonId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function listOpeningHours(salonId: string): Promise<OpeningHours[]> {
  const { data, error } = await supabase
    .from('salon_opening_hours')
    .select('*')
    .eq('salon_id', salonId)
    .order('weekday')
  if (error) throw error
  return data
}

export async function upsertOpeningHour(
  salonId: string,
  weekday: number,
  isClosed: boolean,
  openTime: string,
  closeTime: string,
): Promise<void> {
  const { error } = await supabase.from('salon_opening_hours').upsert(
    {
      salon_id: salonId,
      weekday,
      is_closed: isClosed,
      open_time: isClosed ? null : openTime,
      close_time: isClosed ? null : closeTime,
    },
    { onConflict: 'salon_id,weekday' },
  )
  if (error) throw error
}
