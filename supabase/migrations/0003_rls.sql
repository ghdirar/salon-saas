-- Row Level Security: a user only ever sees data for salons they are a member of.
-- The public (anon, unauthenticated) never reads these tables directly — only
-- through SECURITY DEFINER RPCs added in later migrations.

create or replace function public.is_salon_member(p_salon_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.salon_members m
    where m.salon_id = p_salon_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.salon_role(p_salon_id uuid)
returns public.salon_member_role
language sql
stable
security definer
set search_path = public
as $$
  select m.role
  from public.salon_members m
  where m.salon_id = p_salon_id
    and m.user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.super_admins sa where sa.user_id = auth.uid()
  );
$$;

alter table public.salons enable row level security;
alter table public.salon_members enable row level security;
alter table public.services enable row level security;
alter table public.staff enable row level security;
alter table public.staff_services enable row level security;
alter table public.staff_working_hours enable row level security;
alter table public.staff_time_off enable row level security;
alter table public.salon_closures enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;
alter table public.message_templates enable row level security;
alter table public.subscriptions enable row level security;
alter table public.super_admins enable row level security;

-- salons: members read their own salon; super admins read/manage all;
-- only owners (or super admins) can update their salon's settings.
create policy salons_select on public.salons
  for select using (public.is_salon_member(id) or public.is_super_admin());

create policy salons_update on public.salons
  for update using (
    public.salon_role(id) = 'owner' or public.is_super_admin()
  );

create policy salons_insert_super_admin on public.salons
  for insert with check (public.is_super_admin());

create policy salons_delete_super_admin on public.salons
  for delete using (public.is_super_admin());

-- salon_members: members can see the roster of their own salon.
-- Only owners/super admins manage membership.
create policy salon_members_select on public.salon_members
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());

create policy salon_members_write on public.salon_members
  for all using (
    public.salon_role(salon_id) = 'owner' or public.is_super_admin()
  )
  with check (
    public.salon_role(salon_id) = 'owner' or public.is_super_admin()
  );

-- Generic pattern applied to every salon-scoped operational table:
-- members of the salon can read; owner/staff/reception can write
-- (reception is restricted further at the application/RPC layer where needed).
create policy services_select on public.services
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());
create policy services_write on public.services
  for all using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

create policy staff_select on public.staff
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());
create policy staff_write on public.staff
  for all using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

create policy staff_services_select on public.staff_services
  for select using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  );
create policy staff_services_write on public.staff_services
  for all using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  );

create policy staff_working_hours_select on public.staff_working_hours
  for select using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  );
create policy staff_working_hours_write on public.staff_working_hours
  for all using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  );

create policy staff_time_off_select on public.staff_time_off
  for select using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  );
create policy staff_time_off_write on public.staff_time_off
  for all using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff s
      where s.id = staff_id and (public.is_salon_member(s.salon_id) or public.is_super_admin())
    )
  );

create policy salon_closures_select on public.salon_closures
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());
create policy salon_closures_write on public.salon_closures
  for all using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

create policy clients_select on public.clients
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());
create policy clients_write on public.clients
  for all using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

create policy appointments_select on public.appointments
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());
create policy appointments_write on public.appointments
  for all using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

create policy message_templates_select on public.message_templates
  for select using (public.is_salon_member(salon_id) or public.is_super_admin());
create policy message_templates_write on public.message_templates
  for all using (public.is_salon_member(salon_id) or public.is_super_admin())
  with check (public.is_salon_member(salon_id) or public.is_super_admin());

-- subscriptions: only owners/super admins should see billing history.
create policy subscriptions_select on public.subscriptions
  for select using (
    public.salon_role(salon_id) = 'owner' or public.is_super_admin()
  );
create policy subscriptions_write on public.subscriptions
  for all using (public.is_super_admin())
  with check (public.is_super_admin());

-- super_admins: only visible/manageable by existing super admins.
create policy super_admins_select on public.super_admins
  for select using (public.is_super_admin());
create policy super_admins_write on public.super_admins
  for all using (public.is_super_admin())
  with check (public.is_super_admin());
