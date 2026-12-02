-- Public booking RPCs: get_public_salon, create_public_booking,
-- get_booking_by_token, cancel_booking_by_token, reschedule_booking_by_token.
begin;

select plan(17);

-- Fixtures: salon-a (from 00_setup.sql) gets opening hours, a staff member
-- and working hours on 2027-01-04 (a Monday), same as 04_slots.sql. Explicit
-- "automatic" confirmation mode so this file's auto-confirm assertion is
-- independent of the column's own default (new salons default to "manual").
update public.salons set confirmation_mode = 'automatic'
where id = '00000000-0000-0000-0000-0000000a0001';

insert into public.salon_opening_hours (salon_id, weekday, is_closed, open_time, close_time)
values ('00000000-0000-0000-0000-0000000a0001', 1, false, '09:00', '18:00');

insert into public.staff (id, salon_id, display_name) values
  ('00000000-0000-0000-0000-00000a1f0001', '00000000-0000-0000-0000-0000000a0001', 'Hind');

insert into public.staff_services (staff_id, service_id) values
  ('00000000-0000-0000-0000-00000a1f0001', '00000000-0000-0000-0000-00000a0a0001');

insert into public.staff_working_hours (staff_id, weekday, start_time, end_time) values
  ('00000000-0000-0000-0000-00000a1f0001', 1, '09:00', '18:00');

-- get_public_salon ------------------------------------------------------

select is(public.get_public_salon('does-not-exist'), null, 'unknown slug returns null');

select is(
  (public.get_public_salon('salon-a') ->> 'name'),
  'Salon A',
  'get_public_salon returns the salon name'
);

select is(
  jsonb_array_length(public.get_public_salon('salon-a') -> 'services'),
  1,
  'get_public_salon lists active services'
);

-- create_public_booking ---------------------------------------------------

select throws_ok(
  $$ select public.create_public_booking(
       'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
       '2027-01-04T09:00:00+00', 'Bot', '0550000099',
       null, 'filled-by-a-bot'
     ) $$,
  'P0001',
  null,
  'a filled honeypot field is rejected'
);

select throws_ok(
  $$ select public.create_public_booking(
       'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
       '2027-01-04T09:00:00+00', 'Client Test', 'not-a-phone-number'
     ) $$,
  'P0001',
  null,
  'an invalid phone number is rejected'
);

select ok(
  (
    public.create_public_booking(
      'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
      '2027-01-04T09:00:00+00', 'Client Un', '0550000001'
    ) ->> 'status'
  ) = 'confirmed',
  'a valid public booking is created and auto-confirmed'
);

select throws_ok(
  $$ select public.create_public_booking(
       'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
       '2027-01-04T09:00:00+00', 'Client Un', '0550000001'
     ) $$,
  'P0002',
  null,
  'booking the same slot twice fails (exclusion constraint / re-validated availability)'
);

-- Spam guard: 3 active bookings already allowed at a different time for the
-- same phone number should be refused a 4th.
select ok(
  (public.create_public_booking(
    'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
    '2027-01-04T09:30:00+00', 'Client Deux', '0550000002'
  ) ->> 'status') is not null,
  'spam-guard fixture booking 1/3 for the same phone number succeeds'
);
select ok(
  (public.create_public_booking(
    'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
    '2027-01-04T10:00:00+00', 'Client Deux', '0550000002'
  ) ->> 'status') is not null,
  'spam-guard fixture booking 2/3 for the same phone number succeeds'
);
select ok(
  (public.create_public_booking(
    'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
    '2027-01-04T10:30:00+00', 'Client Deux', '0550000002'
  ) ->> 'status') is not null,
  'spam-guard fixture booking 3/3 for the same phone number succeeds'
);
select throws_ok(
  $$ select public.create_public_booking(
       'salon-a', array['00000000-0000-0000-0000-00000a0a0001']::uuid[], '2027-01-04',
       '2027-01-04T11:00:00+00', 'Client Deux', '0550000002'
     ) $$,
  'P0003',
  null,
  'a 4th active booking for the same phone number is rejected (anti-spam)'
);

-- get_booking_by_token / cancel_booking_by_token / reschedule -------------

select ok(
  (
    select (public.get_booking_by_token(a.cancel_token) -> 'services' -> 0 ->> 'name') = 'Coupe A'
    from public.appointments a
    where a.starts_at = '2027-01-04T09:00:00+00'
  ),
  'get_booking_by_token returns the booking details'
);

select ok(
  not exists(
    select 1 from public.appointments where starts_at = '2027-01-04T09:00:00+00'
  ) or (
    select (public.get_booking_by_token(a.cancel_token) ->> 'can_modify')::boolean
    from public.appointments a
    where a.starts_at = '2027-01-04T09:00:00+00'
  ),
  'a booking far in the future can still be modified (well outside the 2h cancellation window)'
);

select ok(
  (
    select public.cancel_booking_by_token(a.cancel_token)
    from public.appointments a
    where a.starts_at = '2027-01-04T09:00:00+00'
  ),
  'cancel_booking_by_token cancels a booking outside the cancellation window'
);

select is(
  (
    select status::text from public.appointments
    where starts_at = '2027-01-04T09:00:00+00'
  ),
  'cancelled',
  'the cancelled appointment status is persisted'
);

select throws_ok(
  $$ select public.cancel_booking_by_token(
       (select cancel_token from public.appointments where starts_at = '2027-01-04T09:00:00+00')
     ) $$,
  'P0002',
  null,
  'cancelling an already-cancelled booking is rejected'
);

select ok(
  (
    select (public.reschedule_booking_by_token(a.cancel_token, '2027-01-04', '2027-01-04T12:00:00+00') ->> 'starts_at')::timestamptz
      = '2027-01-04T12:00:00+00'::timestamptz
    from public.appointments a
    where a.starts_at = '2027-01-04T09:30:00+00'
  ),
  'reschedule_booking_by_token moves a booking to a free slot'
);

select * from finish();
rollback;
