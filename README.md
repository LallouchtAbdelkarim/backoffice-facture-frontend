# Backoffice Factures — frontend

Interface React/Vite/TypeScript pour une régie. Le prototype fonctionne avec des données fictives en mémoire. Aucun appel à WATERP, SMS ou Email n'est effectué.

## Démarrage

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Sous PowerShell : `Copy-Item .env.example .env.local`.

Contrôles : `npm run lint`, `npm run typecheck`, `npm run build`.

Le React Compiler n'est pas activé. Les avertissements Oxlint sur sa compatibilité avec React Hook Form et sur les modules mixtes de Fast Refresh sont désactivés; `react/rules-of-hooks` reste une erreur.

## Mode démonstration

Le mode `VITE_DATA_MODE=mock` (valeur par défaut) active les comptes fictifs suivants. Mot de passe commun : `demo1234`.

| Compte | Profil |
|---|---|
| `admin@demo.test` | Toutes les permissions, y compris validation |
| `gestion@demo.test` | Gestion des campagnes sans validation définitive |
| `lecture@demo.test` | Consultation uniquement |

La session de démonstration dure huit heures et conserve uniquement l'adresse du compte fictif et sa date d'expiration dans `sessionStorage`. Les données métier restent en mémoire pendant la navigation et se réinitialisent au rechargement. Les secrets saisis dans les formulaires de paramètres ne sont pas conservés. Le mode `VITE_DATA_MODE=api` désactive la connexion de démonstration et ne laisse aucun accès de secours; il attend l'intégration Symfony.

## Routes

| Route | Vue |
|---|---|
| `/connexion` | Connexion |
| `/dashboard` | Vue d'ensemble |
| `/utilisateurs` | Utilisateurs et permissions |
| `/campagnes` | Liste des campagnes |
| `/campagnes/nouvelle` | Création |
| `/campagnes/:campaignId` | Détail et actions |
| `/campagnes/:campaignId/modifier` | Modification si statut Créée |
| `/sms` | Suivi global SMS |
| `/modeles/sms`, `/modeles/email` | Modèles |
| `/parametres/sms`, `/parametres/email` | Paramètres |
| `/audit` | Journal d'audit |
| `/acces-refuse` | Permission insuffisante |

`/` redirige selon la session. Les routes inconnues affichent une page 404; les identifiants de campagne inconnus affichent une erreur.

## Règles provisoires du prototype

- Campagnes V1 : SMS seulement. Email et récurrence mensuelle restent V2. Les écrans de modèles et paramètres Email sont préparatoires.
- La sélection des factures utilise une période explicite de dates de facturation : hypothèse de démonstration à confirmer.
- Une campagne validée ne peut plus être modifiée dans ce prototype. Pas de dévalidation automatique.
- Validation, programmation et exécution sont des actions distinctes. L'envoi est simulé en arrière-plan; la pause stoppe les prochains engagements, puis la reprise poursuit les factures restantes. Les programmations simulées par timer navigateur ne remplacent pas un cron Symfony.
- Un SMS « Accepté fournisseur » n'est pas « Livré » et ne prouve pas la lecture d'une facture. Aucun renvoi automatique après « Résultat inconnu ».
- Les valeurs et références fournisseurs sont fictives. Aucun vrai PDF, OTP, secret ou téléphone complet n'est affiché.

## Branchement Symfony

`src/services/data.ts` définit le point de remplacement de l'adaptateur mock. `src/services/api/client.ts` fournit Axios avec `baseURL`, timeout, erreurs et point d'injection du token. Définir avec Symfony : endpoints et types de données, login/logout, contenu et expiration JWT, renouvellement, rôles et permissions, erreurs, pagination, CORS et règles de campagnes. Aucun mécanisme de stockage de vrai JWT n'est choisi avant ce contrat. Symfony doit contrôler les permissions sur chaque endpoint.

`VITE_API_BASE_URL` est une configuration publique. Ne jamais placer de credentials WATERP, SMS, SMTP ou JWT dans une variable `VITE_*`. Le frontend ne contacte que Symfony. Le site PDF/OTP est distinct.

## Référence visuelle et photographies

Le dashboard s'inspire de la capture Figma fournie et utilise les couleurs du logo SRM transmis par le projet. La page de connexion utilise une seule [photographie réelle de la plage de Legzira, Sidi Ifni](https://www.pexels.com/photo/red-rock-arch-on-misty-beach-at-twilight-28901141/) par Henrik Le-Botos. Elle est utilisée selon la [licence Pexels](https://www.pexels.com/license/), qui n'exige pas d'attribution visible.
