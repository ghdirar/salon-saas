-- Creating a salon via create_salon() leaves it ownerless when the owner's
-- auth account doesn't exist yet. This RPC lets a super admin attach an
-- owner (or any role) to a salon afterwards, by email, instead of requiring
-- a manual SQL insert in the Supabase dashboard every time.

create or replace function public.assign_salon_owner(
  p_salon_id uuid,
  p_owner_email text,
  p_role public.salon_member_role default 'owner'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can assign salon members' using errcode = '42501';
  end if;

  select id into v_user_id
  from auth.users
  where lower(email) = lower(p_owner_email)
  limit 1;

  if v_user_id is null then
    raise exception 'No account found for email %', p_owner_email using errcode = 'P0002';
  end if;

  insert into public.salon_members (salon_id, user_id, role)
  values (p_salon_id, v_user_id, p_role)
  on conflict (salon_id, user_id) do update set role = excluded.role;
end;
$$;

grant execute on function public.assign_salon_owner(uuid, text, public.salon_member_role) to authenticated;
