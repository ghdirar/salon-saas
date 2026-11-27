-- Public-facing RPCs for the booking page (Phase 6). The public never
-- touches tables directly — only these SECURITY DEFINER functions, each
-- scoped to exactly what an anonymous visitor needs.

create or replace function public.get_public_salon(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_salon public.salons;
  v_result jsonb;
begin
  select * into v_salon from public.salons where slug = p_slug;
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'id', v_salon.id,
    'slug', v_salon.slug,
    'name', v_salon.name,
    'salon_type', v_salon.salon_type,
    'logo_url', v_salon.logo_url,
    'primary_color', v_salon.primary_color,
    'address', v_salon.address,
    'phone', v_salon.phone,
    'timezone', v_salon.timezone,
    'min_booking_notice_minutes', v_salon.min_booking_notice_minutes,
    'cancellation_window_hours', v_salon.cancellation_window_hours,
    'booking_enabled', (
      v_salon.status = 'active'
      and (v_salon.subscription_paid_until is null or v_salon.subscription_paid_until >= current_date)
    ),
    'opening_hours', coalesce((
      select jsonb_agg(jsonb_build_object(
        'weekday', oh.weekday, 'is_closed', oh.is_closed,
        'open_time', oh.open_time, 'close_time', oh.close_time
      ) order by oh.weekday)
      from public.salon_opening_hours oh where oh.salon_id = v_salon.id
    ), '[]'::jsonb),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'category', s.category,
        'price_da', s.price_da, 'duration_minutes', s.duration_minutes
      ) order by s.name)
      from public.services s where s.salon_id = v_salon.id and s.active
    ), '[]'::jsonb),
    'staff', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', st.id,
        'display_name', st.display_name,
        'service_ids', (
          select coalesce(jsonb_agg(ss.service_id), '[]'::jsonb)
          from public.staff_services ss where ss.staff_id = st.id
        )
      ) order by st.display_name)
      from public.staff st where st.salon_id = v_salon.id and st.active
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_public_salon(text) to anon, authenticated;

create or replace function public.create_public_booking(
  p_slug text,
  p_service_id uuid,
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
  v_service public.services;
  v_staff_id uuid;
  v_slot_end timestamptz;
  v_client_id uuid;
  v_appointment public.appointments;
  v_active_count integer;
  v_status public.appointment_status;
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

  select * into v_salon from public.salons where slug = p_slug and status = 'active';
  if not found then
    raise exception 'salon not available' using errcode = 'P0002';
  end if;
  if v_salon.subscription_paid_until is not null and v_salon.subscription_paid_until < current_date then
    raise exception 'salon subscription expired' using errcode = 'P0002';
  end if;

  select * into v_service from public.services
  where id = p_service_id and salon_id = v_salon.id and active = true;
  if not found then
    raise exception 'service not available' using errcode = 'P0002';
  end if;

  v_slot_end := p_slot_start + make_interval(mins => v_service.duration_minutes);

  -- Anti-spam: cap active future bookings per phone number at this salon.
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

  -- Re-validate against the exact same availability computation the public
  -- page used to offer this slot (salon/staff hours, time off, closures,
  -- existing appointments, minimum notice) — never trust the client's pick.
  select g.staff_id into v_staff_id
  from public.get_available_slots(v_salon.id, p_service_id, p_date, p_staff_id) g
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

  -- The exclusion constraint on appointments is the final guard: even if two
  -- public requests race for the same staff/slot, only one insert succeeds.
  insert into public.appointments (
    salon_id, staff_id, service_id, client_id, starts_at, ends_at, status, source
  ) values (
    v_salon.id, v_staff_id, p_service_id, v_client_id, p_slot_start, v_slot_end, v_status, 'public'
  )
  returning * into v_appointment;

  return jsonb_build_object(
    'id', v_appointment.id,
    'status', v_appointment.status,
    'starts_at', v_appointment.starts_at,
    'ends_at', v_appointment.ends_at,
    'cancel_token', v_appointment.cancel_token
  );
end;
$$;

grant execute on function public.create_public_booking(text, uuid, date, timestamptz, text, text, uuid, text) to anon, authenticated;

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
begin
  select
    a.status, a.starts_at, a.ends_at,
    sv.name as service_name, st.display_name as staff_name,
    sa.name as salon_name, sa.slug as salon_slug, sa.cancellation_window_hours,
    c.name as client_name
  into v_row
  from public.appointments a
  join public.services sv on sv.id = a.service_id
  join public.staff st on st.id = a.staff_id
  join public.salons sa on sa.id = a.salon_id
  join public.clients c on c.id = a.client_id
  where a.cancel_token = p_token;

  if not found then
    return null;
  end if;

  v_can_modify := v_row.status in ('pending', 'confirmed')
    and v_row.starts_at > now() + make_interval(hours => v_row.cancellation_window_hours);

  return jsonb_build_object(
    'status', v_row.status,
    'starts_at', v_row.starts_at,
    'ends_at', v_row.ends_at,
    'service_name', v_row.service_name,
    'staff_name', v_row.staff_name,
    'salon_name', v_row.salon_name,
    'salon_slug', v_row.salon_slug,
    'client_name', v_row.client_name,
    'can_modify', v_can_modify
  );
end;
$$;

grant execute on function public.get_booking_by_token(uuid) to anon, authenticated;

create or replace function public.cancel_booking_by_token(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_salon public.salons;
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
  v_service public.services;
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

  select * into v_service from public.services where id = v_appt.service_id;
  v_new_end := p_new_start + make_interval(mins => v_service.duration_minutes);

  -- The appointment being moved must not count as "busy" against itself.
  update public.appointments set status = 'cancelled' where id = v_appt.id;

  select exists (
    select 1
    from public.get_available_slots(v_salon.id, v_appt.service_id, p_new_date, v_appt.staff_id) g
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

  return jsonb_build_object('starts_at', v_appt.starts_at, 'ends_at', v_appt.ends_at);
end;
$$;

grant execute on function public.reschedule_booking_by_token(uuid, date, timestamptz) to anon, authenticated;
