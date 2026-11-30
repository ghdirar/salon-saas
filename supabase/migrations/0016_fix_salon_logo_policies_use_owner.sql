-- Root cause (confirmed via Supabase Storage logs): the Storage service
-- correctly switches to role "authenticated" and correctly populates the
-- new row's "owner" column from the verified JWT (visible in the failed
-- request's log as the real user id) — but auth.uid() evaluates to NULL
-- inside the policy check during that same request, so any policy
-- written against auth.uid() (directly or via salon_role()/
-- is_super_admin()) always fails here, even though the exact same logic
-- evaluates correctly when tested through PostgREST/RPC or a simulated
-- session. Rewriting the checks against the new row's own "owner" column
-- (which Storage reliably sets server-side from the verified token)
-- avoids the broken auth.uid() path entirely.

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
          and m.user_id = owner
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner)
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
          and m.user_id = owner
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner)
    )
  )
  with check (
    bucket_id = 'salon-logos'
    and (
      exists (
        select 1 from public.salon_members m
        where m.salon_id = ((storage.foldername(name))[1])::uuid
          and m.user_id = owner
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner)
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
          and m.user_id = owner
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner)
    )
  );
