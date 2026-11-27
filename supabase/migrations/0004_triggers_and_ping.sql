-- updated_at maintenance + the trivial keep-alive RPC used by the
-- GitHub Actions keepalive.yml workflow (anon-callable, read-only).

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger salons_set_updated_at
  before update on public.salons
  for each row execute function public.set_updated_at();

create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

create or replace function public.keepalive_ping()
returns boolean
language sql
stable
as $$
  select true;
$$;

grant execute on function public.keepalive_ping() to anon;
