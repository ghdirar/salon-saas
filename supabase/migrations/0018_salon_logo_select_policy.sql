-- Listing a folder's files (supabase.storage.list(), used before deleting
-- a salon so we can clean up its logo) needs a SELECT policy on
-- storage.objects — the bucket being "public" only covers direct GET-by-
-- URL requests, not the list/metadata API.

create policy salon_logo_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'salon-logos'
    and (
      exists (
        select 1 from public.salon_members m
        where m.salon_id = ((storage.foldername(name))[1])::uuid
          and m.user_id = owner_id::uuid
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner_id::uuid)
    )
  );
