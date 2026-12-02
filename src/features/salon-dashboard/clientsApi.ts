import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Client = Database['public']['Tables']['clients']['Row']
export type AppointmentStatus = Database['public']['Enums']['appointment_status']

export interface ClientAppointment {
  id: string
  starts_at: string
  status: AppointmentStatus
  service_name: string
  total_price_da: number
  staff_name: string
}

export async function listClients(salonId: string, search: string): Promise<Client[]> {
  let query = supabase.from('clients').select('*').eq('salon_id', salonId).order('name')
  if (search.trim()) {
    query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`)
  }
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function updateClientNotes(clientId: string, notes: string): Promise<void> {
  const { error } = await supabase.from('clients').update({ notes }).eq('id', clientId)
  if (error) throw error
}

export async function deleteClient(clientId: string): Promise<void> {
  const { error } = await supabase.from('clients').delete().eq('id', clientId)
  if (error) throw error
}

export async function listClientAppointments(clientId: string): Promise<ClientAppointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id, starts_at, status, extra_service_ids, services(name, price_da), staff(display_name)',
    )
    .eq('client_id', clientId)
    .order('starts_at', { ascending: false })
  if (error) throw error

  const extraIds = Array.from(new Set(data.flatMap((r) => r.extra_service_ids ?? [])))
  let extraServices: Record<string, { name: string; price_da: number }> = {}
  if (extraIds.length > 0) {
    const { data: extraData, error: extraError } = await supabase
      .from('services')
      .select('id, name, price_da')
      .in('id', extraIds)
    if (extraError) throw extraError
    extraServices = Object.fromEntries(extraData.map((s) => [s.id, s]))
  }

  return data.map((row) => {
    const primary = row.services as unknown as { name: string; price_da: number } | null
    const extras = (row.extra_service_ids ?? [])
      .map((id) => extraServices[id])
      .filter((s): s is { name: string; price_da: number } => Boolean(s))
    const all = primary ? [primary, ...extras] : extras
    return {
      id: row.id,
      starts_at: row.starts_at,
      status: row.status,
      service_name: all.length > 0 ? all.map((s) => s.name).join(' + ') : '—',
      total_price_da: all.reduce((sum, s) => sum + s.price_da, 0),
      staff_name: (row.staff as unknown as { display_name: string } | null)?.display_name ?? '—',
    }
  })
}
