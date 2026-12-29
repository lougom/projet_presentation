-- Suggestions écartées par un villageois (issue #14) : bouton « Ignorer » d'une carte.
-- Gardées par le site pour que le produit ne revienne pas au prochain affichage, même si la reco
-- le propose encore. Effacer un villageois efface ses rejets.
CREATE TABLE suggestion_dismissal (
  villager_id  TEXT NOT NULL REFERENCES villager (id) ON DELETE CASCADE,
  feature      TEXT NOT NULL CHECK (feature IN ('trending', 'dont_forget', 'similar', 'for_you', 'cold_start')),
  product_id   TEXT NOT NULL REFERENCES product (id),
  dismissed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (villager_id, feature, product_id)
);
