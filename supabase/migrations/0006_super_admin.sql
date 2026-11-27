-- Super admin space: only a super admin may change a salon's status or
-- subscription expiry, even though an owner can update the rest of their
-- salon's settings (RLS alone is row-level, not column-level, so this is
-- enforced with a trigger).

create or replace function public.protect_salon_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if public.is_super_admin() then
    return new;
  end if;

  if new.status is distinct from old.status
     or new.subscription_paid_until is distinct from old.subscription_paid_until then
    raise exception 'Only a super admin can change status or subscription_paid_until'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger salons_protect_admin_fields
  before update on public.salons
  for each row execute function public.protect_salon_admin_fields();

-- Default seed catalogue applied when a super admin creates a new salon,
-- varying by salon type (femmes / hommes / mixte / barbier).
create or replace function public.seed_new_salon(p_salon_id uuid, p_salon_type public.salon_type)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Monday (1) to Saturday (6), 09:00-18:00; closed Sunday (0).
  insert into public.salon_opening_hours (salon_id, weekday, is_closed, open_time, close_time)
  select p_salon_id, wd, (wd = 0), '09:00', '18:00'
  from generate_series(0, 6) as wd;

  if p_salon_type = 'hommes' then
    insert into public.services (salon_id, name, category, price_da, duration_minutes) values
      (p_salon_id, 'Coupe homme', 'Coupe', 800, 30),
      (p_salon_id, 'Coupe + barbe', 'Coupe', 1200, 45),
      (p_salon_id, 'Rasage', 'Rasage', 600, 20);
  elsif p_salon_type = 'femmes' then
    insert into public.services (salon_id, name, category, price_da, duration_minutes) values
      (p_salon_id, 'Coupe femme', 'Coupe', 1200, 45),
      (p_salon_id, 'Brushing', 'Coiffage', 800, 30),
      (p_salon_id, 'Coloration', 'Couleur', 3000, 90);
  elsif p_salon_type = 'barbier' then
    insert into public.services (salon_id, name, category, price_da, duration_minutes) values
      (p_salon_id, 'Coupe barbier', 'Coupe', 1000, 30),
      (p_salon_id, 'Rasage traditionnel', 'Rasage', 900, 30),
      (p_salon_id, 'Taille de barbe', 'Barbe', 500, 15);
  else -- mixte
    insert into public.services (salon_id, name, category, price_da, duration_minutes) values
      (p_salon_id, 'Coupe homme', 'Coupe', 800, 30),
      (p_salon_id, 'Coupe femme', 'Coupe', 1200, 45),
      (p_salon_id, 'Brushing', 'Coiffage', 800, 30);
  end if;
end;
$$;

create or replace function public.create_salon(
  p_slug text,
  p_name text,
  p_salon_type public.salon_type,
  p_owner_user_id uuid default null,
  p_subscription_months integer default 1
)
returns public.salons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_salon public.salons;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can create a salon' using errcode = '42501';
  end if;

  insert into public.salons (slug, name, salon_type, subscription_paid_until)
  values (p_slug, p_name, p_salon_type, current_date + (p_subscription_months || ' months')::interval)
  returning * into v_salon;

  perform public.seed_new_salon(v_salon.id, p_salon_type);

  if p_owner_user_id is not null then
    insert into public.salon_members (salon_id, user_id, role)
    values (v_salon.id, p_owner_user_id, 'owner');
  end if;

  return v_salon;
end;
$$;

create or replace function public.set_salon_status(p_salon_id uuid, p_status public.salon_status)
returns public.salons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_salon public.salons;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can change a salon status' using errcode = '42501';
  end if;

  update public.salons set status = p_status where id = p_salon_id
  returning * into v_salon;

  return v_salon;
end;
$$;

create or replace function public.set_salon_subscription(p_salon_id uuid, p_paid_until date)
returns public.salons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_salon public.salons;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can change a salon subscription' using errcode = '42501';
  end if;

  update public.salons set subscription_paid_until = p_paid_until where id = p_salon_id
  returning * into v_salon;

  insert into public.subscriptions (salon_id, paid_until) values (p_salon_id, p_paid_until);

  return v_salon;
end;
$$;

grant execute on function public.create_salon(text, text, public.salon_type, uuid, integer) to authenticated;
grant execute on function public.set_salon_status(uuid, public.salon_status) to authenticated;
grant execute on function public.set_salon_subscription(uuid, date) to authenticated;
