# Rapport final — Salon SaaS

Application web (PWA) de gestion de rendez-vous multi-salons de coiffure, construite en 9 phases sur la stack imposée (Vite + React + TypeScript + Tailwind, Supabase, Cloudflare Pages). Voir [PROGRESS.md](./PROGRESS.md) pour le détail phase par phase et [DECISIONS.md](./DECISIONS.md) pour chaque choix technique et sa justification.

## Ce qui est fait

- **Fondations** : Vite/React/TS strict, Tailwind v4, PWA installable, i18n FR (défaut)/AR avec RTL complet, CI GitHub Actions.
- **Base de données** : schéma complet multi-tenant (salons, membres, services, équipe, horaires, congés, clients, rendez-vous, modèles de message, abonnements, super admins), RLS sur toutes les tables, contrainte d'exclusion PostgreSQL empêchant tout double-booking même en cas de requêtes concurrentes.
- **Authentification & rôles** : connexion Supabase Auth, espace super admin (création/suspension/réactivation de salon avec seed automatique d'horaires et de services selon le type), tableau de bord salon protégé par rôle.
- **Paramètres salon, services, équipe** : identité du salon, horaires d'ouverture, services, coiffeurs avec leurs horaires/congés/services autorisés.
- **Moteur de créneaux** : algorithme testé unitairement en TypeScript (horaires, pauses, congés, durées, chevauchements, fuseau horaire, changement d'heure, fin de journée) et sa RPC SQL équivalente, utilisées par la page publique et la réservation manuelle.
- **Page publique de réservation** : parcours client en 4 étapes, couleurs du salon, annulation/déplacement par lien à jeton respectant la fenêtre d'annulation du salon, anti-spam (limite de réservations actives par téléphone, honeypot).
- **Agenda, clients, rappels, statistiques** : agenda jour/semaine avec création/déplacement/changement de statut, fiches clients avec historique et compteur de no-show automatique, rappels WhatsApp (wa.me) avec modèles de message configurables FR/AR, statistiques simples (rendez-vous/jour, CA estimé, services les plus demandés, taux de no-show).
- **Abonnements et lecture seule** : un salon suspendu ou dont l'abonnement a expiré passe réellement en lecture seule au niveau de la base (RLS), pas seulement dans l'interface ; la page publique affiche alors « réservations indisponibles ».
- **Qualité** : icônes PWA, découpage du bundle par route, Lighthouse (page publique) : performance 98, accessibilité 100, bonnes pratiques 100.
- **Tests end-to-end Playwright** : réservation client complète + annulation, parcours salon (connexion, ajout d'un service, création d'un rendez-vous), parcours super admin (création d'un salon) — exécutés en français et en arabe (RTL).
- **CI** : `npm run check` (lint, format, typecheck, tests unitaires, build), suite pgTAP complète contre une base Supabase locale (Docker), et tests e2e Playwright, sur chaque push/PR.

## Résultats des tests

| Suite                                                                                                                  | Résultat                                                  |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Tests unitaires Vitest (moteur de créneaux, utilitaires WhatsApp)                                                      | **22/22 verts**                                           |
| Tests base de données pgTAP (RLS, double-booking, super admin, créneaux, réservation publique, no-show, lecture seule) | **56/56 verts**                                           |
| Tests end-to-end Playwright (FR + AR/RTL)                                                                              | **12/12 verts**                                           |
| `npm run check` (lint + format + typecheck + tests + build)                                                            | **vert**                                                  |
| Lighthouse — page publique, build de production                                                                        | Performance 98 · Accessibilité 100 · Bonnes pratiques 100 |

## Ce qui reste à faire

- **Déploiement réel** : le dépôt est prêt à déployer (voir [README.md](./README.md)), mais nécessite un projet Supabase cloud et un compte Cloudflare Pages — voir [BLOCKERS.md](./BLOCKERS.md) pour ce qu'il me faut pour le faire moi-même.
- **Association automatique d'un propriétaire à la création d'un salon** : actuellement manuelle (ou via une future Edge Function `service_role`), car l'API d'administration des utilisateurs Supabase ne doit jamais être appelée depuis le frontend.
- **Pauses récurrentes quotidiennes** (ex. déjeuner tous les jours à la même heure) : actuellement modélisées comme des congés ponctuels par jour ; une table dédiée pourrait être ajoutée si le besoin se confirme.
- **Intégration WhatsApp Business API** : l'architecture est prête pour ce changement (voir ci-dessous), mais l'intégration elle-même n'a pas été branchée (nécessite un compte Meta Business et des clés d'API que je n'ai pas).
- **Design/identité visuelle définitive** : les icônes PWA sont des placeholders générés par script ; à remplacer par un vrai logo si le client en fournit un.
- **Revue de sécurité externe et test de charge** : au-delà des tests automatisés inclus ici, un audit de sécurité indépendant et un test de charge avant une mise en production à grande échelle restent recommandés.

## Comment ajouter un nouveau salon

1. Se connecter en tant que super admin sur `/admin`.
2. Cliquer sur « Nouveau salon », renseigner le nom (le slug se génère automatiquement, modifiable) et le type (femmes/hommes/mixte/barbier).
3. À la création, le salon reçoit automatiquement : horaires d'ouverture par défaut (lundi-samedi 9h-18h, fermé dimanche) et un jeu de services types adapté à son type.
4. Le salon est immédiatement accessible publiquement à `/s/<slug>` (tant que son abonnement est valide).
5. Pour associer un propriétaire : créer son compte (inscription ou création manuelle), puis ajouter une ligne dans `salon_members` (role `owner`) — une interface dédiée ou une Edge Function pourra automatiser cette étape plus tard (voir DECISIONS.md, section Phase 3).
6. Le propriétaire se connecte ensuite sur `/login` et retrouve son salon dans `/app`, où il configure services, équipe et horaires en détail.

## Comment passer plus tard à l'API WhatsApp Business

L'architecture actuelle isole déjà la génération du message (`src/lib/whatsapp.ts` : rendu du modèle + construction du lien) de son envoi (actuellement un lien `wa.me` ouvert par le personnel du salon, qui envoie le message manuellement). Pour brancher l'API WhatsApp Business (ou un fournisseur SMS) sans tout réécrire :

1. **Côté base de données** : la table `message_templates` existe déjà (canal, événement, langue, corps du message) ; ajouter une colonne `channel` supplémentaire (déjà prévue en `enum message_channel`, extensible à `sms`) ne nécessite qu'une migration.
2. **Côté backend** : créer une Supabase Edge Function (ex. `send-whatsapp-message`) qui reçoit un `appointment_id`, récupère le modèle approprié, et appelle l'API WhatsApp Business (ou le fournisseur SMS) avec la clé API stockée côté serveur (jamais exposée au frontend, via les secrets Supabase).
3. **Côté frontend** : remplacer l'appel à `buildWhatsAppLink` (qui ouvre `wa.me`) par un appel à cette Edge Function (`supabase.functions.invoke('send-whatsapp-message', { body: { appointment_id } })`) dans `AgendaPage.tsx` et `ClientsPage.tsx` — les deux seuls endroits qui construisent ce lien aujourd'hui.
4. **Déclenchement automatique** : un rappel automatique (ex. 24h avant le rendez-vous) pourrait être ajouté via une tâche planifiée Supabase (`pg_cron` ou une GitHub Action planifiée) qui appelle la même Edge Function pour les rendez-vous à venir, sans changement côté base de données.

Aucune donnée ni logique n'a besoin d'être retravaillée : seul le point d'envoi change, de « lien ouvert manuellement par le personnel » à « envoi automatique via API », ce qui correspond exactement à l'exigence du cahier des charges.
