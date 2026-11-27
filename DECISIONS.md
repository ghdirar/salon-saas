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
- **Table `salon_opening_hours` ajoutée** (absente du modèle de données initial du brief) : nécessaire pour afficher les horaires d'ouverture publics et les jours fermés, distincte de `staff_working_hours` (planning individuel) et `salon_closures` (fermetures exceptionnelles).
- **Colonnes protégées par trigger plutôt que par policy séparée** : `status` et `subscription_paid_until` sur `salons` ne sont modifiables que par un super admin (même le propriétaire ne peut pas se réactiver lui-même), implémenté via un trigger `BEFORE UPDATE` car PostgreSQL RLS est au niveau ligne, pas colonne.
- **Pas d'association automatique d'un propriétaire à la création d'un salon depuis le frontend** : la seule API permettant de créer un utilisateur Auth confirmé (`auth.admin.createUser`/`inviteUserByEmail`) nécessite la clé `service_role`, interdite côté client par la règle de sécurité du projet. Le super admin crée le salon ; l'association propriétaire↔salon se fera soit manuellement en base, soit via une Supabase Edge Function dédiée (clé `service_role` côté serveur uniquement) à ajouter si besoin — noté comme limitation connue plutôt que de contourner la règle de sécurité.
- **Le seed de démo est aussi chargé par `supabase test db`** (comportement par défaut de la CLI Supabase : `db reset` applique seed.sql, et les tests tournent sur cette même base). Les assertions RLS évitent donc de compter le nombre total de lignes et vérifient plutôt la présence/absence de lignes précises, pour rester indépendantes du contenu du seed de démo.

## Phase 4

- **Tout membre du salon (owner/staff/reception) peut écrire services, équipe, horaires, congés** : les policies RLS existantes (`is_salon_member`) ne distinguent pas encore les rôles pour l'écriture. Une restriction plus fine (ex. reception lecture seule sur les horaires) pourra être ajoutée plus tard si nécessaire ; non bloquant pour une v1 où l'essentiel est l'isolation entre salons, pas entre rôles internes.
- **`staff_services` et `staff_working_hours` gérés en « remplacer tout »** (delete + insert) plutôt qu'un diff ligne à ligne, pour un code plus simple ; acceptable vu le faible volume de lignes par coiffeur.
- **Éditeur de coiffeur inline (pas de page dédiée)** : sélectionner un coiffeur dans la liste affiche son éditeur (services/horaires/congés) sur la même page, pour limiter le nombre d'allers-retours et de fichiers pour une fonctionnalité encore simple à ce stade.
- **Salon de démonstration « Salon Élégance » recentré en salon de coiffure femmes** (`salon_type = 'femmes'`, services et coiffeuses adaptés) : le client a précisé que son propre salon est un salon de coiffeuse pour femmes. Le modèle multi-tenant reste générique (tous les types femmes/hommes/mixte/barbier sont supportés), mais le salon de démo principal illustre désormais ce cas d'usage concret.
