-- Shared fixtures for the pgTAP suite: two salons with one owner each,
-- plus a super admin, so tests can assert cross-salon isolation.
begin;

create extension if not exists pgtap with schema extensions;

select plan(1);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'owner-a@example.test'),
  ('00000000-0000-0000-0000-00000000b001', 'owner-b@example.test'),
  ('00000000-0000-0000-0000-00000000c001', 'superadmin@example.test')
on conflict (id) do nothing;

insert into public.super_admins (user_id) values
  ('00000000-0000-0000-0000-00000000c001')
on conflict do nothing;

insert into public.salons (id, slug, name) values
  ('00000000-0000-0000-0000-0000000a0001', 'salon-a', 'Salon A'),
  ('00000000-0000-0000-0000-0000000b0001', 'salon-b', 'Salon B')
on conflict do nothing;

insert into public.salon_members (salon_id, user_id, role) values
  ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000000a001', 'owner'),
  ('00000000-0000-0000-0000-0000000b0001', '00000000-0000-0000-0000-00000000b001', 'owner')
on conflict do nothing;

insert into public.services (id, salon_id, name, price_da, duration_minutes) values
  ('00000000-0000-0000-0000-00000a0a0001', '00000000-0000-0000-0000-0000000a0001', 'Coupe A', 1000, 30),
  ('00000000-0000-0000-0000-00000b0b0001', '00000000-0000-0000-0000-0000000b0001', 'Coupe B', 1200, 30)
on conflict do nothing;

insert into public.clients (id, salon_id, name, phone) values
  ('00000000-0000-0000-0000-00000a0c0001', '00000000-0000-0000-0000-0000000a0001', 'Client A', '0550000001'),
  ('00000000-0000-0000-0000-00000b0c0001', '00000000-0000-0000-0000-0000000b0001', 'Client B', '0550000002')
on conflict do nothing;

create or replace function test_as(p_user_id uuid) returns void as $$
begin
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', p_user_id::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user_id, 'role', 'authenticated')::text,
    true
  );
end;
$$ language plpgsql;

select ok(true, 'fixtures loaded');
select * from finish();

commit;
