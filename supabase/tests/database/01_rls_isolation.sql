-- RLS isolation: owner of salon A must never see salon B's data, and vice versa.
-- Super admin must see both. Relies on fixtures inserted in 00_setup.sql.
begin;

select plan(8);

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

-- Owner A sees only salon A.
select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select is(
  (select count(*) from public.salons)::int, 1,
  'owner A sees exactly their own salon'
);
select is(
  (select slug from public.salons limit 1), 'salon-a',
  'owner A''s visible salon is salon-a'
);
select is(
  (select count(*) from public.services)::int, 1,
  'owner A sees only salon A services'
);
select is(
  (select count(*) from public.clients)::int, 1,
  'owner A sees only salon A clients'
);

-- Owner A cannot write into salon B.
select throws_ok(
  $$ insert into public.services (salon_id, name, price_da, duration_minutes)
     values ('00000000-0000-0000-0000-0000000b0001', 'Hack', 1, 1) $$,
  '42501',
  null,
  'owner A cannot insert a service into salon B (RLS blocks it)'
);

-- Owner B sees only salon B.
select test_as('00000000-0000-0000-0000-00000000b001'::uuid);

select is(
  (select count(*) from public.salons)::int, 1,
  'owner B sees exactly their own salon'
);
select is(
  (select slug from public.salons limit 1), 'salon-b',
  'owner B''s visible salon is salon-b'
);

-- Super admin sees everything.
select test_as('00000000-0000-0000-0000-00000000c001'::uuid);

select is(
  (select count(*) from public.salons where slug in ('salon-a', 'salon-b'))::int, 2,
  'super admin sees both fixture salons (plus any seeded demo salons)'
);

reset role;

select * from finish();
rollback;
