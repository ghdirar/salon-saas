-- Further investigation: zero rows ever landed in storage.objects despite
-- policies checking objects.owner matching a super admin / salon owner —
-- meaning `owner` (legacy uuid column) is apparently not populated by this
-- Storage version, while `owner_id` (text) is the column it actually
-- fills in from the verified JWT. Switching the checks to owner_id.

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
          and m.user_id = owner_id::uuid
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner_id::uuid)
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
          and m.user_id = owner_id::uuid
          and m.role = 'owner'
      )
      or exists (select 1 from public.super_admins sa where sa.user_id = owner_id::uuid)
    )
  )
  with check (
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

create policy salon_logo_delete on storage.objects
  for delete to authenticated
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
