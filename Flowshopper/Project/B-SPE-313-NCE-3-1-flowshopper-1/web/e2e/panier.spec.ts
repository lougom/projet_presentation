// Test E2E du panier : ajout, modification, rechargement, conditions pour payer.
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Issue #13 : panier lié au compte, utilisable au clavier et au lecteur d'écran.
// Un villageois par projet (ordinateur, téléphone) : les deux tournent en parallèle sans se gêner.
const villagerFor = (project: string) => (project === 'mobile' ? 'V-0996' : 'V-0997');

const cartLink = (page: Page) => page.getByRole('link', { name: /^Panier/ });
const notice = (page: Page) => page.getByRole('status').filter({ hasText: /panier/ });

async function signIn(page: Page, villagerId: string) {
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villagerId);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/bon-retour$/);
  // Chaque test part d'un panier vide.
  await page.request.delete('/api/me/cart');
}

test('sans compte, « Ajouter » passe par la connexion puis revient au catalogue', async ({ page }, testInfo) => {
  await page.goto('/catalogue');
  await page.getByRole('list', { name: 'Produits' }).getByRole('button', { name: 'Ajouter' }).first().click();
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fcatalogue/);
  await page.getByLabel('Identifiant de villageois').fill(villagerFor(testInfo.project.name));
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/catalogue$/);
});

test('ajoute au panier, annonce l\'ajout et met à jour le compteur', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name));
  await page.goto('/catalogue');
  const baguette = page.getByRole('list', { name: 'Produits' }).getByRole('article').filter({ hasText: 'Coral Bay Gourmet Baguette 1 pièce' });
  await baguette.getByRole('button', { name: 'Ajouter' }).click();
  await expect(notice(page)).toContainText('Coral Bay Gourmet Baguette 1 pièce ajouté au panier (1 au total).');
  await baguette.getByRole('button', { name: 'Ajouter' }).click();
  await expect(notice(page)).toContainText('(2 au total)');
  await expect(cartLink(page)).toHaveAccessibleName('Panier , 2 articles');

  // Depuis la fiche, avec une quantité choisie.
  await page.goto('/produits/FS-0002');
  await page.getByRole('button', { name: /^Ajouter un :/ }).click();
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
  await expect(cartLink(page)).toHaveAccessibleName('Panier , 4 articles');
});

test('modifie, retire et garde le panier après un rechargement, au clavier', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name));
  await page.request.put('/api/me/cart/items/FS-0001', { data: { quantity: 1 } });
  await page.request.put('/api/me/cart/items/FS-0002', { data: { quantity: 1 } });
  await page.goto('/panier');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mon panier');
  await expect(page.getByRole('complementary', { name: 'Récapitulatif' })).toContainText('624 clochettes');

  // Augmenter la quantité au clavier : Tab jusqu'au bouton, puis Entrée.
  const plus = page.getByRole('button', { name: 'Ajouter un : Coral Bay Gourmet Baguette 1 pièce' });
  await plus.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('complementary', { name: 'Récapitulatif' })).toContainText('797 clochettes');

  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Récapitulatif' })).toContainText('797 clochettes');

  await page.getByRole('button', { name: 'Retirer Coral Bay Gourmet Brioche tranchée 400 g du panier' }).click();
  await expect(notice(page)).toContainText('retiré du panier');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);

  await page.getByRole('button', { name: 'Vider le panier' }).click();
  await page.getByRole('button', { name: 'Oui, vider' }).click();
  await expect(page.getByRole('heading', { name: 'Votre panier est vide.' })).toBeVisible();
});

test('bloque le paiement tant qu\'un produit manque de stock', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name));
  await page.request.put('/api/me/cart/items/FS-0001', { data: { quantity: 1 } });
  // Le stock tombe sous la quantité du panier : on simule la réponse du serveur.
  await page.route('**/api/me/cart', async (route) => {
    const response = await route.fetch();
    const cart = await response.json();
    cart.items[0].available = false;
    cart.items[0].product.stock = 0;
    cart.itemCount = 0;
    cart.totalBells = 0;
    await route.fulfill({ response, json: cart });
  });
  await page.goto('/panier');
  await expect(page.getByRole('main').getByRole('note')).toContainText('ne sont plus disponibles');
  await expect(page.getByText('En rupture de stock')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Payer/ })).toBeDisabled();
});

test('le bouton Payer explique quand le paiement n\'est pas encore disponible', async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name));
  await page.request.put('/api/me/cart/items/FS-0001', { data: { quantity: 1 } });
  await page.goto('/panier');
  await page.getByRole('button', { name: 'Payer 173 clochettes' }).click();
  // Remplacé par la redirection vers Stripe quand la route de paiement (#17) sera là.
  await expect(page.getByRole('alert')).toContainText(/paiement/i);
});

test("n'a aucune erreur axe-core sur le panier", async ({ page }, testInfo) => {
  await signIn(page, villagerFor(testInfo.project.name));
  await page.request.put('/api/me/cart/items/FS-0001', { data: { quantity: 2 } });
  await page.goto('/panier');
  await expect(page.getByRole('complementary', { name: 'Récapitulatif' })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} : ${v.help} (${v.nodes.length})`)).toEqual([]);
});
