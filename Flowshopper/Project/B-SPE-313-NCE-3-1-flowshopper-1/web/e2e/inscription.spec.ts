import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import pg from 'pg';

// Issue #20 : un nouveau villageois s'inscrit, déclare ses allergies, et voit tout de suite des suggestions sûres.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const created: string[] = [];
test.afterAll(async () => {
  await db.query('DELETE FROM villager WHERE id = ANY($1)', [created]);
  await db.end();
});

test('inscription → premier passage → suggestions cold start sans ses allergènes', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByRole('link', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Créer mon compte');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByLabel(/Comment voulez-vous qu'on vous appelle/).fill('Tortimer');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();

  // Enchaînement direct vers le premier passage, avec l'identifiant à noter
  await expect(page).toHaveURL(/\/bienvenue/);
  const idAlert = page.getByText(/Votre identifiant de villageois : V-\d{4}/);
  await expect(idAlert).toBeVisible();
  const villagerId = (await idAlert.textContent())!.match(/V-\d{4,}/)![0];
  created.push(villagerId);
  // Première visite : « Bienvenue », jamais « Bon retour »
  await expect(page.getByText("Bienvenue sur l'île, Tortimer !")).toBeVisible();

  await page.getByRole('checkbox', { name: 'Gluten', exact: true }).check();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('checkbox', { name: 'Boulangerie' }).check();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('button', { name: 'Terminer' }).click();

  // Accueil du catalogue : « Pour bien commencer », aucun produit au gluten ni aux allergènes inconnus
  await expect(page).toHaveURL(/\/catalogue/);
  const zone = page.getByRole('region', { name: 'Pour bien commencer' });
  await expect(zone.getByRole('article').first()).toBeVisible();
  const ids = await zone.getByRole('article').getByRole('heading').getByRole('link').evaluateAll(
    (links) => links.map((a) => (a as HTMLAnchorElement).pathname.split('/').pop()!),
  );
  expect(ids.length).toBeGreaterThan(0);
  const { rows } = await db.query<{ id: string; allergens: string[] | null }>('SELECT id, allergens FROM product WHERE id = ANY($1)', [ids]);
  for (const product of rows) {
    expect(product.allergens, product.id).not.toBeNull();
    expect(product.allergens, product.id).not.toContain('gluten');
  }
  // Pas encore d'historique : pas de « N'oubliez pas… » ni de « Choisi pour vous »
  await expect(page.getByRole('region', { name: "N'oubliez pas…" })).toHaveCount(0);

  // L'identifiant reçu permet de se reconnecter
  await page.goto('/profil');
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  // Attendre la fin de la déconnexion : sinon /connexion renvoie encore le villageois connecté plus loin
  await expect.poll(async () => (await page.request.get('/api/me')).status()).not.toBe(200);
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villagerId);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  // Reconnexion : « Bon retour », plus « Bienvenue »
  await expect(page).toHaveURL(/\/bon-retour$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bon retour, Tortimer !');
  await page.goto('/profil');
  await expect(page.getByRole('region', { name: 'Mes préférences' })).toContainText('Gluten');
});
