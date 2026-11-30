-- TEMPORARY diagnostic: does ANY authenticated upload to salon-logos work
-- at all, with no ownership check? If this still fails with the same RLS
-- error, the problem is that the Storage service isn't authenticating the
-- request as `authenticated` in the first place (likely an ECC JWT
-- signing key verification gap), not our policy logic.

drop policy if exists salon_logo_insert on storage.objects;

create policy salon_logo_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'salon-logos');
