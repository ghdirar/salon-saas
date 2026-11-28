import { supabase } from './supabaseClient'

export async function uploadSalonLogo(salonId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
  const path = `${salonId}/logo.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('salon-logos')
    .upload(path, file, { upsert: true, cacheControl: '3600' })
  if (uploadError) throw uploadError

  const {
    data: { publicUrl },
  } = supabase.storage.from('salon-logos').getPublicUrl(path)
  // Cache-bust so a replaced logo shows up immediately instead of the
  // previously cached image at the same path.
  const logoUrl = `${publicUrl}?v=${Date.now()}`

  const { error: updateError } = await supabase
    .from('salons')
    .update({ logo_url: logoUrl })
    .eq('id', salonId)
  if (updateError) throw updateError

  return logoUrl
}
