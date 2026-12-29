import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import pg from 'pg';

// Issue #29 : le villageois voit tout ce que la boutique sait de lui, puis efface tout, des deux côtés.
const MOCK_RECO = `http://localhost:${Number(process.env.E2E_MOCK_PORT ?? 8100)}`;
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
test.afterAll(() => db.end());

test('consulter ses données, puis tout effacer avec confirmation', async ({ page }) => {
  // Un nouveau compte qui accepte tout et regarde un produit
  await page.goto('/inscription');
  await page.getByRole('checkbox', { name: /Personnaliser mes suggestions/ }).check();
  await page.getByRole('checkbox', { name: /Mesurer l'usage du site/ }).check();
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  const idText = await page.getByText(/Votre identifiant de villageois : V-\d{4}/).textContent();
  const villagerId = idText!.match(/V-\d{4,}/)![0];
  await page.goto('/produits/FS-0001');
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/Chargement/);
  // Le tracker envoie ses lots toutes les 5 s
  await expect.poll(async () => (await db.query("SELECT 1 FROM event WHERE villager_id = $1 AND type = 'product_viewed'", [villagerId])).rowCount, { timeout: 10_000 }).toBeGreaterThan(0);

  // « Mes données » : tout est là
  await page.getByRole('contentinfo').getByRole('link', { name: 'Mes données' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mes données');
  await expect(page.getByRole('region', { name: 'Profil' })).toContainText(villagerId);
  await expect(page.getByRole('region', { name: 'Consentements' })).toContainText('Personnalisation : acceptée');
  await expect(page.getByRole('region', { name: 'Ce que vous avez fait sur le site' })).toContainText('product_viewed');
  await expect(page.getByRole('link', { name: /Télécharger mes données/ })).toHaveAttribute('download');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Confirmation claire avant : rien n'est effacé tant que la case n'est pas cochée
  await page.getByRole('button', { name: 'Effacer toutes mes données…' }).click();
  await expect(page.getByRole('heading', { name: "Êtes-vous sûr ? C'est définitif." })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Oui, tout effacer' })).toBeDisabled();
  await page.getByRole('checkbox', { name: "J'ai compris, je veux tout effacer" }).check();
  await page.getByRole('button', { name: 'Oui, tout effacer' }).click();

  // Confirmation claire après
  await expect(page).toHaveURL(/\/donnees-effacees$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vos données ont été effacées');
  await expect(page.getByText("C'est fait côté recommandations.")).toBeVisible();

  // Terminé quand : les événements ont disparu des deux côtés
  expect((await db.query('SELECT 1 FROM event WHERE villager_id = $1', [villagerId])).rowCount).toBe(0);
  expect((await db.query('SELECT 1 FROM villager WHERE id = $1', [villagerId])).rowCount).toBe(0);
  const fromReco = await fetch(`${MOCK_RECO}/reco/usual?villagerId=${villagerId}&k=3`);
  expect(fromReco.status).toBe(404);

  // L'ancien identifiant ne connecte plus personne
  await page.goto('/connexion');
  await page.getByLabel('Identifiant de villageois').fill(villagerId);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toContainText('Connexion impossible');
});

test("« Effacer mon compte » du profil mène directement à la zone d'effacement, sans rien effacer", async ({ page }, testInfo) => {
  const villagerId = testInfo.project.name === 'mobile' ? 'V-0938' : 'V-0939';
  await page.request.post('/api/auth/villager', { data: { villagerId } });
  await page.goto('/profil');
  // Visible en haut du profil, sans défiler
  const link = page.getByRole('link', { name: 'Effacer mon compte' });
  await expect(link).toBeInViewport();
  await link.click();

  await expect(page).toHaveURL(/\/mes-donnees#effacer$/);
  await expect(page.getByRole('heading', { name: 'Effacer toutes mes données' })).toBeFocused();
  await expect(page.getByRole('region', { name: 'Effacer toutes mes données' })).toContainText('Zone sensible');
  await expect(page.getByRole('button', { name: 'Effacer toutes mes données…' })).toBeInViewport();
  // Rien n'est effacé tant que la confirmation n'est pas faite
  expect((await db.query('SELECT 1 FROM villager WHERE id = $1', [villagerId])).rowCount).toBe(1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
