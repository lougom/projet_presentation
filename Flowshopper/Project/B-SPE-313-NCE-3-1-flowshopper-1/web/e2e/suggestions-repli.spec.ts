import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Les listes de suggestions se replient et se déplient avec la flèche du titre, comme un volet,
// et restent repliées au prochain passage dans ce navigateur.
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0936' : 'V-0937');

test('« Vos produits habituels » se replie et se déplie, et le choix est gardé', async ({ page }, testInfo) => {
  await page.request.post('/api/auth/villager', { data: { villagerId: villagerFor(testInfo.project.name) } });
  await page.request.put('/api/me/consents', { data: { personalization: true, analytics: false } });
  await page.goto('/bon-retour');
  const zone = page.getByRole('region', { name: 'Vos produits habituels' });
  const toggle = zone.getByRole('button', { name: 'Vos produits habituels' });
  await expect(zone.getByRole('article')).toHaveCount(4);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  // Replié : les cartes ne sont plus visibles ni atteignables au clavier
  await expect(zone.getByRole('article').first()).toBeHidden();
  await expect(zone.getByRole('link').first()).toBeHidden();

  // Gardé au rechargement
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(zone.getByRole('article').first()).toBeHidden();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Au clavier : Entrée sur la flèche déplie la liste
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(zone.getByRole('article')).toHaveCount(4);
  await expect(zone.getByRole('article').first()).toBeVisible();
});

test('au catalogue, « Populaire sur l’île » se replie aussi', async ({ page }) => {
  await page.goto('/catalogue');
  const zone = page.getByRole('region', { name: "Populaire sur l'île" });
  const toggle = zone.getByRole('button', { name: "Populaire sur l'île" });
  await expect(zone.getByRole('article')).toHaveCount(4);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(zone.getByRole('article').first()).toBeHidden();
});
