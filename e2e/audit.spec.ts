import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
test('audit: list, labels, filters, exports', async ({ page }) => {
  const shot = (n: string) => page.screenshot({ path: `shots/audit-${n}.png`, fullPage: true })
  await page.goto('/connexion')
  await page.getByLabel('Adresse email').fill('browser-admin@example.test')
  await page.getByLabel('Mot de passe', { exact: true }).fill('browser-test-1234')
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
  await expect(page).not.toHaveURL(/connexion/)
  await page.goto('/audit')
  await expect(page.getByRole('heading', { name: 'Journal d’actions' })).toBeVisible()
  await expect(page.locator('.audit-table tbody tr').first()).toBeVisible(); await shot('1-list')
  await expect(page.locator('.audit-table')).toContainText('Campagne créée')
  await expect(page.locator('.audit-table')).toContainText('CAMP-E2E-0001 ·')
  await expect(page.locator('.audit-table')).not.toContainText('SUPER-SECRET')
  // module filter
  await page.getByLabel('Filtrer par action').selectOption('campaign'); await page.waitForTimeout(800)
  const rows = page.locator('.audit-table tbody tr'); await expect(rows.first()).toContainText('Campagne'); await shot('2-filtered')
  for (const t of await rows.allTextContents()) expect(t).not.toContain('Connexion')
  // search with no result
  await page.getByLabel('Rechercher dans le journal').fill('zzz-introuvable'); await expect(page.getByText('Aucun événement trouvé')).toBeVisible(); await shot('3-empty')
  await page.getByRole('button', { name: 'Réinitialiser', exact: true }).click()
  // invalid date range
  await page.getByLabel('Du', { exact: true }).fill('2026-12-31'); await page.getByLabel('Au', { exact: true }).fill('2026-01-01')
  await expect(page.getByText('La date de début doit précéder la date de fin.')).toBeVisible()
  await page.getByRole('button', { name: 'Réinitialiser', exact: true }).click()
  // exports
  const [pageDl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter la page (CSV)' }).click()])
  expect(pageDl.suggestedFilename()).toMatch(/journal-actions-page-1\.csv/)
  const [allDl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Tout exporter (CSV)' }).click()])
  expect(allDl.suggestedFilename()).toBe('journal-actions.csv')
  const csv = readFileSync(await allDl.path(), 'utf8')
  expect(csv).toContain('Date;Acteur'.replace(/;/g, '";"').replace(/^/, '"'))
  expect(csv).not.toContain('SUPER-SECRET')
  expect(csv.split('\r\n').length).toBeGreaterThan(2)
})
