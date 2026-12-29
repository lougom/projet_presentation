import { expect, test, type APIRequestContext } from '@playwright/test';

// Temps réel (issue #8) : stock en direct sur deux onglets, reconnexion seule après une coupure.
const STAFF_PASSWORD = process.env.STAFF_PASSWORD ?? 'ile-de-nook';

// Un produit par projet (ordinateur, téléphone) : les deux tournent en parallèle.
// Produits qu'aucun autre test n'utilise : ce test les met en rupture, panier.spec.ts ajoutait FS-0002 au même moment.
const productFor = (project: string) => (project === 'mobile' ? 'FS-0071' : 'FS-0070');

async function setStock(request: APIRequestContext, productId: string, stock: number) {
  await request.post('/api/auth/staff', { data: { staffId: 'nook', password: STAFF_PASSWORD } });
  const res = await request.put(`/api/admin/products/${productId}/stock`, { data: { stock } });
  expect(res.ok()).toBeTruthy();
}

test('le gérant change un stock : deux onglets ouverts sur la fiche le voient sans recharger', async ({ browser, request }, info) => {
  const productId = productFor(info.project.name);
  await setStock(request, productId, 40);

  const visitor = await browser.newContext({ ...info.project.use });
  const tabs = [await visitor.newPage(), await visitor.newPage()];
  for (const tab of tabs) {
    await tab.goto(`/produits/${productId}`);
    await expect(tab.getByText('En stock : 40 disponibles')).toBeVisible();
  }

  // Le gérant corrige le stock depuis le back-office, dans un autre navigateur
  const staff = await browser.newContext({ ...info.project.use });
  const admin = await staff.newPage();
  await admin.goto('/admin/connexion');
  await admin.getByLabel('Identifiant').fill('nook');
  await admin.getByLabel('Mot de passe').fill(STAFF_PASSWORD);
  await admin.getByRole('button', { name: 'Se connecter' }).click();
  await expect(admin.getByRole('heading', { name: 'Alertes en direct' })).toBeVisible();

  await admin.getByLabel('Produit (ex. FS-0001)').fill(productId);
  await admin.getByLabel('Nouveau stock').fill('3');
  await admin.getByRole('button', { name: 'Enregistrer' }).click();
  for (const tab of tabs) await expect(tab.getByText('Plus que 3 en stock')).toBeVisible();

  await admin.getByLabel('Nouveau stock').fill('0');
  await admin.getByRole('button', { name: 'Enregistrer' }).click();
  for (const tab of tabs) {
    await expect(tab.getByText('Rupture de stock')).toBeVisible();
    await expect(tab.getByRole('button', { name: 'En rupture' })).toBeDisabled();
  }
  // Le back-office reçoit l'alerte de rupture en direct
  await expect(admin.getByRole('listitem').filter({ hasText: productId })).toContainText('en rupture');

  // Annoncé au lecteur d'écran, sans voler le focus
  // aria-atomic : la zone d'annonces commune, pas celle du sélecteur de quantité
  await expect(tabs[0].locator('[aria-live="polite"][aria-atomic="true"]')).toContainText(/rupture de stock/i, { timeout: 15_000 });

  await setStock(request, productId, 40);
  await visitor.close();
  await staff.close();
});

test('coupure du temps réel : bandeau après 5 s, reconnexion seule, puis stock relu', async ({ page, request }, info) => {
  test.setTimeout(60_000);
  const productId = productFor(info.project.name);
  await setStock(request, productId, 40);

  // On simule la coupure du serveur temps réel : les connexions sont fermées tant que « down » est vrai
  let down = false;
  const sockets: { close: () => Promise<void> }[] = [];
  await page.routeWebSocket('**/ws', (ws) => {
    if (down) return void ws.close();
    ws.connectToServer();
    sockets.push(ws);
  });

  const socket = page.waitForEvent('websocket');
  await page.goto(`/produits/${productId}`);
  await expect(page.getByText('En stock : 40 disponibles')).toBeVisible();
  // Abonnement confirmé par le serveur avant de couper
  await (await socket).waitForEvent('framereceived', (f) => String(f.payload).includes('"subscribed"'));

  down = true;
  await Promise.all(sockets.map((s) => s.close()));
  const banner = page.getByText('Mises à jour en direct interrompues, reconnexion…');
  await expect(banner).toBeHidden({ timeout: 4000 }); // pas avant 5 s
  await expect(banner).toBeVisible({ timeout: 8000 });

  // Pendant la coupure, le stock change : le message est perdu…
  await setStock(request, productId, 5);
  await expect(page.getByText('En stock : 40 disponibles')).toBeVisible();

  // …puis le serveur revient : la page se reconnecte seule et relit le stock par l'API
  down = false;
  await expect(banner).toBeHidden({ timeout: 35_000 });
  await expect(page.getByText('Plus que 5 en stock')).toBeVisible();

  // Et le direct refonctionne
  await setStock(request, productId, 2);
  await expect(page.getByText('Plus que 2 en stock')).toBeVisible();
  await setStock(request, productId, 40);
});
