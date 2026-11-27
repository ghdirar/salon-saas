-- A salon whose subscription has expired (or that a super admin has
-- suspended) goes read-only: members can still see their data, but cannot
-- write to it. The public booking page already reflects this via
-- get_public_salon's booking_enabled flag (Phase 6) — this migration
-- enforces the same rule at the database level for the salon dashboard.

create or replace function public.is_salon_writable(p_salon_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.salons s
    where s.id = p_salon_id
      and s.status = 'active'
      and (s.subscription_paid_until is null or s.subscription_paid_until >= current_date)
  );
$$;

grant execute on function public.is_salon_writable(uuid) to authenticated;

-- salons: an owner may only update their own salon's settings while writable.
drop policy salons_update on public.salons;
create policy salons_update on public.salons
  for update using (
    (public.salon_role(id) = 'owner' and public.is_salon_writable(id))
    or public.is_super_admin()
  );

drop policy salon_members_write on public.salon_members;
create policy salon_members_write on public.salon_members
  for all using (
    (public.salon_role(salon_id) = 'owner' and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.salon_role(salon_id) = 'owner' and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy services_write on public.services;
create policy services_write on public.services
  for all using (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy staff_write on public.staff;
create policy staff_write on public.staff
  for all using (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy staff_services_write on public.staff_services;
create policy staff_services_write on public.staff_services
  for all using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id
        and ((public.is_salon_member(s.salon_id) and public.is_salon_writable(s.salon_id))
          or public.is_super_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff s
      where s.id = staff_id
        and ((public.is_salon_member(s.salon_id) and public.is_salon_writable(s.salon_id))
          or public.is_super_admin())
    )
  );

drop policy staff_working_hours_write on public.staff_working_hours;
create policy staff_working_hours_write on public.staff_working_hours
  for all using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id
        and ((public.is_salon_member(s.salon_id) and public.is_salon_writable(s.salon_id))
          or public.is_super_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff s
      where s.id = staff_id
        and ((public.is_salon_member(s.salon_id) and public.is_salon_writable(s.salon_id))
          or public.is_super_admin())
    )
  );

drop policy staff_time_off_write on public.staff_time_off;
create policy staff_time_off_write on public.staff_time_off
  for all using (
    exists (
      select 1 from public.staff s
      where s.id = staff_id
        and ((public.is_salon_member(s.salon_id) and public.is_salon_writable(s.salon_id))
          or public.is_super_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff s
      where s.id = staff_id
        and ((public.is_salon_member(s.salon_id) and public.is_salon_writable(s.salon_id))
          or public.is_super_admin())
    )
  );

drop policy salon_closures_write on public.salon_closures;
create policy salon_closures_write on public.salon_closures
  for all using (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy clients_write on public.clients;
create policy clients_write on public.clients
  for all using (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy appointments_write on public.appointments;
create policy appointments_write on public.appointments
  for all using (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy message_templates_write on public.message_templates;
create policy message_templates_write on public.message_templates
  for all using (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.is_salon_member(salon_id) and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );

drop policy salon_opening_hours_write on public.salon_opening_hours;
create policy salon_opening_hours_write on public.salon_opening_hours
  for all using (
    (public.salon_role(salon_id) = 'owner' and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  )
  with check (
    (public.salon_role(salon_id) = 'owner' and public.is_salon_writable(salon_id))
    or public.is_super_admin()
  );
