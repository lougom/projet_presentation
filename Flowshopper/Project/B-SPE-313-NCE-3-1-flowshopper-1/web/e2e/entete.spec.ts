// Test E2E de l'en-tête : menu sur téléphone (Échap, focus), grille à deux colonnes, mise en page ordinateur.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// En-tête : sur téléphone, Catalogue et le compte passent dans un menu ; sur ordinateur, tout est visible.

test('téléphone : le menu s’ouvre, se ferme avec Échap et rend le focus', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Menu : projet téléphone');
  await page.goto('/catalogue');
  const banner = page.getByRole('banner');
  const menuButton = banner.getByRole('button', { name: 'Menu' });

  await expect(banner.getByRole('link', { name: /^Panier/ })).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Affichage' })).toBeVisible();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(banner.getByRole('link', { name: 'Catalogue' })).toBeHidden();

  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  const menu = banner.getByRole('navigation', { name: 'Menu' });
  await expect(menu.getByRole('link', { name: 'Catalogue' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Se connecter' })).toBeVisible();
  const axe = await new AxeBuilder({ page }).include('header').analyze();
  expect(axe.violations).toEqual([]);

  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(menuButton).toBeFocused();

  // Un lien du menu ferme le menu en changeant de page
  await menuButton.click();
  await menu.getByRole('link', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
});

test('téléphone : deux produits côte à côte', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Grille : projet téléphone');
  await page.goto('/catalogue');
  const cards = page.getByRole('list', { name: 'Produits' }).getByRole('listitem');
  const [first, second] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
  expect(second!.y).toBe(first!.y);
  expect(second!.x).toBeGreaterThan(first!.x);
});

test('ordinateur : logo à gauche, panier à droite, pas de menu', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'En-tête : projet ordinateur');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/catalogue');
  const banner = page.getByRole('banner');
  await expect(banner.getByRole('button', { name: 'Menu' })).toBeHidden();
  await expect(banner.getByRole('link', { name: 'Catalogue' })).toBeVisible();
  const logo = await banner.getByRole('link', { name: 'Flowshopper' }).boundingBox();
  const cart = await banner.getByRole('link', { name: /^Panier/ }).boundingBox();
  expect(logo!.x).toBeLessThan(60);
  expect(cart!.x + cart!.width).toBeGreaterThan(1440 - 60);
  expect(Math.abs(cart!.y - logo!.y)).toBeLessThan(40);
});
