import { expect, test } from '@playwright/test'

// Sésame est remplacé par un faux en APP_ENV=test (voir server.mjs) : tous les comptes ont le mot de passe « browser-test-1234 »,
// sauf ceux dont l'email commence par « temp- », dont le mot de passe est temporaire tant que l'agent n'en a pas choisi un.
const PASSWORD = 'browser-test-1234'

test('connexion Sésame, agents (profil, accès), mot de passe temporaire, refresh et déconnexion', async ({ page }) => {
  const stamp = Date.now()
  const email = `browser-agent-${stamp}@example.test`
  const tempEmail = `temp-browser-${stamp}@example.test`
  const login = async (address: string, password: string) => {
    await page.goto('/connexion')
    await page.getByLabel('Adresse email').fill(address)
    await page.getByLabel('Mot de passe', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
  }
  const logout = async () => {
    await page.getByRole('button', { name: 'Déconnexion', exact: true }).click()
    await expect(page).toHaveURL(/connexion/)
  }

  // Mauvais mot de passe : le message de Sésame s'affiche.
  await login('browser-admin@example.test', 'incorrect-password')
  await expect(page.getByRole('alert')).toContainText('Email ou mot de passe incorrect')

  // Un agent qui se connecte pour la première fois obtient sa fiche locale, mais aucun droit tant qu'un profil ne lui est pas attribué.
  await login(email, PASSWORD)
  await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible()
  await logout()

  await login('browser-admin@example.test', PASSWORD)
  await expect(page.getByRole('heading', { name: 'Agents et accès' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Agents et accès' })).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).some(key => /token/i.test(key)))).toBe(false)

  // Les comptes se créent dans Sésame : plus de création ni de mot de passe dans l'application.
  await expect(page.getByRole('button', { name: 'Nouvel agent' })).toHaveCount(0)
  await page.getByLabel('Rechercher un agent').fill(email)
  const row = page.getByRole('row').filter({ hasText: email })
  await expect(row).toBeVisible()
  await expect(row.getByRole('button', { name: 'Mot de passe', exact: true })).toHaveCount(0)

  await row.getByRole('button', { name: 'Modifier', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Prénom', { exact: true }).fill('Updated')
  await dialog.getByRole('button', { name: 'Confirmer' }).click()
  await expect(row).toContainText('Updated')
  const readerId = await (async () => {
    await row.getByRole('button', { name: 'Profil', exact: true }).click()
    const id = await dialog.getByRole('option', { name: /^(Reader|Lecteur)$/ }).getAttribute('value')
    await dialog.getByLabel('Profil', { exact: true }).selectOption({ label: 'Gestionnaire' })
    await dialog.getByRole('button', { name: 'Confirmer' }).click()
    return id!
  })()
  await expect(row).toContainText('Gestionnaire')
  await row.getByRole('button', { name: 'Profil', exact: true }).click()
  await dialog.getByLabel('Profil', { exact: true }).selectOption(readerId)
  await dialog.getByRole('button', { name: 'Confirmer' }).click()
  await expect(dialog).not.toBeVisible()

  // Désactivé dans l'application : Sésame accepte le compte, mais aucune session ne s'ouvre.
  await row.getByRole('button', { name: 'Désactiver', exact: true }).click()
  await dialog.getByRole('button', { name: 'Confirmer' }).click()
  await expect(row).toContainText('Inactif')
  await logout()
  await login(email, PASSWORD)
  await expect(page.getByRole('alert')).toContainText('désactivé')
  await login('browser-admin@example.test', PASSWORD)
  await page.getByLabel('Rechercher un agent').fill(email)
  await row.getByRole('button', { name: 'Activer', exact: true }).click()
  await dialog.getByRole('button', { name: 'Confirmer' }).click()
  await expect(row.getByText('Actif', { exact: true })).toBeVisible()
  await logout()

  // Mot de passe temporaire : Sésame n'ouvre pas de session ; l'agent choisit son mot de passe puis se reconnecte.
  await login(tempEmail, PASSWORD)
  await expect(page.getByRole('heading', { name: 'Choisissez votre mot de passe' })).toBeVisible()
  await expect(page.getByLabel('Adresse email')).toHaveValue(tempEmail)
  await page.getByLabel('Mot de passe temporaire').fill(PASSWORD)
  await page.getByLabel('Nouveau mot de passe (12 caractères minimum)').fill('changed-browser-1234')
  await page.getByLabel('Confirmer le mot de passe').fill('changed-browser-1234')
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
  await expect(page).toHaveURL(/connexion/)
  await expect(page.getByText('Mot de passe modifié')).toBeVisible()
  await login(tempEmail, PASSWORD)
  await expect(page.getByRole('alert')).toContainText('Email ou mot de passe incorrect')
  await login(tempEmail, 'changed-browser-1234')
  await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible()
  await page.goto('/utilisateurs')
  await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible()

  // Le rechargement passe par le refresh : Sésame est rappelé une fois, la session reste ouverte.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Accès refusé' })).toBeVisible()
  await logout()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Se connecter', exact: true })).toBeVisible()
})
