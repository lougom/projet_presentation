-- Vue « Ventes et stock » (issue #31) : ce que la reco sait des ruptures.
-- Une ligne par produit, mise à jour à chaque signalement (PUT /products/{id}/availability, CONTRACT.md section 6).
CREATE TABLE IF NOT EXISTS reco_availability_report (
  product_id  TEXT PRIMARY KEY REFERENCES product (id) ON DELETE CASCADE,
  available   BOOLEAN NOT NULL,                 -- ce qu'on a voulu dire à la reco
  stock       INTEGER NOT NULL,
  delivered   BOOLEAN NOT NULL,                 -- la reco a répondu 2xx
  reported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Meilleures et pires ventes sur une période
CREATE INDEX IF NOT EXISTS customer_order_paid_idx ON customer_order (paid_at) WHERE status = 'paid';
