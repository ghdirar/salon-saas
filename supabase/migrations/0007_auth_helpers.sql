-- Callable helpers for the frontend auth layer: a signed-in user needs to
-- know whether they are a super admin and which salons they belong to.

grant execute on function public.is_salon_member(uuid) to authenticated;
grant execute on function public.salon_role(uuid) to authenticated;
grant execute on function public.is_super_admin() to authenticated;

create or replace function public.my_memberships()
returns table (
  salon_id uuid,
  salon_slug text,
  salon_name text,
  role public.salon_member_role
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, s.slug, s.name, m.role
  from public.salon_members m
  join public.salons s on s.id = m.salon_id
  where m.user_id = auth.uid();
$$;

grant execute on function public.my_memberships() to authenticated;
