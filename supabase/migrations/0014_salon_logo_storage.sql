-- Public storage bucket for salon logos. The bucket itself being "public"
-- lets anyone fetch an object's bytes by its public URL (needed for the
-- client-facing booking page and the super admin list) without a signed
-- URL; the RLS policies below only govern who may upload/replace/delete,
-- scoped to the salon's own folder (<salon_id>/...).

insert into storage.buckets (id, name, public)
values ('salon-logos', 'salon-logos', true)
on conflict (id) do nothing;

create policy salon_logo_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'salon-logos'
    and (
      public.salon_role(((storage.foldername(name))[1])::uuid) = 'owner'
      or public.is_super_admin()
    )
  );

create policy salon_logo_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'salon-logos'
    and (
      public.salon_role(((storage.foldername(name))[1])::uuid) = 'owner'
      or public.is_super_admin()
    )
  );

create policy salon_logo_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'salon-logos'
    and (
      public.salon_role(((storage.foldername(name))[1])::uuid) = 'owner'
      or public.is_super_admin()
    )
  );
