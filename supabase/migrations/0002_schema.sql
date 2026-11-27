-- Core multi-tenant schema.

create type public.salon_member_role as enum ('owner', 'staff', 'reception');
create type public.salon_status as enum ('active', 'suspended');
create type public.salon_type as enum ('femmes', 'hommes', 'mixte', 'barbier');
create type public.confirmation_mode as enum ('automatic', 'manual');
create type public.appointment_status as enum (
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no_show'
);
create type public.appointment_source as enum ('public', 'manual');
create type public.message_channel as enum ('whatsapp', 'sms');
create type public.message_event as enum ('reminder', 'confirmation');

create table public.salons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  salon_type public.salon_type not null default 'mixte',
  status public.salon_status not null default 'active',
  logo_url text,
  primary_color text not null default '#7c3aed',
  address text,
  phone text,
  timezone text not null default 'Africa/Algiers',
  min_booking_notice_minutes integer not null default 30,
  cancellation_window_hours integer not null default 2,
  confirmation_mode public.confirmation_mode not null default 'automatic',
  subscription_paid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.salon_members (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.salon_member_role not null,
  created_at timestamptz not null default now(),
  unique (salon_id, user_id)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  name text not null,
  category text,
  price_da integer not null check (price_da >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.staff_services (
  staff_id uuid not null references public.staff (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (staff_id, service_id)
);

create table public.staff_working_hours (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);

create table public.staff_time_off (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text,
  check (end_at > start_at)
);

create table public.salon_closures (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text,
  check (end_at > start_at)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  name text not null,
  phone text not null,
  notes text,
  no_show_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (salon_id, phone)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  staff_id uuid not null references public.staff (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  client_id uuid not null references public.clients (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'pending',
  source public.appointment_source not null default 'manual',
  cancel_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (cancel_token),
  -- A staff member cannot have two overlapping, still-active appointments.
  -- Cancelled/no-show appointments free up the slot.
  constraint appointments_no_overlap exclude using gist (
    staff_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status not in ('cancelled', 'no_show'))
);

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  channel public.message_channel not null default 'whatsapp',
  event public.message_event not null,
  language text not null default 'fr',
  body_template text not null,
  unique (salon_id, channel, event, language)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  paid_until date not null,
  amount_da integer,
  note text,
  created_at timestamptz not null default now()
);

create table public.super_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Helpful indexes for the hot paths (agenda lookups, slot computation).
create index appointments_salon_day_idx on public.appointments (salon_id, starts_at);
create index appointments_staff_day_idx on public.appointments (staff_id, starts_at);
create index clients_salon_phone_idx on public.clients (salon_id, phone);
create index salon_members_user_idx on public.salon_members (user_id);
