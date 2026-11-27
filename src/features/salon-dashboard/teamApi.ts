import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Staff = Database['public']['Tables']['staff']['Row']
export type WorkingHours = Database['public']['Tables']['staff_working_hours']['Row']
export type TimeOff = Database['public']['Tables']['staff_time_off']['Row']

export async function listStaff(salonId: string): Promise<Staff[]> {
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('salon_id', salonId)
    .order('created_at')
  if (error) throw error
  return data
}

export async function createStaff(salonId: string, displayName: string): Promise<Staff> {
  const { data, error } = await supabase
    .from('staff')
    .insert({ salon_id: salonId, display_name: displayName })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function setStaffActive(staffId: string, active: boolean): Promise<void> {
  const { error } = await supabase.from('staff').update({ active }).eq('id', staffId)
  if (error) throw error
}

export async function listStaffServiceIds(staffId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('staff_services')
    .select('service_id')
    .eq('staff_id', staffId)
  if (error) throw error
  return data.map((row) => row.service_id)
}

export async function setStaffServices(staffId: string, serviceIds: string[]): Promise<void> {
  const { error: deleteError } = await supabase
    .from('staff_services')
    .delete()
    .eq('staff_id', staffId)
  if (deleteError) throw deleteError

  if (serviceIds.length === 0) return

  const { error: insertError } = await supabase
    .from('staff_services')
    .insert(serviceIds.map((service_id) => ({ staff_id: staffId, service_id })))
  if (insertError) throw insertError
}

export async function listWorkingHours(staffId: string): Promise<WorkingHours[]> {
  const { data, error } = await supabase
    .from('staff_working_hours')
    .select('*')
    .eq('staff_id', staffId)
    .order('weekday')
  if (error) throw error
  return data
}

export async function replaceWorkingHours(
  staffId: string,
  hours: Array<{ weekday: number; start_time: string; end_time: string }>,
): Promise<void> {
  const { error: deleteError } = await supabase
    .from('staff_working_hours')
    .delete()
    .eq('staff_id', staffId)
  if (deleteError) throw deleteError

  if (hours.length === 0) return

  const { error: insertError } = await supabase
    .from('staff_working_hours')
    .insert(hours.map((h) => ({ staff_id: staffId, ...h })))
  if (insertError) throw insertError
}

export async function listTimeOff(staffId: string): Promise<TimeOff[]> {
  const { data, error } = await supabase
    .from('staff_time_off')
    .select('*')
    .eq('staff_id', staffId)
    .order('start_at')
  if (error) throw error
  return data
}

export async function createTimeOff(
  staffId: string,
  startAt: string,
  endAt: string,
  reason?: string,
): Promise<void> {
  const { error } = await supabase
    .from('staff_time_off')
    .insert({ staff_id: staffId, start_at: startAt, end_at: endAt, reason: reason || null })
  if (error) throw error
}

export async function deleteTimeOff(id: string): Promise<void> {
  const { error } = await supabase.from('staff_time_off').delete().eq('id', id)
  if (error) throw error
}
