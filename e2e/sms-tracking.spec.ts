import { expect, test } from '@playwright/test'
test('suivi SMS: counters, filters, masked phone, no delivery claim', async ({ page }) => {
  const shot = (n: string) => page.screenshot({ path: `shots/suivi-${n}.png`, fullPage: true })
  await page.goto('/connexion')
  await page.getByLabel('Adresse email').fill('browser-admin@example.test')
  await page.getByLabel('Mot de passe', { exact: true }).fill('browser-test-1234')
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
  await expect(page).not.toHaveURL(/connexion/)
  await page.goto('/sms')
  await expect(page.getByRole('heading', { name: 'Suivi SMS' })).toBeVisible()
  const rows = page.locator('.audit-table tbody tr')
  await expect(page.getByText('E2E-F0001')).toBeVisible(); await shot('1-list')
  await expect(page.locator('.sms-counters button').filter({ hasText: 'Tous' }).locator('strong')).toHaveText('10')
  await expect(page.locator('.sms-counters button').filter({ hasText: 'Échoué' }).locator('strong')).toHaveText('2')
  await expect(page.locator('.audit-table')).toContainText('Simulé')
  await expect(page.locator('.audit-table')).toContainText('SIM-')
  const text = await page.locator('.audit-table').innerText()
  expect(text).not.toMatch(/\+2126000000\d\d/)   // masked
  expect(text.toLowerCase()).not.toContain('livré')
  // status filter via counter
  await page.locator('.sms-counters button').filter({ hasText: 'Échoué' }).click()
  await expect(page.getByText('2 SMS')).toBeVisible(); await expect(rows).toHaveCount(2); await shot('2-failed')
  for (const t of await rows.allTextContents()) expect(t).toContain('Échoué')
  // counters stay stable while a status is selected
  await expect(page.locator('.sms-counters button').filter({ hasText: 'Tous' }).locator('strong')).toHaveText('10')
  await page.getByRole('button', { name: 'Réinitialiser', exact: true }).click()
  // search
  await page.getByLabel('Rechercher un SMS').fill('E2E-F0003')
  await expect(rows).toHaveCount(1)
  await page.getByLabel('Rechercher un SMS').fill('zzz'); await expect(page.getByText('Aucun SMS trouvé')).toBeVisible(); await shot('3-empty')
  await page.getByRole('button', { name: 'Réinitialiser les filtres' }).click()
  // campaign link
  await page.locator('.audit-table a.table-link').first().click()
  await expect(page).toHaveURL(/\/campagnes\/[0-9a-f-]{36}$/)
})
