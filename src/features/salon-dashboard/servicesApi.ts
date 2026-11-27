import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Service = Database['public']['Tables']['services']['Row']
export type ServiceInsert = Database['public']['Tables']['services']['Insert']

export async function listServices(salonId: string): Promise<Service[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('salon_id', salonId)
    .order('created_at')
  if (error) throw error
  return data
}

export async function createService(service: ServiceInsert): Promise<Service> {
  const { data, error } = await supabase.from('services').insert(service).select().single()
  if (error) throw error
  return data
}

export async function updateService(
  id: string,
  changes: Partial<Pick<Service, 'name' | 'category' | 'price_da' | 'duration_minutes' | 'active'>>,
): Promise<Service> {
  const { data, error } = await supabase
    .from('services')
    .update(changes)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}
