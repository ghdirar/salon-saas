-- Only a super admin may create a salon, change its status, or change its
-- subscription expiry; an owner cannot escalate by writing those columns
-- directly either.
begin;

select plan(6);

-- A regular owner cannot call create_salon.
select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select throws_ok(
  $$ select public.create_salon('salon-hack', 'Hack', 'mixte') $$,
  '42501',
  null,
  'a salon owner cannot create a new salon'
);

select throws_ok(
  $$ select public.set_salon_status('00000000-0000-0000-0000-0000000b0001', 'suspended') $$,
  '42501',
  null,
  'a salon owner cannot suspend another salon via the RPC'
);

-- An owner also cannot bypass the RPC and write the protected columns directly.
select throws_ok(
  $$ update public.salons set status = 'suspended'
     where id = '00000000-0000-0000-0000-0000000a0001' $$,
  '42501',
  null,
  'a salon owner cannot change their own salon status via direct update'
);

-- The super admin can do all of the above.
select test_as('00000000-0000-0000-0000-00000000c001'::uuid);

select isnt(
  (select (public.create_salon('salon-c', 'Salon C', 'barbier')).id),
  null,
  'super admin can create a new salon'
);

select is(
  (select count(*) from public.services where salon_id = (
    select id from public.salons where slug = 'salon-c'
  ))::int,
  3,
  'creating a salon seeds the default barbier service catalogue'
);

select is(
  (select (public.set_salon_status('00000000-0000-0000-0000-0000000b0001', 'suspended')).status)::text,
  'suspended',
  'super admin can suspend a salon'
);

reset role;

select * from finish();
rollback;
