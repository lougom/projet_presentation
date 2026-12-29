-- Flowshopper : schéma initial (issue #1)
-- Conventions : tables au singulier, snake_case, identifiants du CSV gardés tels quels
-- (V-0001, FS-0001, O-000001) pour que la reco et le site parlent des mêmes objets.

-- ---------------------------------------------------------------------------
-- Villageois
-- ---------------------------------------------------------------------------
-- Les 1000 villageois de l'historique (source = 'history') gardent leur id V-XXXX.
-- Un villageois inscrit sur le site (source = 'signup') reçoit un nouvel id, sans historique.
-- On ne stocke QUE ce que le villageois déclare : aucune donnée déduite de ses achats.
CREATE TABLE villager (
  id                  TEXT PRIMARY KEY,
  display_name        TEXT,
  source              TEXT NOT NULL CHECK (source IN ('history', 'signup')),
  declared_diets      TEXT[] NOT NULL DEFAULT '{}',   -- ex : {vegan, gluten_free}
  declared_allergens  TEXT[] NOT NULL DEFAULT '{}',   -- ex : {milk, nuts}
  favorite_categories TEXT[] NOT NULL DEFAULT '{}',   -- ex : {Bakery, Dairy & Eggs}
  -- Préférences d'affichage choisies par le villageois (taille du texte, contraste,
  -- animations réduites, nombre de suggestions...). Jamais un handicap ou un état de santé.
  display_prefs       JSONB NOT NULL DEFAULT '{}',
  onboarding_done     BOOLEAN NOT NULL DEFAULT false, -- a passé l'écran « premier passage »
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ids des villageois inscrits sur le site : V-1001, V-1002... (après ceux de l'historique)
CREATE SEQUENCE villager_signup_seq START 1001;

-- ---------------------------------------------------------------------------
-- Équipe de Nook (back-office)
-- ---------------------------------------------------------------------------
CREATE TABLE staff (
  id           TEXT PRIMARY KEY,                     -- identifiant de connexion, ex : 'nook'
  display_name TEXT NOT NULL,
  role         TEXT NOT NULL CHECK (role IN ('manager', 'analyst')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
CREATE TABLE product (
  id               TEXT PRIMARY KEY,                 -- FS-0001
  name             TEXT NOT NULL,
  brand            TEXT NOT NULL,
  category         TEXT NOT NULL,
  subcategory      TEXT NOT NULL,
  description      TEXT NOT NULL DEFAULT '',
  size             NUMERIC NOT NULL,
  unit             TEXT NOT NULL,                    -- g, ml, piece...
  price_bells      INTEGER NOT NULL CHECK (price_bells >= 0),
  unit_price_bells NUMERIC NOT NULL,
  unit_price_basis TEXT NOT NULL CHECK (unit_price_basis IN ('per kg', 'per L', 'per piece')),
  labels           TEXT[] NOT NULL DEFAULT '{}',     -- {vegan, gluten_free, organic...}
  -- NULL = allergènes INCONNUS (champ vide dans le CSV), jamais considérés comme sûrs.
  -- '{}' = aucun allergène. Voir DECISIONS.md, 25/11/2026.
  allergens        TEXT[],
  stock            INTEGER NOT NULL CHECK (stock >= 0),
  energy_kcal      NUMERIC,                          -- valeurs nutritionnelles pour 100 g / 100 ml,
  fat_g            NUMERIC,                          -- NULL pour les produits non alimentaires
  saturated_fat_g  NUMERIC,
  sugars_g         NUMERIC,
  salt_g           NUMERIC,
  protein_g        NUMERIC,
  fiber_g          NUMERIC,
  nutriscore       CHAR(1) CHECK (nutriscore IN ('A', 'B', 'C', 'D', 'E')),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX product_category_idx ON product (category, subcategory);
CREATE INDEX product_out_of_stock_idx ON product (id) WHERE stock = 0;

-- ---------------------------------------------------------------------------
-- Panier (un panier en cours par villageois)
-- ---------------------------------------------------------------------------
CREATE TABLE cart_item (
  villager_id TEXT NOT NULL REFERENCES villager (id) ON DELETE CASCADE,
  product_id  TEXT NOT NULL REFERENCES product (id),
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  -- d'où vient l'ajout : 'manual', 'usual_cart', ou la fonctionnalité reco
  -- ('trending', 'buy_again', 'similar', 'for_you', 'cold_start') -> stats du back-office
  added_from  TEXT NOT NULL DEFAULT 'manual',
  added_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (villager_id, product_id)
);

-- ---------------------------------------------------------------------------
-- Commandes (historique fourni + commandes passées sur le site)
-- ---------------------------------------------------------------------------
-- "order" est un mot réservé en SQL, d'où customer_order.
CREATE TABLE customer_order (
  id                         TEXT PRIMARY KEY,       -- O-000001 (historique) / O-S-<uuid> (site)
  villager_id                TEXT NOT NULL REFERENCES villager (id),
  order_number               INTEGER,                -- rang de la commande pour ce villageois
  source                     TEXT NOT NULL CHECK (source IN ('history', 'site')),
  status                     TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
  total_bells                INTEGER,                -- NULL pour l'historique (prix d'époque inconnus)
  stripe_checkout_session_id TEXT UNIQUE,
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at                    TIMESTAMPTZ             -- rempli UNIQUEMENT par le webhook Stripe
);

CREATE INDEX customer_order_villager_idx ON customer_order (villager_id, created_at DESC);

CREATE TABLE order_item (
  order_id         TEXT NOT NULL REFERENCES customer_order (id) ON DELETE CASCADE,
  product_id       TEXT NOT NULL REFERENCES product (id),
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_bells INTEGER,                          -- NULL pour l'historique
  PRIMARY KEY (order_id, product_id)
);

CREATE INDEX order_item_product_idx ON order_item (product_id);

-- Webhooks Stripe déjà traités : un event reçu deux fois n'est traité qu'une fois (#17)
CREATE TABLE payment_webhook_event (
  id           TEXT PRIMARY KEY,                     -- evt_... fourni par Stripe
  type         TEXT NOT NULL,
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- Consentements (RGPD) : table en ajout seul
-- ---------------------------------------------------------------------------
-- Chaque choix du villageois ajoute une ligne : la plus récente donne l'état courant,
-- les précédentes servent de preuve. Les deux finalités sont séparées.
CREATE TABLE consent (
  id             BIGSERIAL PRIMARY KEY,
  villager_id    TEXT NOT NULL REFERENCES villager (id) ON DELETE CASCADE,
  purpose        TEXT NOT NULL CHECK (purpose IN ('personalization', 'analytics')),
  granted        BOOLEAN NOT NULL,
  policy_version TEXT NOT NULL,                      -- version du texte affiché au villageois
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX consent_villager_idx ON consent (villager_id, purpose, created_at DESC);

CREATE VIEW current_consent AS
  SELECT DISTINCT ON (villager_id, purpose) villager_id, purpose, granted, policy_version, created_at
  FROM consent
  ORDER BY villager_id, purpose, created_at DESC, id DESC;

-- ---------------------------------------------------------------------------
-- Events (instrumentation)
-- ---------------------------------------------------------------------------
-- Tous les events reçus, même ceux rejetés, pour la vue « Flux de données » du back-office.
CREATE TABLE event (
  id            TEXT PRIMARY KEY,                    -- uuid généré par le navigateur -> dédoublonnage
  type          TEXT NOT NULL,                       -- product_viewed, recommendation_dismissed...
  purpose       TEXT NOT NULL CHECK (purpose IN ('personalization', 'analytics')),
  villager_id   TEXT REFERENCES villager (id) ON DELETE CASCADE, -- NULL si visiteur non connecté
  session_id    TEXT NOT NULL,
  occurred_at   TIMESTAMPTZ NOT NULL,                -- heure côté navigateur
  received_at   TIMESTAMPTZ NOT NULL DEFAULT now(),  -- heure côté serveur
  payload       JSONB NOT NULL DEFAULT '{}',
  simulated     BOOLEAN NOT NULL DEFAULT false,      -- envoyé par le simulateur de trafic
  -- accepted : valide, en attente d'envoi à la reco ; sent : envoyé ;
  -- rejected : ne respecte pas le contrat ; failed : envoi à la reco en échec
  status        TEXT NOT NULL CHECK (status IN ('accepted', 'sent', 'rejected', 'failed')),
  reject_reason TEXT,
  attempts      INTEGER NOT NULL DEFAULT 0,
  last_error    TEXT,
  forwarded_at  TIMESTAMPTZ
);

CREATE INDEX event_status_idx ON event (status, received_at);
CREATE INDEX event_villager_idx ON event (villager_id, occurred_at DESC);
CREATE INDEX event_type_idx ON event (type, occurred_at DESC);
