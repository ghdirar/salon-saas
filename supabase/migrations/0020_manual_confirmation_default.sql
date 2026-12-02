-- New salons now default to manual confirmation: a client's booking
-- stays "en attente" until the salon explicitly confirms it (rather than
-- being auto-confirmed), matching the requested workflow. Existing salons
-- are untouched — each owner can still choose "Automatique" in Settings.

alter table public.salons alter column confirmation_mode set default 'manual';
