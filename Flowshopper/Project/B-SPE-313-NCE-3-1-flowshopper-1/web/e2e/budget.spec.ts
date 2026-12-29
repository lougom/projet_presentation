// Test E2E du bonus budget (#40) : fixer un budget, le dépasser, remplacer par moins cher, au clavier.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Issue #40 : un budget dans le panier, une jauge lisible, et des remplacements moins chers quand on le dépasse.
// Les remplacements viennent de « similar » (mock de la reco) : la pizza FS-0106 (568) a des pizzas moins chères.
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0945' : 'V-0946');
const cartLink = (page: import('@playwright/test').Page) => page.getByRole('banner').getByRole('link', { name: /^Panier/ });

test('fixer un budget, le dépasser, remplacer par moins cher, au clavier', async ({ page }, testInfo) => {
  await page.request.post('/api/auth/villager', { data: { villagerId: villagerFor(testInfo.project.name) } });
  await page.request.delete('/api/me/cart');
  await page.request.put('/api/me/cart/items/FS-0106', { data: { quantity: 2, addedFrom: 'manual' } });

  await page.goto('/panier');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mon panier');
  await page.getByRole('button', { name: 'Fixer un budget' }).click();
  const input = page.getByLabel('Mon budget pour ces courses');
  await expect(input).toBeFocused();

  // Une valeur invalide est expliquée, rien n'est enregistré
  await input.fill('beaucoup');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Indiquez un nombre entier de clochettes')).toBeVisible();
  await expect(input).toHaveAttribute('aria-invalid', 'true');

  await input.fill('500');
  await page.keyboard.press('Enter');
  const heading = page.getByRole('heading', { name: 'Mon budget : 500 clochettes' });
  await expect(heading).toBeFocused();
  await expect(page.getByRole('status').filter({ hasText: 'Budget dépassé de 636 clochettes' })).toBeVisible();

  const alternatives = page.getByRole('region', { name: /Pour revenir dans votre budget/ });
  const replace = alternatives.getByRole('button', { name: /^Remplacer .*Pizza quatre fromages.* par / });
  await expect(replace).toBeVisible();
  await expect(alternatives).toContainText('Pourquoi ?');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await replace.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: /remplacé par .* d'économie/ })).toBeVisible();
  await expect(cartLink(page)).toContainText('2');
  const cart = await (await page.request.get('/api/me/cart')).json();
  expect(cart.items).toHaveLength(1);
  expect(cart.items[0].product.id).not.toBe('FS-0106');
  expect(cart.items[0].product.priceBells).toBeLessThan(568);
  expect(cart.items[0].addedFrom).toBe('similar');

  // Le budget reste sur cet appareil, et peut être retiré
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mon budget : 500 clochettes' })).toBeVisible();
  await page.getByRole('button', { name: 'Retirer le budget' }).click();
  await expect(page.getByRole('button', { name: 'Fixer un budget' })).toBeVisible();
  await expect(page.getByRole('region', { name: /Pour revenir dans votre budget/ })).toHaveCount(0);
});
