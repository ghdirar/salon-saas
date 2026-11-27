-- A salon whose subscription has expired goes read-only: the owner can
-- still read their data but cannot write to it; a super admin can always
-- write, and renewing the subscription restores write access.
begin;

select plan(7);

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

-- Baseline: while active, the owner can create a service.
select lives_ok(
  $$ insert into public.services (salon_id, name, price_da, duration_minutes)
     values ('00000000-0000-0000-0000-0000000a0001', 'Baseline', 500, 20) $$,
  'owner can write while the salon subscription is active'
);

select test_as('00000000-0000-0000-0000-00000000c001'::uuid);
select ok(
  (public.set_salon_subscription('00000000-0000-0000-0000-0000000a0001', current_date - 1)).id is not null,
  'super admin expires the salon subscription (fixture)'
);

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select throws_ok(
  $$ insert into public.services (salon_id, name, price_da, duration_minutes)
     values ('00000000-0000-0000-0000-0000000a0001', 'Blocked', 500, 20) $$,
  '42501',
  null,
  'owner cannot write once the salon subscription has expired'
);

select ok(
  (select count(*) from public.services where salon_id = '00000000-0000-0000-0000-0000000a0001') >= 1,
  'the owner can still read their salon''s data while read-only'
);

-- RLS silently filters rows an UPDATE's USING clause rejects (no exception,
-- just zero rows affected), so we assert the write had no effect.
update public.clients set notes = 'x' where id = '00000000-0000-0000-0000-00000a0c0001';

select isnt(
  (select notes from public.clients where id = '00000000-0000-0000-0000-00000a0c0001'),
  'x',
  'other salon-scoped writes (e.g. client notes) have no effect while expired'
);

-- A super admin can still manage the salon (e.g. renew it) while read-only.
select test_as('00000000-0000-0000-0000-00000000c001'::uuid);
select ok(
  (public.set_salon_subscription('00000000-0000-0000-0000-0000000a0001', current_date + 30)).id is not null,
  'super admin renews the salon subscription'
);

select test_as('00000000-0000-0000-0000-00000000a001'::uuid);

select lives_ok(
  $$ insert into public.services (salon_id, name, price_da, duration_minutes)
     values ('00000000-0000-0000-0000-0000000a0001', 'Renewed', 500, 20) $$,
  'owner can write again after the super admin renews the subscription'
);

reset role;

select * from finish();
rollback;
