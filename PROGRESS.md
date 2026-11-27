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

## Phase 3 — Auth, rôles, super admin — TERMINÉE

Fait :

- Migrations 0005–0007 : table `salon_opening_hours` (horaires d'ouverture hebdomadaires + jours fermés), déclencheur protégeant `status`/`subscription_paid_until` (modifiables uniquement par un super admin, même pour le propriétaire du salon), RPC `create_salon` (avec seed automatique horaires + services types selon femmes/hommes/mixte/barbier), `set_salon_status`, `set_salon_subscription`, `my_memberships`
- pgTAP : suite `03_super_admin.sql` (un propriétaire ne peut ni créer de salon, ni suspendre un salon, ni modifier le statut en direct ; le super admin peut tout faire et le seed de type est vérifié) → **20/20 tests verts**
- Frontend : `AuthProvider`/`useAuth` (session, appartenances aux salons, statut super admin), `ProtectedRoute` (`requireSuperAdmin`, `requireSalonMember`), page de connexion
- Espace super admin (`/admin`) : liste des salons (nom, slug, statut, abonnement), création de salon avec slug auto-généré, suspension/réactivation en un clic — **testé manuellement dans le navigateur** (connexion, création, suspension/réactivation, toutes fonctionnelles)
- Tableau de bord salon (`/app`) : affiche les salons dont l'utilisateur est membre (contenu complet en Phase 4/7)

Limitation documentée (voir DECISIONS.md) : l'association d'un propriétaire à un salon à la création ne se fait pas encore automatiquement depuis l'interface, car cela nécessiterait la clé `service_role` (API admin Supabase) — inacceptable côté frontend. À implémenter en Edge Function dans une phase ultérieure si besoin.

## Phase 4 — Paramètres salon, services, équipe, horaires — TERMINÉE

Fait :

- **Services** (`/app/services`) : liste, création, activer/désactiver
- **Équipe** (`/app/team`) : liste des coiffeurs, création, activer/désactiver, et pour chaque coiffeur sélectionné : services autorisés (cases à cocher), horaires hebdomadaires (par jour, ouvert/fermé + heure début/fin), congés (liste + ajout/suppression par plage datetime)
- **Paramètres** (`/app/settings`) : nom, couleur principale, adresse, téléphone, délai minimum de réservation, fenêtre d'annulation, mode de confirmation (auto/manuel), horaires d'ouverture hebdomadaires du salon
- Sélecteur de salon courant si l'utilisateur est membre de plusieurs salons (`SalonContext`)
- Testé manuellement dans le navigateur avec un compte propriétaire local (connexion, consultation et modification des 3 pages, création d'un service et d'un coiffeur) — fonctionne correctement contre Supabase local
- Correction d'un oubli du seed de démonstration : les 2 salons n'avaient pas d'horaires d'ouverture (`salon_opening_hours`) — ajouté dans `supabase/seed.sql`

Note méthodologique : pendant les tests manuels, un redémarrage de la base locale (`supabase db reset`) pendant qu'un onglet de l'application était ouvert a provoqué des erreurs PostgREST transitoires (cache de schéma non encore rechargé) et des rechargements du serveur de dev Vite ; après un rechargement de page, tout fonctionne normalement. Ce n'est pas un bug applicatif.

## Phase 5 — Moteur de créneaux, anti double-booking — TERMINÉE

Fait :

- **Algorithme de calcul des créneaux** (`src/lib/slotEngine.ts`), fonction pure `computeAvailableSlots` : intersection horaires salon/coiffeur, exclusion des plages occupées (congés, pauses, rendez-vous existants), respect de la durée du service et du délai minimum de réservation, pas de 15 min configurable, conversion fuseau horaire correcte via `date-fns-tz`
- **15 tests unitaires Vitest** couvrant exactement les cas demandés : horaires (intersection salon/coiffeur), pauses (modélisées comme plage occupée), congés, durées (ne tient pas si trop long), chevauchements (partiel et exact), fuseau horaire, changement d'heure (DST printemps et automne sur Europe/Paris), fin de journée (créneau se terminant pile à l'heure de fermeture = valide)
- **RPC SQL `get_available_slots(salon_id, service_id, date, staff_id?)`** (migration 0008) : même algorithme traduit en SQL (SECURITY DEFINER, accessible par `anon`), utilisé par la page publique en Phase 6
- **9 tests pgTAP** sur la RPC (fixtures déterministes, lundi 2027-01-04) : journée pleine (35 créneaux), créneau d'ouverture, exclusion par rendez-vous existant, créneaux adjacents non affectés, exclusion par pause/congé, créneau juste après la pause, jour sans horaires d'ouverture (0 créneau), filtre par coiffeur, service inactif (0 créneau) → **29/29 tests pgTAP verts au total**
- Anti double-booking : déjà garanti par la contrainte d'exclusion PostgreSQL de la Phase 2 (re-vérifié vert)
- Dépendances ajoutées : `date-fns`, `date-fns-tz` (conversion fuseau horaire fiable, pas de réinvention de la roue)

Note : les deux implémentations (TypeScript testé unitairement, SQL testé via pgTAP) suivent le même algorithme et ont été validées avec les mêmes données d'exemple (résultats identiques), mais restent deux implémentations distinctes — voir DECISIONS.md.

## Phase 6 — Page publique de réservation, annulation par token — TERMINÉE

Fait :

- **RPC publiques** (migration 0009) : `get_public_salon(slug)` (infos salon + services actifs + coiffeurs + leurs services, en jsonb), `create_public_booking(...)` (ré-valide la disponibilité via `get_available_slots` avant d'insérer, anti-spam : max 3 rendez-vous actifs par numéro de téléphone/salon, honeypot anti-bot, assignation automatique du coiffeur si « peu importe »), `get_booking_by_token`, `cancel_booking_by_token`, `reschedule_booking_by_token` (respectent `cancellation_window_hours`)
- **17 nouveaux tests pgTAP** (`05_public_booking.sql`) : salon inconnu, contenu public, honeypot, téléphone invalide, création réussie, double réservation du même créneau rejetée, anti-spam (4ᵉ réservation active refusée), lecture par token, annulation, ré-annulation refusée, déplacement vers un créneau libre → **46/46 tests base de données verts**
- **Page publique `/s/:slug`** : parcours 4 étapes (service → coiffeur ou « peu importe » → date/créneau → coordonnées), couleurs du salon appliquées via variable CSS, champ honeypot invisible, message si réservations indisponibles (salon suspendu/abonnement expiré)
- **Page de gestion `/b/:token`** : affiche le rendez-vous, bouton d'annulation, déplacement vers un nouveau créneau ; respecte la fenêtre d'annulation du salon (affiche un message si le délai est dépassé)
- **Testé manuellement dans le navigateur** en viewport mobile (375px) et en FR/AR (RTL) : parcours complet de réservation sur « Salon Élégance », consultation du rendez-vous créé, bascule de langue

## Phase 7 — Agenda salon, clients, rappels WhatsApp, stats — TERMINÉE

Fait :

- **Migration 0010** : trigger `track_client_no_show` (incrémente/décrémente `clients.no_show_count` automatiquement) + 3 nouveaux tests pgTAP → **49/49 tests base de données verts**
- **Agenda** (`/app`) : vues Jour (colonnes par coiffeur) et Semaine (aperçu condensé par jour), création de rendez-vous manuels, changement de statut (en attente/confirmé/terminé/annulé/absent), déplacement d'un rendez-vous (protégé par la contrainte d'exclusion), bouton « Rappeler par WhatsApp » par rendez-vous
- **Clients** (`/app/clients`) : recherche par nom/téléphone, fiche client (notes éditables, nombre d'absences), historique des rendez-vous, bouton WhatsApp
- **Statistiques** (`/app/stats`) : rendez-vous par jour (30 derniers jours), chiffre d'affaires estimé, services les plus demandés, taux de no-show — calculées côté client à partir de requêtes RLS-safe, pas de nouvelle RPC nécessaire
- **Modèles de messages WhatsApp configurables** (FR/AR) ajoutés dans Paramètres, avec variables `{{client_name}}`, `{{salon_name}}`, `{{date}}`, `{{time}}`
- `src/lib/whatsapp.ts` : utilitaires purs (rendu de template, normalisation de numéro algérien vers le format international, construction du lien `wa.me`) + 6 tests Vitest
- **Testé manuellement dans le navigateur** : création d'un rendez-vous manuel, changement de statut, consultation de la fiche client et de l'historique, statistiques à jour — un bug de fuseau horaire découvert et corrigé pendant ces tests (voir DECISIONS.md)

## Phase 8 — Abonnements, lecture seule, PWA, perf, a11y — TERMINÉE

Fait :

- **Migration 0011** : fonction `is_salon_writable` + toutes les policies RLS d'écriture des tables liées à un salon mises à jour pour exiger un abonnement actif ; **7 nouveaux tests pgTAP** (expiration, blocage des écritures, lecture toujours possible, renouvellement par le super admin qui restaure l'accès) → **56/56 tests base de données verts**
- Bannière « lecture seule » affichée dans le tableau de bord salon quand l'abonnement est expiré ou le salon suspendu
- **Icônes PWA réelles** générées (`public/pwa-192x192.png`, `public/pwa-512x512.png`)
- **Découpage du bundle par route** (`React.lazy`) pour les espaces authentifiés
- **Lighthouse** sur la page publique (build de production) : performance 98, accessibilité 100, bonnes pratiques 100 (objectif ≥ 90 dépassé) ; catégorie PWA non notée par l'outil (retirée de Lighthouse 12+), vérifiée manuellement (manifeste, service worker, installable)
- **CI** : nouveau job `db-test` qui lance Supabase local (Docker) et exécute la suite pgTAP complète sur chaque push/PR
- **En-têtes de sécurité Cloudflare Pages** (`public/_headers`)

## Phase 9 — E2E complets, bugfix, doc, déploiement — TERMINÉE

Fait :

- **Comptes de test seedés avec mot de passe fonctionnel** (`supabase/seed.sql` : hash bcrypt via `pgcrypto`, identités `auth.identities`) pour `superadmin@salon-saas.test`, `owner@salon-elegance.test`, `owner@salon-anaka.test` (mot de passe `Test1234!` pour tous) — rend les tests e2e et le développement local reproductibles sans étape manuelle.
- **`data-testid` ajoutés aux éléments interactifs clés** (étapes de réservation, formulaires salon/super admin) pour des sélecteurs de test stables et indépendants de la langue (FR/AR).
- **3 nouveaux parcours e2e Playwright** : réservation client complète + annulation (`public-booking.spec.ts`), connexion propriétaire + ajout d'un service + création d'un rendez-vous (`salon-dashboard.spec.ts`), connexion super admin + création d'un salon (`super-admin.spec.ts`) — exécutés sur les projets FR et AR/RTL existants → **12/12 tests e2e verts**
- **Bugs trouvés et corrigés pendant l'écriture des tests** : collisions de données entre exécutions concurrentes/répétées (numéro de téléphone et créneau fixes réutilisés par plusieurs tests) — corrigé en généralisant des valeurs uniques par exécution ; voir DECISIONS.md.
- **CI e2e** : le job `e2e` démarre désormais Supabase local (Docker), construit le frontend avec les variables d'environnement pointant vers cette base, puis lance la suite Playwright complète.
- **Script de sauvegarde** (`npm run backup`, `scripts/backup.cjs`) : export SQL complet via `supabase db dump`, testé contre la base locale. Workflow planifié `.github/workflows/backup.yml` (quotidien, nécessite le secret `SUPABASE_DB_URL` — voir BLOCKERS.md).
- **REPORT.md** : rapport final (fait / résultats des tests / reste à faire / ajouter un salon / migration vers l'API WhatsApp Business).

Récapitulatif final des tests : **22/22 Vitest**, **56/56 pgTAP**, **12/12 Playwright (FR+AR)**, `npm run check` vert, Lighthouse 98/100/100.
