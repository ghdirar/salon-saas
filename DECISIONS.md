# Décisions techniques

Ce fichier liste les décisions prises de manière autonome lorsque le besoin était ambigu, avec la justification. Chronologique, la plus récente en bas.

## Phase 1

- **Linter : oxlint au lieu d'ESLint.** Le scaffold Vite le plus récent installe `oxlint` par défaut (plus rapide, zéro config). `@typescript-eslint` récent exige `typescript <6.1`, incompatible avec la version de TypeScript scaffoldée (7.x). Pour éviter un downgrade fragile, on garde oxlint + `tsc --strict` pour la vérification de types, ce qui couvre l'exigence « lint + typecheck ».
- **Tailwind CSS v4** (dernière version stable au moment du scaffold) utilisée via le plugin officiel `@tailwindcss/vite` plutôt que `tailwind.config.ts` + PostCSS (modèle v3). Configuration CSS-first dans `src/index.css` (`@import "tailwindcss"`).
- **Formatage : Prettier** ajouté en plus d'oxlint (oxlint ne formate pas). `npm run check` lance lint + format:check + typecheck + tests + build, comme demandé dans le cahier des charges.
- **Node 22** choisi pour la CI GitHub Actions (LTS active au moment de l'écriture).
- **Routing par chemin** : `react-router-dom` v7 avec `BrowserRouter`, routes `/`, `/s/:slug`, `/app/*`, `/admin/*`. Cloudflare Pages nécessitera un fichier `_redirects` SPA (prévu en Phase 8).
- **PWA** : `vite-plugin-pwa` avec `registerType: 'autoUpdate'`. La page publique de réservation (`/s/*`) est exclue du fallback de navigation hors-ligne car elle a besoin de données temps réel (créneaux) ; `NetworkFirst` y est utilisé pour permettre un affichage dégradé si le réseau est coupé.
- **i18n** : clé `fallbackLng: 'fr'` (français par défaut comme demandé). Détection de langue via `i18next-browser-languagedetector`. Le sens RTL est appliqué via `document.documentElement.dir`, piloté par l'événement `languageChanged`.
- **Keep-alive Supabase** : le workflow `keepalive.yml` appelle une RPC `keepalive_ping` qui n'existe pas encore (sera créée en Phase 2, fonction SQL triviale). Nécessite les secrets GitHub `SUPABASE_URL` / `SUPABASE_ANON_KEY` (voir BLOCKERS.md).
- **Structure des dossiers** : `src/features/<domaine>` pour le code métier par domaine (public-booking, salon-dashboard, super-admin), `src/routes` pour les pages de haut niveau non liées à un domaine (landing), `src/lib` pour les clients externes (Supabase), `src/i18n` pour la config et les traductions. Conforme à la règle « many small files, organize by feature ».

## Phase 2

- **Prix en DA en entier (`integer`)**, pas de centimes : le dinar algérien n'a pas de sous-unité couramment utilisée pour ce type de commerce ; plus simple et suffisant.
- **Double-booking empêché par contrainte d'exclusion PostgreSQL** (`exclude using gist (staff_id with =, tstzrange(starts_at, ends_at) with &&) where status not in ('cancelled','no_show')`) plutôt que par logique applicative seule : garantie valable même en cas de requêtes concurrentes, conformément à l'exigence du cahier des charges.
- **`super_admins` est une table dédiée** (plutôt qu'un rôle `salon_member_role`) car un super admin n'est pas nécessairement membre d'un salon.
- **RLS : fonctions utilitaires `SECURITY DEFINER`** (`is_salon_member`, `salon_role`, `is_super_admin`) plutôt que des policies qui interrogent directement `salon_members`/`super_admins` : évite toute récursion de policy et centralise la logique d'autorisation.
- **pgTAP pour les tests de base de données**, exécutés via `supabase test db` (image officielle `pg_prove`). Les fixtures (`00_setup.sql`) sont validées (`commit`) pour être partagées par les fichiers suivants ; les tests eux-mêmes (`01`, `02`) s'exécutent dans une transaction annulée (`rollback`) pour ne jamais polluer la base.
- **Seed de démonstration séparé des fixtures de test** : `supabase/seed.sql` contient les 2 salons réalistes demandés (un FR, un AR) pour le développement manuel ; les fixtures pgTAP sont volontairement minimales et indépendantes pour rester lisibles.
- **Le seed de démo est aussi chargé par `supabase test db`** (comportement par défaut de la CLI Supabase : `db reset` applique seed.sql, et les tests tournent sur cette même base). Les assertions RLS évitent donc de compter le nombre total de lignes et vérifient plutôt la présence/absence de lignes précises, pour rester indépendantes du contenu du seed de démo.
