import { supabase } from '../../lib/supabaseClient'

export interface PublicService {
  id: string
  name: string
  category: string | null
  price_da: number
  duration_minutes: number
}

export interface PublicStaff {
  id: string
  display_name: string
  service_ids: string[]
}

export interface PublicOpeningHour {
  weekday: number
  is_closed: boolean
  open_time: string | null
  close_time: string | null
}

export interface PublicSalon {
  id: string
  slug: string
  name: string
  salon_type: string
  logo_url: string | null
  primary_color: string
  address: string | null
  phone: string | null
  timezone: string
  min_booking_notice_minutes: number
  cancellation_window_hours: number
  booking_enabled: boolean
  opening_hours: PublicOpeningHour[]
  services: PublicService[]
  staff: PublicStaff[]
}

export interface AvailableSlot {
  staff_id: string
  slot_start: string
  slot_end: string
}

export interface BookingServiceLine {
  name: string
  price_da: number
}

export interface BookingDetails {
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'
  starts_at: string
  ends_at: string
  services: BookingServiceLine[]
  total_price_da: number
  staff_name: string
  salon_name: string
  salon_slug: string
  client_name: string
  can_modify: boolean
}

export async function getPublicSalon(slug: string): Promise<PublicSalon | null> {
  const { data, error } = await supabase.rpc('get_public_salon', { p_slug: slug })
  if (error) throw error
  return data as PublicSalon | null
}

export async function getAvailableSlots(params: {
  salonId: string
  serviceIds: string[]
  date: string
  staffId?: string
}): Promise<AvailableSlot[]> {
  const { data, error } = await supabase.rpc('get_available_slots_multi', {
    p_salon_id: params.salonId,
    p_service_ids: params.serviceIds,
    p_date: params.date,
    p_staff_id: params.staffId ?? undefined,
  })
  if (error) throw error
  return (data as AvailableSlot[] | null) ?? []
}

export async function createPublicBooking(params: {
  slug: string
  serviceIds: string[]
  date: string
  slotStart: string
  clientName: string
  clientPhone: string
  staffId?: string
  honeypot?: string
}): Promise<{
  id: string
  status: string
  starts_at: string
  ends_at: string
  cancel_token: string
  total_price_da: number
}> {
  const { data, error } = await supabase.rpc('create_public_booking', {
    p_slug: params.slug,
    p_service_ids: params.serviceIds,
    p_date: params.date,
    p_slot_start: params.slotStart,
    p_client_name: params.clientName,
    p_client_phone: params.clientPhone,
    p_staff_id: params.staffId ?? undefined,
    p_honeypot: params.honeypot ?? '',
  })
  if (error) throw error
  return data as {
    id: string
    status: string
    starts_at: string
    ends_at: string
    cancel_token: string
    total_price_da: number
  }
}

export async function getBookingByToken(token: string): Promise<BookingDetails | null> {
  const { data, error } = await supabase.rpc('get_booking_by_token', { p_token: token })
  if (error) throw error
  return data as BookingDetails | null
}

export async function cancelBookingByToken(token: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_booking_by_token', { p_token: token })
  if (error) throw error
}

export async function rescheduleBookingByToken(
  token: string,
  newDate: string,
  newSlotStart: string,
): Promise<void> {
  const { error } = await supabase.rpc('reschedule_booking_by_token', {
    p_token: token,
    p_new_date: newDate,
    p_new_start: newSlotStart,
  })
  if (error) throw error
}
