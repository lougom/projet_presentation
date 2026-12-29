// Test E2E : la quantité d'un produit se change au clavier ou avec les boutons − et +.
import { expect, test } from '@playwright/test';

// Le choix de la quantité (fiche produit et panier) : boutons − et +, ou saisie directe.
test('la quantité se tape au clavier ou se choisit avec − et +', async ({ page }) => {
  await page.goto('/produits/FS-0001');
  const field = page.getByRole('textbox', { name: /^Quantité de Coral Bay Gourmet Baguette 1 pièce/ });
  await expect(field).toHaveValue('1');

  await field.fill('12');
  await field.press('Enter');
  await expect(field).toHaveValue('12');
  await page.getByRole('button', { name: /^Ajouter un :/ }).click();
  await expect(field).toHaveValue('13');

  // Ramenée au stock (59) ou à 1, lettres ignorées, champ vidé = quantité gardée
  await field.fill('500');
  await field.blur();
  await expect(field).toHaveValue('59');
  await field.fill('0');
  await field.press('Enter');
  await expect(field).toHaveValue('1');
  await field.fill('');
  await field.blur();
  await expect(field).toHaveValue('1');
});
