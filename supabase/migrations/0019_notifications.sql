-- In-app notifications for salon staff: a row is created whenever a
-- *client* books, cancels, or reschedules an appointment through the
-- public booking flow (create_public_booking / cancel_booking_by_token /
-- reschedule_booking_by_token) — not for staff-driven changes made from
-- the dashboard, which the staff member already knows about.

create type public.notification_type as enum ('new_booking', 'cancelled', 'rescheduled');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  type public.notification_type not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_salon_idx on public.notifications (salon_id, created_at desc);

alter table public.notifications enable row level security;

create policy notifications_select on public.notifications
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());

create policy notifications_update on public.notifications
  for update using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

alter publication supabase_realtime add table public.notifications;

-- Re-create the three client-facing booking RPCs to also log a
-- notification. Signatures are unchanged.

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

  insert into public.appointments (
    salon_id, staff_id, service_id, client_id, starts_at, ends_at, status, source
  ) values (
    v_salon.id, v_staff_id, p_service_id, v_client_id, p_slot_start, v_slot_end, v_status, 'public'
  )
  returning * into v_appointment;

  insert into public.notifications (salon_id, appointment_id, type, message)
  values (
    v_salon.id,
    v_appointment.id,
    'new_booking',
    format(
      'Nouvelle réservation : %s — %s le %s à %s',
      btrim(p_client_name),
      v_service.name,
      to_char(p_slot_start at time zone v_salon.timezone, 'DD/MM/YYYY'),
      to_char(p_slot_start at time zone v_salon.timezone, 'HH24:MI')
    )
  );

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

create or replace function public.cancel_booking_by_token(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_salon public.salons;
  v_service public.services;
  v_client public.clients;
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

  select * into v_service from public.services where id = v_appt.service_id;
  select * into v_client from public.clients where id = v_appt.client_id;

  insert into public.notifications (salon_id, appointment_id, type, message)
  values (
    v_salon.id,
    v_appt.id,
    'cancelled',
    format(
      'Réservation annulée : %s — %s le %s à %s',
      v_client.name,
      v_service.name,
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
  v_service public.services;
  v_client public.clients;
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

  select * into v_client from public.clients where id = v_appt.client_id;

  insert into public.notifications (salon_id, appointment_id, type, message)
  values (
    v_salon.id,
    v_appt.id,
    'rescheduled',
    format(
      'Rendez-vous déplacé : %s — %s au %s à %s',
      v_client.name,
      v_service.name,
      to_char(v_appt.starts_at at time zone v_salon.timezone, 'DD/MM/YYYY'),
      to_char(v_appt.starts_at at time zone v_salon.timezone, 'HH24:MI')
    )
  );

  return jsonb_build_object('starts_at', v_appt.starts_at, 'ends_at', v_appt.ends_at);
end;
$$;

grant execute on function public.reschedule_booking_by_token(uuid, date, timestamptz) to anon, authenticated;
