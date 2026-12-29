// Charge les trois CSV fournis et prépare les agrégats dont les features ont besoin.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseCsv } from './csv.ts';

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  unitPrice: number;
  unitBasis: string;
  labels: string[];
  // null = allergènes inconnus (champ vide dans le CSV) : jamais traités comme sûrs.
  allergens: string[] | null;
  nutriscore: string | null;
  stock: number;
}

export interface Villager {
  id: string;
  diets: string[];
  allergens: string[];
  favoriteCategories: string[];
}

export interface Purchase {
  dates: string[];
  quantity: number;
}

export interface Catalog {
  products: Map<string, Product>;
  villagers: Map<string, Villager>;
  // Pour chaque villageois : produit → dates d'achat (une par commande) et quantité totale.
  purchases: Map<string, Map<string, Purchase>>;
  // Pour chaque villageois : ses commandes, de la plus ancienne à la plus récente (liste de produits).
  orders: Map<string, string[][]>;
  // Nombre de villageois distincts ayant acheté chaque produit sur les 30 derniers jours.
  recentBuyers: Map<string, number>;
  // Produits achetés dans la même commande : produit → produit → nombre de commandes communes.
  coPurchases: Map<string, Map<string, number>>;
  // Dernière date des commandes fournies : sert de « aujourd'hui » pour que les réponses restent stables.
  today: string;
}

const list = (value: string) => (value === '' ? [] : value.split('|'));

export function loadCatalog(dataDir: string): Catalog {
  const read = (file: string) => parseCsv(readFileSync(path.join(dataDir, file), 'utf8'));

  const products = new Map<string, Product>();
  for (const row of read('flowshopper_catalog.csv')) {
    products.set(row.id, {
      id: row.id,
      name: row.name,
      brand: row.brand,
      category: row.category,
      subcategory: row.subcategory,
      price: Number(row.price_bells),
      unitPrice: Number(row.unit_price_bells),
      unitBasis: row.unit_price_basis,
      labels: list(row.labels),
      allergens: row.allergens === '' ? null : list(row.allergens),
      nutriscore: row.nutriscore || null,
      stock: Number(row.stock),
    });
  }

  const villagers = new Map<string, Villager>();
  for (const row of read('flowshopper_users.csv')) {
    villagers.set(row.user_id, {
      id: row.user_id,
      diets: list(row.declared_diets),
      allergens: list(row.declared_allergens),
      favoriteCategories: list(row.favorite_categories),
    });
  }

  const orderRows = read('flowshopper_orders.csv');
  const today = orderRows.reduce((max, row) => (row.order_date > max ? row.order_date : max), '');
  const since = shiftDays(today, -30);

  const purchases = new Map<string, Map<string, Purchase>>();
  const byOrder = new Map<string, { villager: string; date: string; products: string[] }>();
  const recent = new Map<string, Set<string>>();

  for (const row of orderRows) {
    let mine = purchases.get(row.user_id);
    if (!mine) purchases.set(row.user_id, (mine = new Map()));
    let purchase = mine.get(row.product_id);
    if (!purchase) mine.set(row.product_id, (purchase = { dates: [], quantity: 0 }));
    purchase.dates.push(row.order_date);
    purchase.quantity += Number(row.quantity);

    let order = byOrder.get(row.order_id);
    if (!order) byOrder.set(row.order_id, (order = { villager: row.user_id, date: row.order_date, products: [] }));
    order.products.push(row.product_id);

    if (row.order_date > since) {
      let buyers = recent.get(row.product_id);
      if (!buyers) recent.set(row.product_id, (buyers = new Set()));
      buyers.add(row.user_id);
    }
  }

  const orders = new Map<string, string[][]>();
  const coPurchases = new Map<string, Map<string, number>>();
  for (const order of [...byOrder.values()].sort((a, b) => a.date.localeCompare(b.date))) {
    let mine = orders.get(order.villager);
    if (!mine) orders.set(order.villager, (mine = []));
    mine.push(order.products);
    for (const a of order.products) {
      let links = coPurchases.get(a);
      if (!links) coPurchases.set(a, (links = new Map()));
      for (const b of order.products) if (a !== b) links.set(b, (links.get(b) ?? 0) + 1);
    }
  }

  const recentBuyers = new Map([...recent].map(([id, buyers]) => [id, buyers.size]));
  return { products, villagers, purchases, orders, recentBuyers, coPurchases, today };
}

export function shiftDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
