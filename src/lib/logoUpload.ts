import { supabase } from './supabaseClient'

export async function uploadSalonLogo(salonId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
  const path = `${salonId}/logo.${ext}`

  // Supabase Storage's `upsert: true` path (an INSERT ... ON CONFLICT DO
  // UPDATE under the hood) doesn't populate the new row's `owner` column
  // the same way a plain insert does, which breaks our ownership-based
  // RLS policy. Doing a plain insert, and deleting any existing object
  // first on conflict, avoids that code path entirely.
  const plainUpload = await supabase.storage
    .from('salon-logos')
    .upload(path, file, { upsert: false, cacheControl: '3600' })
  if (plainUpload.error) {
    await supabase.storage.from('salon-logos').remove([path])
    const retry = await supabase.storage
      .from('salon-logos')
      .upload(path, file, { upsert: false, cacheControl: '3600' })
    if (retry.error) throw retry.error
  }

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
