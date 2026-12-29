// Panier du villageois connecté (issue #13). Comme pour /api/me, le villageois vient de la session, jamais de l'URL.
import { Router } from 'express';
import { requireVillager } from '../auth.ts';
import { query } from '../db.ts';
import { ApiError, badRequest, notFound } from '../errors.ts';
import { type Product, type ProductRow, toApi } from './products.ts';

export const cartRouter = Router();
cartRouter.use(requireVillager);

// D'où vient l'ajout, pour les statistiques du back-office (colonne cart_item.added_from).
const SOURCES = ['manual', 'usual_cart', 'trending', 'dont_forget', 'similar', 'for_you', 'cold_start', 'search_reorder'];
const MAX_QUANTITY = 99;

export interface CartLine {
  product: Product;
  quantity: number;
  addedFrom: string;
  // false si le produit est passé en rupture ou si le stock ne couvre plus la quantité
  available: boolean;
}

export interface Cart {
  items: CartLine[];
  itemCount: number;
  // Total des seules lignes disponibles : c'est ce qui sera payé
  totalBells: number;
}

const villagerOf = (req: { auth?: { kind: string; villagerId?: string } }) => req.auth!.villagerId!;

export async function readCart(villagerId: string): Promise<Cart> {
  const { rows } = await query<ProductRow & { quantity: number; added_from: string }>(
    `SELECT p.*, c.quantity, c.added_from
     FROM cart_item c JOIN product p ON p.id = c.product_id
     WHERE c.villager_id = $1
     ORDER BY c.added_at, p.id`,
    [villagerId],
  );
  const items = rows.map((row) => ({
    product: toApi(row),
    quantity: row.quantity,
    addedFrom: row.added_from,
    available: row.stock >= row.quantity,
  }));
  const available = items.filter((line) => line.available);
  return {
    items,
    itemCount: available.reduce((sum, line) => sum + line.quantity, 0),
    totalBells: available.reduce((sum, line) => sum + line.quantity * line.product.priceBells, 0),
  };
}

// GET /api/me/cart
cartRouter.get('/', async (req, res) => {
  res.json(await readCart(villagerOf(req)));
});

// PUT /api/me/cart/items/FS-0001 { "quantity": 2, "addedFrom": "similar" } : ajoute ou change la quantité
cartRouter.put('/items/:productId', async (req, res) => {
  const quantity = req.body?.quantity;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw badRequest('invalid_parameter', `quantity doit être un entier entre 1 et ${MAX_QUANTITY}`, { parameter: 'quantity' });
  }
  const addedFrom = req.body?.addedFrom ?? 'manual';
  if (!SOURCES.includes(addedFrom)) {
    throw badRequest('invalid_parameter', `addedFrom accepte : ${SOURCES.join(', ')}`, { parameter: 'addedFrom' });
  }

  const { rows: [product] } = await query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [req.params.productId]);
  if (!product) throw notFound('product_not_found', `Produit ${req.params.productId} introuvable`);
  if (product.stock === 0) throw new ApiError(409, 'out_of_stock', 'Ce produit est en rupture de stock');
  if (quantity > product.stock) {
    throw new ApiError(409, 'insufficient_stock', `Il ne reste que ${product.stock} exemplaire(s)`, { available: product.stock });
  }

  // La source d'origine est gardée quand on change seulement la quantité.
  await query(
    `INSERT INTO cart_item (villager_id, product_id, quantity, added_from) VALUES ($1, $2, $3, $4)
     ON CONFLICT (villager_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
    [villagerOf(req), req.params.productId, quantity, addedFrom],
  );
  res.json(await readCart(villagerOf(req)));
});

// POST /api/me/cart/reorder { "orderId": "O-000123" } : remet dans le panier les produits d'une commande passée (issue #15).
// Sans orderId : la dernière commande payée, le « panier habituel ». Un produit en rupture n'est pas ajouté : il est signalé.
cartRouter.post('/reorder', async (req, res) => {
  const villagerId = villagerOf(req);
  const orderId = req.body?.orderId;
  if (orderId !== undefined && typeof orderId !== 'string') {
    throw badRequest('invalid_parameter', 'orderId doit être une chaîne', { parameter: 'orderId' });
  }
  const { rows: [order] } = orderId
    ? await query<{ id: string }>('SELECT id FROM customer_order WHERE id = $1 AND villager_id = $2', [orderId, villagerId])
    : await query<{ id: string }>(
      `SELECT id FROM customer_order WHERE villager_id = $1 AND status = 'paid' ORDER BY created_at DESC, id DESC LIMIT 1`,
      [villagerId],
    );
  if (!order) throw notFound('order_not_found', orderId ? `Commande ${orderId} introuvable` : 'Aucune commande passée');

  const { rows } = await query<ProductRow & { ordered: number; in_cart: number | null }>(
    `SELECT p.*, oi.quantity AS ordered, c.quantity AS in_cart
     FROM order_item oi JOIN product p ON p.id = oi.product_id
     LEFT JOIN cart_item c ON c.villager_id = $2 AND c.product_id = p.id
     WHERE oi.order_id = $1
     ORDER BY p.id`,
    [order.id, villagerId],
  );
  const added: { productId: string; quantity: number }[] = [];
  const outOfStock: Product[] = [];
  for (const row of rows) {
    if (row.stock <= 0) {
      outOfStock.push(toApi(row));
      continue;
    }
    const inCart = row.in_cart ?? 0;
    // Jamais moins que ce qui est déjà dans le panier, jamais plus que le stock
    const quantity = Math.min(Math.max(inCart, row.ordered), row.stock, MAX_QUANTITY);
    if (quantity <= inCart) continue;
    await query(
      `INSERT INTO cart_item (villager_id, product_id, quantity, added_from) VALUES ($1, $2, $3, 'usual_cart')
       ON CONFLICT (villager_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
      [villagerId, row.id, quantity],
    );
    added.push({ productId: row.id, quantity: quantity - inCart });
  }
  res.json({ orderId: order.id, added, outOfStock, cart: await readCart(villagerId) });
});

// DELETE /api/me/cart/items/FS-0001
cartRouter.delete('/items/:productId', async (req, res) => {
  await query('DELETE FROM cart_item WHERE villager_id = $1 AND product_id = $2', [villagerOf(req), req.params.productId]);
  res.json(await readCart(villagerOf(req)));
});

// DELETE /api/me/cart : vide le panier
cartRouter.delete('/', async (req, res) => {
  await query('DELETE FROM cart_item WHERE villager_id = $1', [villagerOf(req)]);
  res.json(await readCart(villagerOf(req)));
});
