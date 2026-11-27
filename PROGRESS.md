# Progression

## Phase 1 — Initialisation, tooling, CI, i18n FR/AR + RTL — EN COURS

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

## Phase 2 — Schéma DB, migrations, RLS, tests RLS — À FAIRE

## Phase 3 — Auth, rôles, super admin — À FAIRE

## Phase 4 — Paramètres salon, services, équipe, horaires — À FAIRE

## Phase 5 — Moteur de créneaux, anti double-booking — À FAIRE

## Phase 6 — Page publique de réservation, annulation par token — À FAIRE

## Phase 7 — Agenda salon, clients, rappels WhatsApp, stats — À FAIRE

## Phase 8 — Abonnements, lecture seule, PWA, perf, a11y — À FAIRE

## Phase 9 — E2E complets, bugfix, doc, déploiement — À FAIRE
