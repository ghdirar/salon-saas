-- Demonstration seed: two realistic salons (one managed in French, one in
-- Arabic) with services, staff, working hours, clients and a few
-- appointments. Used for local development and manual QA — not run in CI.

-- Test password for every seeded account below: "Test1234!" (bcrypt-hashed
-- via pgcrypto, the same format Supabase Auth/GoTrue expects). Local
-- development and CI e2e tests only — never applied to a production seed.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, confirmation_token, recovery_token,
  email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000001',
   'authenticated', 'authenticated', 'superadmin@salon-saas.test',
   extensions.crypt('Test1234!', extensions.gen_salt('bf')), now(), '', '', '', '',
   '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000002',
   'authenticated', 'authenticated', 'owner@salon-elegance.test',
   extensions.crypt('Test1234!', extensions.gen_salt('bf')), now(), '', '', '', '',
   '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000003',
   'authenticated', 'authenticated', 'owner@salon-anaka.test',
   extensions.crypt('Test1234!', extensions.gen_salt('bf')), now(), '', '', '', '',
   '{"provider":"email","providers":["email"]}', '{}', now(), now())
on conflict (id) do nothing;

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
   '{"sub":"10000000-0000-0000-0000-000000000001","email":"superadmin@salon-saas.test"}', 'email', now(), now(), now()),
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002',
   '{"sub":"10000000-0000-0000-0000-000000000002","email":"owner@salon-elegance.test"}', 'email', now(), now(), now()),
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003',
   '{"sub":"10000000-0000-0000-0000-000000000003","email":"owner@salon-anaka.test"}', 'email', now(), now(), now())
on conflict do nothing;

insert into public.super_admins (user_id) values
  ('10000000-0000-0000-0000-000000000001')
on conflict do nothing;

insert into public.salons (
  id, slug, name, salon_type, logo_url, primary_color, address, phone,
  timezone, min_booking_notice_minutes, cancellation_window_hours,
  confirmation_mode, subscription_paid_until
) values (
  '20000000-0000-0000-0000-000000000001', 'salon-elegance', 'Salon Élégance',
  'femmes', null, '#7c3aed', '12 rue Didouche Mourad, Alger', '0550123456',
  'Africa/Algiers', 60, 4, 'automatic', (current_date + interval '60 days')
), (
  '20000000-0000-0000-0000-000000000002', 'salon-anaka', 'صالون الأناقة',
  'femmes', null, '#db2777', '5 شارع العربي بن مهيدي، وهران', '0661234567',
  'Africa/Algiers', 30, 2, 'manual', (current_date + interval '15 days')
)
on conflict (id) do nothing;

insert into public.salon_members (salon_id, user_id, role) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'owner'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', 'owner')
on conflict do nothing;

insert into public.services (id, salon_id, name, category, price_da, duration_minutes) values
  ('21000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Coupe femme', 'Coupe', 1200, 45),
  ('21000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Brushing', 'Coiffage', 800, 30),
  ('21000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'Coloration', 'Couleur', 3000, 90),
  ('21000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000001', 'Chignon mariée', 'Coiffage événementiel', 4500, 90),
  ('21000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', 'قص الشعر', 'قص', 1000, 40),
  ('21000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000002', 'صبغة', 'صبغ', 3500, 100)
on conflict (id) do nothing;

-- Monday (1) to Saturday (6), 9h-18h; closed Sunday (0).
insert into public.salon_opening_hours (salon_id, weekday, is_closed, open_time, close_time)
select s.id, wd, (wd = 0), '09:00', '18:00'
from public.salons s, generate_series(0, 6) as wd
where s.id in (
  '20000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000002'
)
on conflict do nothing;

insert into public.staff (id, salon_id, display_name) values
  ('22000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Nadia'),
  ('22000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Samira'),
  ('22000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', 'ليلى'),
  ('22000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', 'سارة')
on conflict (id) do nothing;

insert into public.staff_services (staff_id, service_id) values
  ('22000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000001'),
  ('22000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000002'),
  ('22000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000006'),
  ('22000000-0000-0000-0000-000000000002', '21000000-0000-0000-0000-000000000001'),
  ('22000000-0000-0000-0000-000000000002', '21000000-0000-0000-0000-000000000003'),
  ('22000000-0000-0000-0000-000000000003', '21000000-0000-0000-0000-000000000004'),
  ('22000000-0000-0000-0000-000000000004', '21000000-0000-0000-0000-000000000004'),
  ('22000000-0000-0000-0000-000000000004', '21000000-0000-0000-0000-000000000005')
on conflict do nothing;

-- Monday (1) to Saturday (6), 9h-18h, for every staff member.
insert into public.staff_working_hours (staff_id, weekday, start_time, end_time)
select s.id, wd, '09:00', '18:00'
from public.staff s, generate_series(1, 6) as wd
on conflict do nothing;

insert into public.clients (id, salon_id, name, phone, notes) values
  ('23000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Amira Benali', '0770000001', 'Préfère Nadia'),
  ('23000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Sarah Saadi', '0770000002', null),
  ('23000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', 'أمينة شريف', '0660000001', null),
  ('23000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', 'نور الهدى', '0660000002', 'حساسية من بعض المنتجات')
on conflict (id) do nothing;

insert into public.message_templates (salon_id, channel, event, language, body_template) values
  ('20000000-0000-0000-0000-000000000001', 'whatsapp', 'reminder', 'fr',
   'Bonjour {{client_name}}, rappel de votre rendez-vous chez {{salon_name}} le {{date}} à {{time}}.'),
  ('20000000-0000-0000-0000-000000000001', 'whatsapp', 'confirmation', 'fr',
   'Votre rendez-vous chez {{salon_name}} le {{date}} à {{time}} est confirmé.'),
  ('20000000-0000-0000-0000-000000000002', 'whatsapp', 'reminder', 'ar',
   'مرحبا {{client_name}}، تذكير بموعدك في {{salon_name}} يوم {{date}} الساعة {{time}}.'),
  ('20000000-0000-0000-0000-000000000002', 'whatsapp', 'confirmation', 'ar',
   'تم تأكيد موعدك في {{salon_name}} يوم {{date}} الساعة {{time}}.')
on conflict do nothing;

insert into public.appointments (
  salon_id, staff_id, service_id, client_id, starts_at, ends_at, status, source
) values (
  '20000000-0000-0000-0000-000000000001',
  '22000000-0000-0000-0000-000000000001',
  '21000000-0000-0000-0000-000000000001',
  '23000000-0000-0000-0000-000000000001',
  (current_date + 1 + time '10:00') at time zone 'Africa/Algiers',
  (current_date + 1 + time '10:30') at time zone 'Africa/Algiers',
  'confirmed', 'public'
), (
  '20000000-0000-0000-0000-000000000002',
  '22000000-0000-0000-0000-000000000003',
  '21000000-0000-0000-0000-000000000004',
  '23000000-0000-0000-0000-000000000003',
  (current_date + 1 + time '11:00') at time zone 'Africa/Algiers',
  (current_date + 1 + time '11:40') at time zone 'Africa/Algiers',
  'pending', 'public'
)
on conflict do nothing;
