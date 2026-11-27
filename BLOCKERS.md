# Blocages (besoin d'une action humaine)

Ces éléments nécessitent une information ou une action que je ne peux pas fournir seul. En attendant, je continue sur tout ce qui ne dépend pas de ces points (migrations SQL versionnées, tests unitaires, logique applicative testable avec Supabase local via Docker CLI quand disponible).

## 1. Projet Supabase (cloud)

Pour déployer réellement (au-delà du développement local), il me faut :

- L'URL du projet Supabase (`https://<ref>.supabase.co`)
- La clé publique anonyme (`anon public key`)
- (Pour la CI / le ping de maintien) les mêmes valeurs ajoutées comme secrets GitHub : `SUPABASE_URL`, `SUPABASE_ANON_KEY`
- Si vous voulez que j'applique moi-même les migrations sur le projet cloud : le `project ref` et un token d'accès Supabase CLI (`SUPABASE_ACCESS_TOKEN`), ou bien vous exécutez `supabase link` et `supabase db push` vous-même.

→ En l'absence de ces informations, je développe et teste avec **Supabase local (CLI + Docker)**.

## 2. Compte Cloudflare Pages

Pour le déploiement frontend, il faudra soit :

- Connecter le dépôt GitHub à Cloudflare Pages via leur interface (recommandé, pas besoin de clé), soit
- Un `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` si vous voulez un déploiement automatisé depuis GitHub Actions.

Je prépare la configuration (`wrangler.toml` / build settings documentés) en Phase 8 ; le branchement effectif du compte reste à faire par vous.

## 3. Docker (Supabase local)

La CLI Supabase nécessite Docker Desktop pour lancer la base locale (`supabase start`). Si Docker n'est pas installé/démarré sur cette machine, je documenterai les migrations et tests SQL mais ne pourrai pas les exécuter localement tant que Docker n'est pas disponible — à vérifier en Phase 2.

→ Résolu : Docker était disponible, tout le développement/tests a pu être fait en local (voir PROGRESS.md).

## 4. Sauvegardes planifiées (Phase 9)

Le script `npm run backup` et le workflow `.github/workflows/backup.yml` sont prêts, mais nécessitent le secret GitHub `SUPABASE_DB_URL` (chaîne de connexion Postgres du projet Supabase cloud, trouvable dans Project Settings > Database > Connection string, mode « URI »). Sans projet cloud (voir point 1), ce workflow ne peut pas s'exécuter réellement ; vous pouvez en attendant lancer `npm run backup` manuellement en local avec `SUPABASE_DB_URL` pointant vers votre base locale (`postgresql://postgres:postgres@127.0.0.1:54322/postgres`).
