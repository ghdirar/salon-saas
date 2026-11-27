-- Public RPC computing every available appointment slot for a service on a
-- given local calendar date, optionally restricted to one staff member.
-- Mirrors the algorithm implemented and unit-tested in TypeScript at
-- src/lib/slotEngine.ts (salon hours ∩ staff hours, minus busy ranges:
-- existing appointments, staff time off, salon closures), so the public
-- booking page (Phase 6) and this RPC agree on what "available" means.

create or replace function public.get_available_slots(
  p_salon_id uuid,
  p_service_id uuid,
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
  v_service public.services;
  v_weekday smallint;
  v_duration interval;
  v_step interval := interval '15 minutes';
begin
  select * into v_salon from public.salons where id = p_salon_id and status = 'active';
  if not found then
    return;
  end if;

  select * into v_service from public.services
  where id = p_service_id and salon_id = p_salon_id and active = true;
  if not found then
    return;
  end if;

  v_duration := make_interval(mins => v_service.duration_minutes);
  -- p_date is the local calendar date the client picked, in the salon's
  -- timezone, so the weekday is read straight off it (no tz conversion).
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
    join public.staff_services ss on ss.staff_id = s.id and ss.service_id = p_service_id
    where s.salon_id = p_salon_id
      and s.active
      and (p_staff_id is null or s.id = p_staff_id)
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

grant execute on function public.get_available_slots(uuid, uuid, date, uuid) to anon, authenticated;
