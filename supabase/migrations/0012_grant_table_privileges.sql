-- Supabase's standard security model is: grant broad SQL-level table
-- privileges to anon/authenticated, then rely on Row Level Security (already
-- enabled on every table, with policies verified by the pgTAP suite) to
-- restrict which rows are actually visible/writable. Without this GRANT,
-- Postgres refuses the query before RLS is even evaluated
-- ("permission denied for table ..."), regardless of how permissive the
-- RLS policies are.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Apply the same grants automatically to any table/sequence created by
-- future migrations, so this never has to be repeated by hand.
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;
