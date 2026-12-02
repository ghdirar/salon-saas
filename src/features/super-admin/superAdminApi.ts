import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../types/database'

export type Salon = Database['public']['Tables']['salons']['Row']
export type SalonType = Database['public']['Enums']['salon_type']
export type SalonStatus = Database['public']['Enums']['salon_status']

export async function listSalons(): Promise<Salon[]> {
  const { data, error } = await supabase.from('salons').select('*').order('created_at')
  if (error) throw error
  return data
}

export async function createSalon(params: {
  slug: string
  name: string
  salonType: SalonType
  ownerUserId?: string
}): Promise<Salon> {
  const { data, error } = await supabase.rpc('create_salon', {
    p_slug: params.slug,
    p_name: params.name,
    p_salon_type: params.salonType,
    p_owner_user_id: params.ownerUserId ?? undefined,
  })
  if (error) throw error
  return data
}

export async function setSalonStatus(salonId: string, status: SalonStatus): Promise<Salon> {
  const { data, error } = await supabase.rpc('set_salon_status', {
    p_salon_id: salonId,
    p_status: status,
  })
  if (error) throw error
  return data
}

export async function setSalonSubscription(salonId: string, paidUntil: string): Promise<Salon> {
  const { data, error } = await supabase.rpc('set_salon_subscription', {
    p_salon_id: salonId,
    p_paid_until: paidUntil,
  })
  if (error) throw error
  return data
}

export async function assignSalonOwner(salonId: string, ownerEmail: string): Promise<void> {
  const { error } = await supabase.rpc('assign_salon_owner', {
    p_salon_id: salonId,
    p_owner_email: ownerEmail,
  })
  if (error) throw error
}

export async function deleteSalon(salonId: string): Promise<void> {
  const { data: files } = await supabase.storage.from('salon-logos').list(salonId)
  if (files && files.length > 0) {
    await supabase.storage.from('salon-logos').remove(files.map((f) => `${salonId}/${f.name}`))
  }

  const { error } = await supabase.from('salons').delete().eq('id', salonId)
  if (error) throw error
}
