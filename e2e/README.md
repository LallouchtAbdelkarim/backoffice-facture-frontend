# Tests navigateur (Playwright)

```powershell
cd frontend
npm run test:e2e          # tout : démarre API (8001), Vite (5174) et les mocks SMS/SMTP, puis les arrête
npx playwright test e2e/audit.spec.ts   # un seul fichier
$env:E2E_LIVE='1'; npx playwright test e2e/live   # test avec worker (voir plus bas)
```

Prérequis : PostgreSQL avec une base dédiée dont le nom finit par `_test` (`TEST_DATABASE_URL` dans `backend/.env.test.local`), migrée.
`backend/tests/browser-fixture.php` vide les tables de campagnes/journal/paramètres de CETTE base, puis crée `browser-admin@example.test`
et une campagne `CAMP-E2E-0001` avec 10 SMS dans des états connus. En `APP_ENV=test`, **Sésame est remplacé par un faux** (`backend/tests/Support/FakeSesame.php`, qui signe de vrais jetons RS256) : tous les comptes ont le mot de passe `browser-test-1234`, et un email commençant par `temp-` a un mot de passe temporaire à changer. Aucun vrai Sésame n'est appelé. Jamais d'envoi réel : SMS → `backend/dev/sms-mock.php`, email → `backend/dev/smtp-mock.mjs`.

| Fichier | Couvre |
|---|---|
| `agents.spec.ts` | connexion via Sésame (faux), première connexion sans droits, profil/accès des agents, mot de passe temporaire |
| `audit.spec.ts` | journal d'actions, filtres, exports CSV |
| `settings-sms.spec.ts` / `settings-email.spec.ts` | paramètres, secrets masqués, envoi de test |
| `sms-tracking.spec.ts` | suivi SMS |
| `dashboard.spec.ts` | tableau de bord |
| `live/campaign-flow.spec.ts` | campagne complète avec worker (E2E_LIVE=1, RabbitMQ + worker `APP_ENV=sim` requis) |
