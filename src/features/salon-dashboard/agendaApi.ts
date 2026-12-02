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
  /** Every service on this appointment, joined with " + " (e.g. "Brushing + Coupe femme"). */
  service_name: string
  /** Sum of all the appointment's services' durations. */
  duration_minutes: number
  /** Sum of all the appointment's services' prices. */
  total_price_da: number
  client_name: string
  client_phone: string
}

type AppointmentRow = {
  id: string
  starts_at: string
  ends_at: string
  status: AppointmentStatus
  staff_id: string
  extra_service_ids: string[] | null
  staff: { display_name: string } | null
  services: { name: string; duration_minutes: number; price_da: number } | null
  clients: { name: string; phone: string } | null
}

async function mapAppointmentRows(rows: AppointmentRow[]): Promise<AgendaAppointment[]> {
  const extraIds = Array.from(new Set(rows.flatMap((r) => r.extra_service_ids ?? [])))
  let extraServices: Record<string, { name: string; duration_minutes: number; price_da: number }> =
    {}
  if (extraIds.length > 0) {
    const { data, error } = await supabase
      .from('services')
      .select('id, name, duration_minutes, price_da')
      .in('id', extraIds)
    if (error) throw error
    extraServices = Object.fromEntries(data.map((s) => [s.id, s]))
  }

  return rows.map((row) => {
    const primary = row.services
    const extras = (row.extra_service_ids ?? []).map((id) => extraServices[id]).filter(Boolean) as {
      name: string
      duration_minutes: number
      price_da: number
    }[]
    const all = primary ? [primary, ...extras] : extras
    return {
      id: row.id,
      starts_at: row.starts_at,
      ends_at: row.ends_at,
      status: row.status,
      staff_id: row.staff_id,
      staff_name: row.staff?.display_name ?? '—',
      service_name: all.length > 0 ? all.map((s) => s.name).join(' + ') : '—',
      duration_minutes: all.reduce((sum, s) => sum + s.duration_minutes, 0),
      total_price_da: all.reduce((sum, s) => sum + s.price_da, 0),
      client_name: row.clients?.name ?? '—',
      client_phone: row.clients?.phone ?? '',
    }
  })
}

const APPOINTMENT_SELECT =
  'id, starts_at, ends_at, status, staff_id, extra_service_ids, staff(display_name), services(name, duration_minutes, price_da), clients(name, phone)'

export async function listAllAppointments(salonId: string): Promise<AgendaAppointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_SELECT)
    .eq('salon_id', salonId)
    .order('starts_at')
  if (error) throw error
  return mapAppointmentRows(data as unknown as AppointmentRow[])
}

export async function listAppointmentsInRange(
  salonId: string,
  startIso: string,
  endIso: string,
): Promise<AgendaAppointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_SELECT)
    .eq('salon_id', salonId)
    .gte('starts_at', startIso)
    .lt('starts_at', endIso)
    .order('starts_at')
  if (error) throw error
  return mapAppointmentRows(data as unknown as AppointmentRow[])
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
