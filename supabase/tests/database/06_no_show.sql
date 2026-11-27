-- Changing an appointment's status to/from 'no_show' updates the client's
-- no_show_count automatically.
begin;

select plan(3);

insert into public.staff (id, salon_id, display_name) values
  ('00000000-0000-0000-0000-00000a2f0001', '00000000-0000-0000-0000-0000000a0001', 'Staff NoShow');

insert into public.appointments (
  id, salon_id, staff_id, service_id, client_id, starts_at, ends_at, status
) values (
  '00000000-0000-0000-0000-00000a2e0001',
  '00000000-0000-0000-0000-0000000a0001',
  '00000000-0000-0000-0000-00000a2f0001',
  '00000000-0000-0000-0000-00000a0a0001',
  '00000000-0000-0000-0000-00000a0c0001',
  '2027-02-01T09:00:00+00',
  '2027-02-01T09:30:00+00',
  'confirmed'
);

update public.appointments set status = 'no_show'
  where id = '00000000-0000-0000-0000-00000a2e0001';

select is(
  (select no_show_count from public.clients where id = '00000000-0000-0000-0000-00000a0c0001'),
  1,
  'marking an appointment as no_show increments the client''s no_show_count'
);

update public.appointments set status = 'confirmed'
  where id = '00000000-0000-0000-0000-00000a2e0001';

select is(
  (select no_show_count from public.clients where id = '00000000-0000-0000-0000-00000a0c0001'),
  0,
  'correcting a no_show back to another status decrements no_show_count'
);

update public.appointments set status = 'no_show'
  where id = '00000000-0000-0000-0000-00000a2e0001';
update public.appointments set status = 'no_show'
  where id = '00000000-0000-0000-0000-00000a2e0001';

select is(
  (select no_show_count from public.clients where id = '00000000-0000-0000-0000-00000a0c0001'),
  1,
  'setting the same status twice does not double-count'
);

select * from finish();
rollback;
