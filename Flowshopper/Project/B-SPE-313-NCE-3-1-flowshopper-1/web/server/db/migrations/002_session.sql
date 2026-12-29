-- Sessions de connexion (issue #6) : villageois et équipe de Nook.
-- Le navigateur garde un jeton aléatoire dans un cookie httpOnly ; la base ne stocke que son
-- empreinte SHA-256, pour qu'une fuite de la table ne permette pas de se faire passer pour quelqu'un.
CREATE TABLE session (
  id          TEXT PRIMARY KEY,                    -- SHA-256 du jeton, en hexadécimal
  kind        TEXT NOT NULL CHECK (kind IN ('villager', 'staff')),
  villager_id TEXT REFERENCES villager (id) ON DELETE CASCADE, -- effacer un villageois coupe ses sessions
  staff_id    TEXT REFERENCES staff (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL,
  CHECK (
    (kind = 'villager' AND villager_id IS NOT NULL AND staff_id IS NULL)
    OR (kind = 'staff' AND staff_id IS NOT NULL AND villager_id IS NULL)
  )
);

CREATE INDEX session_expires_idx ON session (expires_at);
