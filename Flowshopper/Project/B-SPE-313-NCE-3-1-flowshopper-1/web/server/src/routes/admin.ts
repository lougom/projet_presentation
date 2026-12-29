// Back-office : actions de l'équipe de Nook. Pour l'instant, la correction du stock (issue #8),
// qui est aussi la façon de montrer le temps réel : le stock change en direct sur la page produit.
import { Router } from 'express';
import { requireStaff } from '../auth.ts';
import { query } from '../db.ts';
import { badRequest, notFound } from '../errors.ts';
import { pendingErasures } from '../privacy/erasure.ts';
import { stockChanged } from '../realtime/notify.ts';

export const adminRouter = Router();

const MAX_STOCK = 100_000;

// PUT /api/admin/products/:id/stock { "stock": 12 } (rôle manager)
adminRouter.put('/products/:id/stock', requireStaff('manager'), async (req, res) => {
  const stock = req.body?.stock;
  if (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK) {
    throw badRequest('invalid_parameter', `stock doit être un entier entre 0 et ${MAX_STOCK}`, { parameter: 'stock' });
  }
  // Stock d'avant gardé pour savoir si le produit passe en rupture ou revient en stock (signalement à la reco)
  const { rows: [row] } = await query<{ id: string; stock: number; before: number }>(
    `WITH old AS (SELECT stock FROM product WHERE id = $1 FOR UPDATE)
     UPDATE product p SET stock = $2, updated_at = now() FROM old WHERE p.id = $1
     RETURNING p.id, p.stock, old.stock AS before`,
    [req.params.id, stock],
  );
  if (!row) throw notFound('product_not_found', `Produit ${req.params.id} introuvable`);
  void stockChanged(row.id, row.stock, row.before);
  res.json({ productId: row.id, stock: row.stock, available: row.stock > 0 });
});

// GET /api/admin/erasures : effacements pas encore confirmés par la reco (contrat, section 6), pour toute l'équipe
adminRouter.get('/erasures', requireStaff(), async (_req, res) => {
  res.json({ items: await pendingErasures() });
});
