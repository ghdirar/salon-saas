import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Client = Database['public']['Tables']['clients']['Row']
export type AppointmentStatus = Database['public']['Enums']['appointment_status']

export interface ClientAppointment {
  id: string
  starts_at: string
  status: AppointmentStatus
  service_name: string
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
    .select('id, starts_at, status, services(name), staff(display_name)')
    .eq('client_id', clientId)
    .order('starts_at', { ascending: false })
  if (error) throw error
  return data.map((row) => ({
    id: row.id,
    starts_at: row.starts_at,
    status: row.status,
    service_name: (row.services as unknown as { name: string } | null)?.name ?? '—',
    staff_name: (row.staff as unknown as { display_name: string } | null)?.display_name ?? '—',
  }))
}
