-- Effacement d'un villageois (issue #29, CONTRACT.md section 6 « Effacement d'un villageois »).

-- Les commandes sont gardées pour la comptabilité (obligation légale), sans lien avec le profil effacé
ALTER TABLE customer_order ALTER COLUMN villager_id DROP NOT NULL;
ALTER TABLE customer_order DROP CONSTRAINT IF EXISTS customer_order_villager_id_fkey;
ALTER TABLE customer_order ADD CONSTRAINT customer_order_villager_id_fkey
  FOREIGN KEY (villager_id) REFERENCES villager (id) ON DELETE SET NULL;

-- Demandes d'effacement envoyées à la reco : réessayées jusqu'au 204, visibles dans le back-office en attendant.
-- Pas de clé étrangère : le villageois n'existe plus côté site, seule la demande reste.
CREATE TABLE villager_erasure (
  villager_id     TEXT PRIMARY KEY,
  requested_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  attempts        INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ,          -- NULL une fois confirmée
  last_error      TEXT,
  confirmed_at    TIMESTAMPTZ           -- 204 (ou 404) reçu de la reco
);
CREATE INDEX villager_erasure_pending_idx ON villager_erasure (next_attempt_at) WHERE confirmed_at IS NULL;
