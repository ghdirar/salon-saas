-- Weekly opening hours for a salon (distinct from staff_working_hours,
-- which schedules individual staff members, and from salon_closures,
-- which handles one-off exceptional closures such as holidays).

create table public.salon_opening_hours (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  is_closed boolean not null default false,
  open_time time,
  close_time time,
  unique (salon_id, weekday),
  check (is_closed or (open_time is not null and close_time is not null and close_time > open_time))
);

alter table public.salon_opening_hours enable row level security;

create policy salon_opening_hours_select on public.salon_opening_hours
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());

create policy salon_opening_hours_write on public.salon_opening_hours
  for all using (
    public.salon_role(salon_id) = 'owner' or public.is_super_admin()
  )
  with check (
    public.salon_role(salon_id) = 'owner' or public.is_super_admin()
  );
