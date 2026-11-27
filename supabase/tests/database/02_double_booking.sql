-- Double-booking must be impossible at the database level, even bypassing
-- the application (the exclusion constraint on public.appointments).
begin;

select plan(5);

insert into public.staff (id, salon_id, display_name) values
  ('00000000-0000-0000-0000-00000a0d0001', '00000000-0000-0000-0000-0000000a0001', 'Coiffeur A');

insert into public.appointments (
  id, salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
) values (
  '00000000-0000-0000-0000-00000a0e0001',
  '00000000-0000-0000-0000-0000000a0001',
  '00000000-0000-0000-0000-00000a0d0001',
  '00000000-0000-0000-0000-00000a0a0001',
  '00000000-0000-0000-0000-00000a0c0001',
  '2026-12-01 09:00:00+01',
  '2026-12-01 09:30:00+01',
  'confirmed'
);

-- Overlapping slot for the same staff member must be rejected.
select throws_ok(
  $$ insert into public.appointments (
       salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
     ) values (
       '00000000-0000-0000-0000-0000000a0001',
       '00000000-0000-0000-0000-00000a0d0001',
       '00000000-0000-0000-0000-00000a0a0001',
       '00000000-0000-0000-0000-00000a0c0001',
       '2026-12-01 09:15:00+01',
       '2026-12-01 09:45:00+01',
       'pending'
     ) $$,
  '23P01',
  null,
  'overlapping booking for the same staff member is rejected'
);

-- Back-to-back (non-overlapping) slot is fine.
select lives_ok(
  $$ insert into public.appointments (
       salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
     ) values (
       '00000000-0000-0000-0000-0000000a0001',
       '00000000-0000-0000-0000-00000a0d0001',
       '00000000-0000-0000-0000-00000a0a0001',
       '00000000-0000-0000-0000-00000a0c0001',
       '2026-12-01 09:30:00+01',
       '2026-12-01 10:00:00+01',
       'pending'
     ) $$,
  'a back-to-back booking (no overlap) is accepted'
);

-- A different staff member can be booked for the same overlapping time.
select lives_ok(
  $$ insert into public.staff (id, salon_id, display_name) values
       ('00000000-0000-0000-0000-00000a0d0002', '00000000-0000-0000-0000-0000000a0001', 'Coiffeur A2') $$,
  'a second staff member can be created'
);
select lives_ok(
  $$ insert into public.appointments (
       salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
     ) values (
       '00000000-0000-0000-0000-0000000a0001',
       '00000000-0000-0000-0000-00000a0d0002',
       '00000000-0000-0000-0000-00000a0a0001',
       '00000000-0000-0000-0000-00000a0c0001',
       '2026-12-01 09:00:00+01',
       '2026-12-01 09:30:00+01',
       'pending'
     ) $$,
  'the same time slot is free for a different staff member'
);

-- Once the first appointment is cancelled, the slot becomes available again.
update public.appointments set status = 'cancelled'
  where id = '00000000-0000-0000-0000-00000a0e0001';

select lives_ok(
  $$ insert into public.appointments (
       salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
     ) values (
       '00000000-0000-0000-0000-0000000a0001',
       '00000000-0000-0000-0000-00000a0d0001',
       '00000000-0000-0000-0000-00000a0a0001',
       '00000000-0000-0000-0000-00000a0c0001',
       '2026-12-01 09:00:00+01',
       '2026-12-01 09:30:00+01',
       'pending'
     ) $$,
  'cancelling an appointment frees up the slot for rebooking'
);

select * from finish();
rollback;
