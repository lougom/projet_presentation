// Noms et mots-clés français des produits (issue #63). Le CSV fourni est en anglais et n'est pas modifié :
// la traduction vient de db/translations/products-fr.json et est appliquée à chaque seed.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { PoolClient } from 'pg';
import { normalize } from '../src/text.ts';

// Pour chaque nom anglais sans marque ni contenance : [nom français, mots-clés en plus…].
const translations: Record<string, string[]> = JSON.parse(
  readFileSync(path.join(import.meta.dirname, 'translations/products-fr.json'), 'utf8'),
);

const SIZE = /\s+(\d[\d.,]*\s*(?:g|kg|ml|L)|pack of (\d+)|(\d+) pieces?)$/i;

export interface FrenchFields {
  nameFr: string;
  searchName: string;
  searchText: string;
}

// « Coral Bay Gourmet Baguette 1 piece » → « Coral Bay Gourmet Baguette 1 pièce ».
export function frenchFields(p: { name: string; brand: string; description: string }): FrenchFields {
  const withoutBrand = p.name.startsWith(p.brand) ? p.name.slice(p.brand.length).trim() : p.name;
  const size = withoutBrand.match(SIZE);
  const item = size ? withoutBrand.slice(0, size.index).trim() : withoutBrand;
  const [fr = item, ...keywords] = translations[item] ?? [];

  let sizeFr = '';
  if (size?.[2]) sizeFr = `lot de ${size[2]}`;
  else if (size?.[3]) sizeFr = `${size[3]} ${Number(size[3]) > 1 ? 'pièces' : 'pièce'}`;
  else if (size) sizeFr = size[1];

  const nameFr = [p.brand, fr, sizeFr].filter(Boolean).join(' ');
  return {
    nameFr,
    // Le nom anglais reste cherchable : « bread » trouve toujours le pain.
    searchName: normalize(`${nameFr} ${p.name}`),
    searchText: normalize([nameFr, ...keywords, p.name, p.brand, p.description].join(' ')),
  };
}

// Met à jour les champs français de tous les produits, même dans une base déjà remplie.
export async function applyFrench(client: PoolClient) {
  const { rows } = await client.query<{ id: string; name: string; brand: string; description: string }>(
    'SELECT id, name, brand, description FROM product',
  );
  const fields = rows.map((p) => ({ id: p.id, ...frenchFields(p) }));
  await client.query(
    `UPDATE product SET name_fr = f."nameFr", search_name = f."searchName", search_text = f."searchText"
     FROM jsonb_to_recordset($1::jsonb) AS f(id text, "nameFr" text, "searchName" text, "searchText" text)
     WHERE product.id = f.id`,
    [JSON.stringify(fields)],
  );
  return fields.length;
}
