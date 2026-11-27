-- Automatically track no-shows on the client record whenever an
-- appointment's status is changed to 'no_show' (and undo it if a status
-- change is corrected away from 'no_show').

create or replace function public.track_client_no_show()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'no_show' and old.status is distinct from 'no_show' then
    update public.clients set no_show_count = no_show_count + 1 where id = new.client_id;
  elsif old.status = 'no_show' and new.status is distinct from 'no_show' then
    update public.clients set no_show_count = greatest(no_show_count - 1, 0) where id = new.client_id;
  end if;
  return new;
end;
$$;

create trigger appointments_track_no_show
  after update of status on public.appointments
  for each row execute function public.track_client_no_show();
