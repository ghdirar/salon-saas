# Salon SaaS

Application web (PWA) multi-salons de gestion de rendez-vous pour salons de coiffure (Algérie). Un seul code, une seule base de données Supabase, chaque salon a son espace isolé (Row Level Security).

Voir [PROGRESS.md](./PROGRESS.md) pour l'avancement, [DECISIONS.md](./DECISIONS.md) pour les choix techniques, [BLOCKERS.md](./BLOCKERS.md) pour ce qui attend une action humaine, et [REPORT.md](./REPORT.md) pour le rapport final (ce qui est fait, résultats des tests, ce qui reste à faire).

## Stack

- Vite + React + TypeScript + React Router + Tailwind CSS v4
- Supabase (PostgreSQL, Auth, Row Level Security, RPC) — hébergement gratuit
- Cloudflare Pages (frontend) — hébergement gratuit, usage commercial autorisé
- i18next (FR par défaut / AR avec RTL complet)
- vite-plugin-pwa (installable, hors ligne minimal)
- Vitest + Testing Library (unitaire), Playwright (e2e), pgTAP (base de données)

## Prérequis

- Node.js 22+
- Docker Desktop (pour Supabase local)
- Un compte Supabase (gratuit) pour le déploiement réel
- Un compte Cloudflare (gratuit) pour le déploiement frontend

## Installation

```powershell
npm install
Copy-Item .env.example .env
```

Renseignez `.env` avec l'URL et la clé anonyme de votre projet Supabase (voir « Base de données » ci-dessous pour le développement local).

## Développement local

### Frontend seul

```powershell
npm run dev
```

### Base de données (Supabase local via Docker)

```powershell
npm run db:start   # démarre Postgres + Auth + Studio en local (Docker)
npm run db:reset    # applique les migrations + le seed de démonstration
```

`db:start` affiche l'URL et la clé `anon` locales : copiez-les dans `.env`. Le Studio Supabase local est accessible sur l'URL affichée (`http://127.0.0.1:...`).

Pour arrêter : `npm run db:stop`.

### Seed de démonstration

`supabase/seed.sql` crée deux salons fictifs réalistes (un en français, un en arabe) avec services, équipe, horaires, clients et rendez-vous, appliqué automatiquement par `npm run db:reset`.

## Tests

```powershell
npm run test        # tests unitaires (Vitest) : moteur de créneaux, utilitaires
npm run db:test      # tests base de données (pgTAP) : RLS, anti double-booking
npm run e2e          # tests end-to-end (Playwright) : FR et AR/RTL
npm run check        # lint + format + typecheck + tests unitaires + build (à lancer avant tout commit)
```

`db:test` nécessite que la base locale tourne (`npm run db:start`). `e2e` nécessite en plus un build à jour (`npm run build`) avec `.env` pointant vers Supabase local — la commande `preview` est lancée automatiquement par Playwright. Les comptes de test (mot de passe `Test1234!` pour tous) sont créés par `supabase/seed.sql` : `superadmin@salon-saas.test`, `owner@salon-elegance.test`, `owner@salon-anaka.test`.

## Déploiement

### Base de données (Supabase cloud)

1. Créez un projet sur [supabase.com](https://supabase.com) (gratuit).
2. `npx supabase link --project-ref <votre-ref>`
3. `npx supabase db push` pour appliquer les migrations.
4. Ne poussez jamais le seed de démonstration en production.

### Frontend (Cloudflare Pages)

1. Connectez le dépôt GitHub à Cloudflare Pages.
2. Build command : `npm run build`
3. Dossier de sortie (build output) : `dist`
4. Variables d'environnement : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (clé **anon** uniquement, jamais la clé `service_role`).
5. Le routage SPA est géré par [`wrangler.jsonc`](./wrangler.jsonc) (`assets.not_found_handling: "single-page-application"`) — Cloudflare a migré Pages vers son infrastructure Workers + assets statiques, qui intègre ce mécanisme nativement (un fichier `_redirects` classique provoque désormais une boucle infinie).

### CI

`.github/workflows/ci.yml` lance `npm run check`, la suite pgTAP complète (Supabase local via Docker sur le runner) et les tests e2e Playwright sur chaque push/PR.
`.github/workflows/keepalive.yml` ping la base Supabase toutes les 4 jours pour éviter la pause automatique du plan gratuit (inactivité > 7 jours) — nécessite les secrets GitHub `SUPABASE_URL` et `SUPABASE_ANON_KEY`.
`.github/workflows/backup.yml` exporte un dump SQL complet chaque nuit — nécessite le secret GitHub `SUPABASE_DB_URL` (voir BLOCKERS.md).

### Sauvegarde manuelle

```powershell
$env:SUPABASE_DB_URL = "postgresql://postgres:<mot-de-passe>@<host>:5432/postgres"
npm run backup
```

Écrit un export SQL horodaté dans `backups/` (dossier ignoré par git — ces fichiers contiennent des données clients réelles).

## Ajouter un nouveau salon

En tant que super admin, depuis `/admin` : « Nouveau salon » → renseignez nom, type (femmes/hommes/mixte/barbier), slug. Un jeu d'horaires par défaut et de services types est créé automatiquement selon le type choisi. Le salon est accessible publiquement à `/s/<slug>` dès sa création (tant que l'abonnement est valide).

## Dépannage

- **Les créneaux ne s'affichent pas** : vérifiez les horaires du salon, les horaires et congés du coiffeur, et qu'au moins un coiffeur est autorisé pour le service choisi.
- **Supabase local ne démarre pas** : vérifiez que Docker Desktop est lancé, puis `npm run db:stop` suivi de `npm run db:start`.
- **Un salon en lecture seule** : son abonnement (`subscription_paid_until`) est expiré ; seul un super admin peut le réactiver depuis `/admin`.
