-- Lets a client book several services in one appointment. The first
-- selected service stays in the existing `service_id` column (so every
-- other feature that joins on it keeps working); the rest go in the new
-- `extra_service_ids` array. Total price/duration is always the sum over
-- service_id + extra_service_ids, computed live from the services table
-- (never snapshotted, consistent with how a single service's price was
-- already handled).

alter table public.appointments
  add column extra_service_ids uuid[] not null default '{}';

-- Keeps the array honest: every id in it must be a real, active service
-- belonging to the same salon as the appointment.
create or replace function public.check_extra_service_ids()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1
    from unnest(new.extra_service_ids) as sid
    where not exists (
      select 1 from public.services s where s.id = sid and s.salon_id = new.salon_id
    )
  ) then
    raise exception 'extra_service_ids must reference services in the same salon' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger appointments_check_extra_service_ids
  before insert or update of extra_service_ids, salon_id on public.appointments
  for each row execute function public.check_extra_service_ids();

-- Same slot-availability algorithm as get_available_slots, but computes
-- total duration from a list of services and requires the staff member to
-- be assigned to every one of them (not just one).
create or replace function public.get_available_slots_multi(
  p_salon_id uuid,
  p_service_ids uuid[],
  p_date date,
  p_staff_id uuid default null
)
returns table (staff_id uuid, slot_start timestamptz, slot_end timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_salon public.salons;
  v_weekday smallint;
  v_duration interval;
  v_service_count integer;
  v_step interval := interval '15 minutes';
begin
  select * into v_salon from public.salons where id = p_salon_id and status = 'active';
  if not found then
    return;
  end if;

  v_service_count := coalesce(array_length(p_service_ids, 1), 0);
  if v_service_count = 0 then
    return;
  end if;

  select make_interval(mins => sum(s.duration_minutes)::int) into v_duration
  from public.services s
  where s.id = any(p_service_ids) and s.salon_id = p_salon_id and s.active = true;

  if v_duration is null then
    return;
  end if;

  v_weekday := extract(dow from p_date)::smallint;

  return query
  with salon_hours as (
    select *
    from public.salon_opening_hours
    where salon_id = p_salon_id and weekday = v_weekday and not is_closed
  ),
  candidate_staff as (
    select s.id as staff_id
    from public.staff s
    where s.salon_id = p_salon_id
      and s.active
      and (p_staff_id is null or s.id = p_staff_id)
      and (
        select count(distinct ss.service_id)
        from public.staff_services ss
        where ss.staff_id = s.id and ss.service_id = any(p_service_ids)
      ) = v_service_count
  ),
  staff_hours as (
    select wh.staff_id, wh.start_time, wh.end_time
    from public.staff_working_hours wh
    join candidate_staff cs on cs.staff_id = wh.staff_id
    where wh.weekday = v_weekday
  ),
  bounded_windows as (
    select
      sh.staff_id,
      (p_date + greatest(sah.open_time, sh.start_time)) at time zone v_salon.timezone
        as window_start,
      (p_date + least(sah.close_time, sh.end_time)) at time zone v_salon.timezone
        as window_end
    from staff_hours sh
    cross join salon_hours sah
    where greatest(sah.open_time, sh.start_time) < least(sah.close_time, sh.end_time)
  ),
  candidates as (
    select bw.staff_id, gs as slot_start, gs + v_duration as slot_end
    from bounded_windows bw
    cross join lateral generate_series(bw.window_start, bw.window_end - v_duration, v_step) as gs
  ),
  busy as (
    select t.staff_id, t.start_at as busy_start, t.end_at as busy_end
    from public.staff_time_off t
    where t.staff_id in (select cs.staff_id from candidate_staff cs)
    union all
    select a.staff_id, a.starts_at, a.ends_at
    from public.appointments a
    where a.salon_id = p_salon_id
      and a.staff_id in (select cs.staff_id from candidate_staff cs)
      and a.status not in ('cancelled', 'no_show')
    union all
    select cs.staff_id, sc.start_at, sc.end_at
    from public.salon_closures sc
    cross join candidate_staff cs
    where sc.salon_id = p_salon_id
  )
  select c.staff_id, c.slot_start, c.slot_end
  from candidates c
  where c.slot_start >= now() + make_interval(mins => v_salon.min_booking_notice_minutes)
    and not exists (
      select 1 from busy b
      where b.staff_id = c.staff_id
        and c.slot_start < b.busy_end
        and b.busy_start < c.slot_end
    )
  order by c.slot_start, c.staff_id;
end;
$$;

grant execute on function public.get_available_slots_multi(uuid, uuid[], date, uuid) to anon, authenticated;

-- create_public_booking now takes a list of service ids. The first becomes
-- the row's service_id, the rest go in extra_service_ids.
drop function if exists public.create_public_booking(text, uuid, date, timestamptz, text, text, uuid, text);

create or replace function public.create_public_booking(
  p_slug text,
  p_service_ids uuid[],
  p_date date,
  p_slot_start timestamptz,
  p_client_name text,
  p_client_phone text,
  p_staff_id uuid default null,
  p_honeypot text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_salon public.salons;
  v_staff_id uuid;
  v_total_duration_minutes integer;
  v_total_price_da integer;
  v_service_names text;
  v_slot_end timestamptz;
  v_client_id uuid;
  v_appointment public.appointments;
  v_active_count integer;
  v_status public.appointment_status;
  v_service_count integer;
begin
  if p_honeypot is not null and p_honeypot <> '' then
    raise exception 'invalid submission' using errcode = 'P0001';
  end if;

  if p_client_name is null or btrim(p_client_name) = '' then
    raise exception 'client name is required' using errcode = 'P0001';
  end if;
  if p_client_phone is null or btrim(p_client_phone) !~ '^[0-9+ ]{8,20}$' then
    raise exception 'invalid phone number' using errcode = 'P0001';
  end if;

  v_service_count := coalesce(array_length(p_service_ids, 1), 0);
  if v_service_count = 0 then
    raise exception 'at least one service is required' using errcode = 'P0001';
  end if;

  select * into v_salon from public.salons where slug = p_slug and status = 'active';
  if not found then
    raise exception 'salon not available' using errcode = 'P0002';
  end if;
  if v_salon.subscription_paid_until is not null and v_salon.subscription_paid_until < current_date then
    raise exception 'salon subscription expired' using errcode = 'P0002';
  end if;

  select sum(s.duration_minutes)::int, sum(s.price_da)::int, string_agg(s.name, ', ' order by s.name)
  into v_total_duration_minutes, v_total_price_da, v_service_names
  from public.services s
  where s.id = any(p_service_ids) and s.salon_id = v_salon.id and s.active = true;

  if v_total_duration_minutes is null or (select count(*) from unnest(p_service_ids)) <> v_service_count then
    raise exception 'service not available' using errcode = 'P0002';
  end if;

  v_slot_end := p_slot_start + make_interval(mins => v_total_duration_minutes);

  select count(*) into v_active_count
  from public.appointments a
  join public.clients c on c.id = a.client_id
  where a.salon_id = v_salon.id
    and c.phone = btrim(p_client_phone)
    and a.status in ('pending', 'confirmed')
    and a.starts_at > now();
  if v_active_count >= 3 then
    raise exception 'too many active bookings for this phone number' using errcode = 'P0003';
  end if;

  select g.staff_id into v_staff_id
  from public.get_available_slots_multi(v_salon.id, p_service_ids, p_date, p_staff_id) g
  where g.slot_start = p_slot_start
  order by g.staff_id
  limit 1;

  if v_staff_id is null then
    raise exception 'slot no longer available' using errcode = 'P0002';
  end if;

  insert into public.clients (salon_id, name, phone)
  values (v_salon.id, btrim(p_client_name), btrim(p_client_phone))
  on conflict (salon_id, phone) do update set name = excluded.name
  returning id into v_client_id;

  v_status := case when v_salon.confirmation_mode = 'automatic' then 'confirmed' else 'pending' end;

  insert into public.appointments (
    salon_id, staff_id, service_id, extra_service_ids, client_id, starts_at, ends_at, status, source
  ) values (
    v_salon.id, v_staff_id, p_service_ids[1], p_service_ids[2:array_upper(p_service_ids, 1)],
    v_client_id, p_slot_start, v_slot_end, v_status, 'public'
  )
  returning * into v_appointment;

  insert into public.notifications (salon_id, appointment_id, type, message)
  values (
    v_salon.id,
    v_appointment.id,
    'new_booking',
    format(
      'Nouvelle réservation : %s — %s (%s DA) le %s à %s',
      btrim(p_client_name),
      v_service_names,
      v_total_price_da,
      to_char(p_slot_start at time zone v_salon.timezone, 'DD/MM/YYYY'),
      to_char(p_slot_start at time zone v_salon.timezone, 'HH24:MI')
    )
  );

  return jsonb_build_object(
    'id', v_appointment.id,
    'status', v_appointment.status,
    'starts_at', v_appointment.starts_at,
    'ends_at', v_appointment.ends_at,
    'cancel_token', v_appointment.cancel_token,
    'total_price_da', v_total_price_da
  );
end;
$$;

grant execute on function public.create_public_booking(text, uuid[], date, timestamptz, text, text, uuid, text) to anon, authenticated;

-- get_booking_by_token now returns every service on the appointment plus
-- the total price, instead of a single service name.
create or replace function public.get_booking_by_token(p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_row record;
  v_can_modify boolean;
  v_services jsonb;
  v_total_price_da integer;
begin
  select
    a.status, a.starts_at, a.ends_at, a.service_id, a.extra_service_ids,
    st.display_name as staff_name,
    sa.name as salon_name, sa.slug as salon_slug, sa.cancellation_window_hours,
    c.name as client_name
  into v_row
  from public.appointments a
  join public.staff st on st.id = a.staff_id
  join public.salons sa on sa.id = a.salon_id
  join public.clients c on c.id = a.client_id
  where a.cancel_token = p_token;

  if not found then
    return null;
  end if;

  select
    coalesce(jsonb_agg(jsonb_build_object('name', s.name, 'price_da', s.price_da) order by s.name), '[]'::jsonb),
    sum(s.price_da)
  into v_services, v_total_price_da
  from public.services s
  where s.id = any(array_cat(array[v_row.service_id], v_row.extra_service_ids));

  v_can_modify := v_row.status in ('pending', 'confirmed')
    and v_row.starts_at > now() + make_interval(hours => v_row.cancellation_window_hours);

  return jsonb_build_object(
    'status', v_row.status,
    'starts_at', v_row.starts_at,
    'ends_at', v_row.ends_at,
    'services', v_services,
    'total_price_da', v_total_price_da,
    'staff_name', v_row.staff_name,
    'salon_name', v_row.salon_name,
    'salon_slug', v_row.salon_slug,
    'client_name', v_row.client_name,
    'can_modify', v_can_modify
  );
end;
$$;

grant execute on function public.get_booking_by_token(uuid) to anon, authenticated;

-- cancel/reschedule notifications now mention every service and the total
-- price rather than a single service name.
create or replace function public.cancel_booking_by_token(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_salon public.salons;
  v_client public.clients;
  v_service_names text;
  v_total_price_da integer;
begin
  select * into v_appt from public.appointments where cancel_token = p_token;
  if not found then
    raise exception 'booking not found' using errcode = 'P0002';
  end if;
  if v_appt.status not in ('pending', 'confirmed') then
    raise exception 'booking cannot be cancelled' using errcode = 'P0002';
  end if;

  select * into v_salon from public.salons where id = v_appt.salon_id;

  if v_appt.starts_at <= now() + make_interval(hours => v_salon.cancellation_window_hours) then
    raise exception 'cancellation window has passed' using errcode = 'P0002';
  end if;

  update public.appointments set status = 'cancelled' where id = v_appt.id;

  select string_agg(s.name, ', ' order by s.name), sum(s.price_da)
  into v_service_names, v_total_price_da
  from public.services s
  where s.id = any(array_cat(array[v_appt.service_id], v_appt.extra_service_ids));
  select * into v_client from public.clients where id = v_appt.client_id;

  insert into public.notifications (salon_id, appointment_id, type, message)
  values (
    v_salon.id,
    v_appt.id,
    'cancelled',
    format(
      'Réservation annulée : %s — %s (%s DA) le %s à %s',
      v_client.name,
      v_service_names,
      v_total_price_da,
      to_char(v_appt.starts_at at time zone v_salon.timezone, 'DD/MM/YYYY'),
      to_char(v_appt.starts_at at time zone v_salon.timezone, 'HH24:MI')
    )
  );

  return true;
end;
$$;

grant execute on function public.cancel_booking_by_token(uuid) to anon, authenticated;

create or replace function public.reschedule_booking_by_token(
  p_token uuid,
  p_new_date date,
  p_new_start timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_salon public.salons;
  v_client public.clients;
  v_total_duration_minutes integer;
  v_service_names text;
  v_total_price_da integer;
  v_new_end timestamptz;
  v_available boolean;
begin
  select * into v_appt from public.appointments where cancel_token = p_token;
  if not found then
    raise exception 'booking not found' using errcode = 'P0002';
  end if;
  if v_appt.status not in ('pending', 'confirmed') then
    raise exception 'booking cannot be modified' using errcode = 'P0002';
  end if;

  select * into v_salon from public.salons where id = v_appt.salon_id;
  if v_appt.starts_at <= now() + make_interval(hours => v_salon.cancellation_window_hours) then
    raise exception 'modification window has passed' using errcode = 'P0002';
  end if;

  select sum(s.duration_minutes)::int into v_total_duration_minutes
  from public.services s
  where s.id = any(array_cat(array[v_appt.service_id], v_appt.extra_service_ids));
  v_new_end := p_new_start + make_interval(mins => v_total_duration_minutes);

  update public.appointments set status = 'cancelled' where id = v_appt.id;

  select exists (
    select 1
    from public.get_available_slots_multi(
      v_salon.id, array_cat(array[v_appt.service_id], v_appt.extra_service_ids), p_new_date, v_appt.staff_id
    ) g
    where g.slot_start = p_new_start
  ) into v_available;

  if not v_available then
    update public.appointments set status = v_appt.status where id = v_appt.id;
    raise exception 'slot no longer available' using errcode = 'P0002';
  end if;

  update public.appointments
  set starts_at = p_new_start, ends_at = v_new_end, status = v_appt.status
  where id = v_appt.id
  returning * into v_appt;

  select string_agg(s.name, ', ' order by s.name), sum(s.price_da)
  into v_service_names, v_total_price_da
  from public.services s
  where s.id = any(array_cat(array[v_appt.service_id], v_appt.extra_service_ids));
  select * into v_client from public.clients where id = v_appt.client_id;

  insert into public.notifications (salon_id, appointment_id, type, message)
  values (
    v_salon.id,
    v_appt.id,
    'rescheduled',
    format(
      'Rendez-vous déplacé : %s — %s (%s DA) au %s à %s',
      v_client.name,
      v_service_names,
      v_total_price_da,
      to_char(v_appt.starts_at at time zone v_salon.timezone, 'DD/MM/YYYY'),
      to_char(v_appt.starts_at at time zone v_salon.timezone, 'HH24:MI')
    )
  );

  return jsonb_build_object('starts_at', v_appt.starts_at, 'ends_at', v_appt.ends_at);
end;
$$;

grant execute on function public.reschedule_booking_by_token(uuid, date, timestamptz) to anon, authenticated;
