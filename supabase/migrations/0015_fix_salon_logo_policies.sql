-- The initial salon-logos storage policies called public.salon_role()/
-- public.is_super_admin() (SECURITY DEFINER functions in the public
-- schema) from storage.objects policies, which the Storage service
-- rejected with a generic "new row violates row-level security policy"
-- (verified: the same checks evaluate correctly when run directly in SQL
-- with the user's JWT claims simulated — the failure is specific to the
-- Storage service's policy evaluation path). Inlining the checks, as
-- Supabase's own storage RLS examples do, avoids relying on cross-schema
-- function calls from that path.

drop policy if exists salon_logo_insert on storage.objects;
drop policy if exists salon_logo_update on storage.objects;
drop policy if exists salon_logo_delete on storage.objects;

create policy salon_logo_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'salon-logos'
    and (
      exists (
        select 1 from public.salon_members m
        where m.salon_id = ((storage.foldername(name))[1])::uuid
          and m.user_id = auth.uid()
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = auth.uid())
    )
  );

create policy salon_logo_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'salon-logos'
    and (
      exists (
        select 1 from public.salon_members m
        where m.salon_id = ((storage.foldername(name))[1])::uuid
          and m.user_id = auth.uid()
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = auth.uid())
    )
  );

create policy salon_logo_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'salon-logos'
    and (
      exists (
        select 1 from public.salon_members m
        where m.salon_id = ((storage.foldername(name))[1])::uuid
          and m.user_id = auth.uid()
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = auth.uid())
    )
  );
