-- Issue #63 : nom français et texte de recherche des produits (DECISIONS.md, 27/11/2026).
-- Remplis par le seed à partir de db/translations/products-fr.json, le CSV fourni reste en anglais.
ALTER TABLE product
  ADD COLUMN name_fr     TEXT,
  ADD COLUMN search_name TEXT NOT NULL DEFAULT '', -- nom français + nom anglais, minuscules sans accents
  ADD COLUMN search_text TEXT NOT NULL DEFAULT ''; -- + mots-clés, marque et description
