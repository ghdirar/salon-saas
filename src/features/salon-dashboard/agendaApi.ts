import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type AppointmentStatus = Database['public']['Enums']['appointment_status']

export interface AgendaAppointment {
  id: string
  starts_at: string
  ends_at: string
  status: AppointmentStatus
  staff_id: string
  staff_name: string
  service_name: string
  duration_minutes: number
  client_name: string
  client_phone: string
}

export async function listAllAppointments(salonId: string): Promise<AgendaAppointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id, starts_at, ends_at, status, staff_id, staff(display_name), services(name, duration_minutes), clients(name, phone)',
    )
    .eq('salon_id', salonId)
    .order('starts_at')
  if (error) throw error

  return data.map((row) => ({
    id: row.id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    staff_id: row.staff_id,
    staff_name: (row.staff as unknown as { display_name: string } | null)?.display_name ?? '—',
    service_name: (row.services as unknown as { name: string } | null)?.name ?? '—',
    duration_minutes:
      (row.services as unknown as { duration_minutes: number } | null)?.duration_minutes ?? 0,
    client_name: (row.clients as unknown as { name: string } | null)?.name ?? '—',
    client_phone: (row.clients as unknown as { phone: string } | null)?.phone ?? '',
  }))
}

export async function listAppointmentsInRange(
  salonId: string,
  startIso: string,
  endIso: string,
): Promise<AgendaAppointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id, starts_at, ends_at, status, staff_id, staff(display_name), services(name, duration_minutes), clients(name, phone)',
    )
    .eq('salon_id', salonId)
    .gte('starts_at', startIso)
    .lt('starts_at', endIso)
    .order('starts_at')
  if (error) throw error

  return data.map((row) => ({
    id: row.id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    staff_id: row.staff_id,
    staff_name: (row.staff as unknown as { display_name: string } | null)?.display_name ?? '—',
    service_name: (row.services as unknown as { name: string } | null)?.name ?? '—',
    duration_minutes:
      (row.services as unknown as { duration_minutes: number } | null)?.duration_minutes ?? 0,
    client_name: (row.clients as unknown as { name: string } | null)?.name ?? '—',
    client_phone: (row.clients as unknown as { phone: string } | null)?.phone ?? '',
  }))
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id)
  if (error) throw error
}

export async function setAppointmentStaff(id: string, staffId: string): Promise<void> {
  const { error } = await supabase.from('appointments').update({ staff_id: staffId }).eq('id', id)
  if (error) throw error
}

export async function deleteAppointment(id: string): Promise<void> {
  const { error } = await supabase.from('appointments').delete().eq('id', id)
  if (error) throw error
}

export async function rescheduleAppointment(
  id: string,
  startsAt: string,
  durationMinutes: number,
): Promise<void> {
  // Both fields are derived from the same Date instance (interpreted in the
  // browser's local time, which for this staff dashboard is assumed to be
  // the salon's own timezone) so starts_at/ends_at never disagree.
  const start = new Date(startsAt)
  const endsAt = new Date(start.getTime() + durationMinutes * 60_000).toISOString()
  const { error } = await supabase
    .from('appointments')
    .update({ starts_at: start.toISOString(), ends_at: endsAt })
    .eq('id', id)
  if (error) throw error
}

export async function createManualAppointment(params: {
  salonId: string
  staffId: string
  serviceId: string
  durationMinutes: number
  startsAt: string
  clientName: string
  clientPhone: string
}): Promise<void> {
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .upsert(
      { salon_id: params.salonId, name: params.clientName, phone: params.clientPhone },
      { onConflict: 'salon_id,phone' },
    )
    .select('id')
    .single()
  if (clientError) throw clientError

  const start = new Date(params.startsAt)
  const endsAt = new Date(start.getTime() + params.durationMinutes * 60_000).toISOString()

  const { error } = await supabase.from('appointments').insert({
    salon_id: params.salonId,
    staff_id: params.staffId,
    service_id: params.serviceId,
    client_id: client.id,
    starts_at: start.toISOString(),
    ends_at: endsAt,
    status: 'confirmed',
    source: 'manual',
  })
  if (error) throw error
}
