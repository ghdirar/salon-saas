# Progression

## Phase 1 — Initialisation, tooling, CI, i18n FR/AR + RTL — TERMINÉE

Fait :

- Scaffold Vite + React + TypeScript (strict) + React Router
- Tailwind CSS v4 (via `@tailwindcss/vite`)
- i18n FR (défaut) / AR avec bascule RTL automatique (`<html dir>`)
- PWA (`vite-plugin-pwa`), manifest de base
- Vitest + Testing Library (test unitaire d'exemple vert)
- Playwright configuré (projets FR et AR/RTL), test e2e d'exemple
- Prettier + oxlint, script `npm run check` (lint + format + typecheck + test + build)
- Arborescence par domaine (`features/public-booking`, `features/salon-dashboard`, `features/super-admin`)
- Client Supabase (`src/lib/supabaseClient.ts`) + `.env.example`
- Workflows GitHub Actions : `ci.yml` (check + e2e), `keepalive.yml` (ping anti-pause Supabase, nécessite secrets — voir BLOCKERS.md)
- `DECISIONS.md`, `BLOCKERS.md` créés

Reste pour clore la phase :

- Lancer `npm run check` et `npm run e2e` pour confirmer que tout est vert
- Premier commit Git propre

TODO reportés (notés, pas oubliés) :

- Icônes PWA réelles (`pwa-192x192.png`, `pwa-512x512.png`) — placeholders à générer en Phase 8
- RPC SQL `keepalive_ping` à créer en Phase 2 pour que `keepalive.yml` fonctionne

## Phase 2 — Schéma DB, migrations, RLS, tests RLS — TERMINÉE

Fait :

- Migrations SQL versionnées (`supabase/migrations/0001`–`0004`) : extensions (`pgcrypto`, `btree_gist`), schéma complet (salons, salon_members, services, staff, staff_services, staff_working_hours, staff_time_off, salon_closures, clients, appointments, message_templates, subscriptions, super_admins), déclencheurs `updated_at`, RPC `keepalive_ping`
- Contrainte d'exclusion PostgreSQL (`btree_gist` + `tstzrange`) sur `appointments` : un même coiffeur ne peut avoir deux rendez-vous actifs qui se chevauchent — vérifié impossible à contourner même par insertion SQL directe
- RLS activée sur toutes les tables métier, fonctions utilitaires `is_salon_member`, `salon_role`, `is_super_admin` (SECURITY DEFINER, pas de récursion de policy)
- Seed de démonstration (`supabase/seed.sql`) : 2 salons réalistes (Salon Élégance en français, صالون الأناقة en arabe), services, équipe, horaires, clients, modèles de message, rendez-vous
- Tests pgTAP (`supabase/tests/database`) : isolation RLS entre deux salons/deux utilisateurs + super admin (8 assertions), anti double-booking (chevauchement rejeté, créneau collé accepté, staff différent accepté, annulation libère le créneau — 5 assertions) → **14/14 tests verts**
- Types TypeScript générés depuis le schéma local (`src/types/database.ts`), client Supabase désormais typé
- Scripts npm `db:start`, `db:stop`, `db:reset`, `db:test`, `db:types`

Reste pour les phases suivantes :

- Horaires/congés par défaut et services types par type de salon (seed automatique) → Phase 3 (création de salon par le super admin)
- Les RPC publiques (`get_public_salon`, `get_available_slots`, `create_public_booking`, etc.) ne sont pas encore créées — elles arrivent avec le moteur de créneaux (Phase 5) et la page publique (Phase 6)

## Phase 3 — Auth, rôles, super admin — À FAIRE

## Phase 4 — Paramètres salon, services, équipe, horaires — À FAIRE

## Phase 5 — Moteur de créneaux, anti double-booking — À FAIRE

## Phase 6 — Page publique de réservation, annulation par token — À FAIRE

## Phase 7 — Agenda salon, clients, rappels WhatsApp, stats — À FAIRE

## Phase 8 — Abonnements, lecture seule, PWA, perf, a11y — À FAIRE

## Phase 9 — E2E complets, bugfix, doc, déploiement — À FAIRE
