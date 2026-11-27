-- get_available_slots: salon ∩ staff hours, minus busy ranges (existing
-- appointments, time off), mirroring src/lib/slotEngine.ts.
begin;

select plan(9);

-- 2027-01-04 is a Monday (weekday 1); salon-a (from 00_setup.sql) uses the
-- default timezone Africa/Algiers (UTC+1, no DST) and 30-minute min booking
-- notice, so these UTC expectations match the slotEngine.ts unit tests.
insert into public.salon_opening_hours (salon_id, weekday, is_closed, open_time, close_time)
values ('00000000-0000-0000-0000-0000000a0001', 1, false, '09:00', '18:00');

insert into public.staff (id, salon_id, display_name) values
  ('00000000-0000-0000-0000-00000a0f0001', '00000000-0000-0000-0000-0000000a0001', 'Fatima');

insert into public.staff_services (staff_id, service_id) values
  ('00000000-0000-0000-0000-00000a0f0001', '00000000-0000-0000-0000-00000a0a0001');

insert into public.staff_working_hours (staff_id, weekday, start_time, end_time) values
  ('00000000-0000-0000-0000-00000a0f0001', 1, '09:00', '18:00');

-- Base case: full 09:00-18:00 Algiers window (08:00-17:00 UTC), 30-minute
-- service, 15-minute step → 35 slots from 08:00 to 16:30 UTC inclusive.
select is(
  (
    select count(*)::int from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    )
  ),
  35,
  'full open day yields 35 half-hour slots on 15-minute steps'
);

select ok(
  exists(
    select 1 from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    ) where slot_start = '2027-01-04T08:00:00+00'
  ),
  'the day''s opening instant (09:00 Algiers) is an available slot'
);

-- An existing appointment blocks overlapping slots but not adjacent ones.
insert into public.appointments (
  salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
) values (
  '00000000-0000-0000-0000-0000000a0001',
  '00000000-0000-0000-0000-00000a0f0001',
  '00000000-0000-0000-0000-00000a0a0001',
  '00000000-0000-0000-0000-00000a0c0001',
  '2027-01-04T09:00:00+00',
  '2027-01-04T09:30:00+00',
  'confirmed'
);

select ok(
  not exists(
    select 1 from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    ) where slot_start in ('2027-01-04T08:45:00+00', '2027-01-04T09:00:00+00', '2027-01-04T09:15:00+00')
  ),
  'slots overlapping the existing appointment are excluded'
);

select ok(
  exists(
    select 1 from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    ) where slot_start in ('2027-01-04T08:30:00+00', '2027-01-04T09:30:00+00')
  ),
  'adjacent, non-overlapping slots stay available'
);

-- Staff time off blocks slots the same way.
insert into public.staff_time_off (staff_id, start_at, end_at, reason) values (
  '00000000-0000-0000-0000-00000a0f0001',
  '2027-01-04T11:00:00+00',
  '2027-01-04T12:00:00+00',
  'Pause déjeuner'
);

select is(
  (
    select count(*)::int from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    ) where slot_start >= '2027-01-04T11:00:00+00' and slot_start < '2027-01-04T12:00:00+00'
  ),
  0,
  'slots during a time-off / break window are excluded'
);

select ok(
  exists(
    select 1 from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    ) where slot_start = '2027-01-04T12:00:00+00'
  ),
  'the slot right after the break is available again'
);

-- A weekday with no opening-hours row (salon closed) yields no slots.
select is(
  (
    select count(*)::int from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-05' -- Tuesday, no salon_opening_hours row inserted
    )
  ),
  0,
  'a weekday the salon has no opening hours for yields no slots'
);

-- Filtering by staff_id only returns that staff member's slots.
select is(
  (
    select count(distinct staff_id)::int from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04',
      '00000000-0000-0000-0000-00000a0f0001'
    )
  ),
  1,
  'filtering by staff_id restricts results to that staff member'
);

-- An inactive service yields no slots.
update public.services set active = false
  where id = '00000000-0000-0000-0000-00000a0a0001';

select is(
  (
    select count(*)::int from public.get_available_slots(
      '00000000-0000-0000-0000-0000000a0001',
      '00000000-0000-0000-0000-00000a0a0001',
      '2027-01-04'
    )
  ),
  0,
  'an inactive service yields no slots'
);

select * from finish();
rollback;
