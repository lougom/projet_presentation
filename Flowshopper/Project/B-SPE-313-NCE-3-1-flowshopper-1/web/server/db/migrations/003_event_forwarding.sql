-- Envoi des événements à la reco (issue #7) : prochaine tentative après un échec.
-- NULL : rien à envoyer (événement analytics, rejeté, déjà envoyé ou abandonné).
ALTER TABLE event ADD COLUMN next_attempt_at TIMESTAMPTZ;

-- Ce que la tâche d'envoi cherche toutes les 5 s : les événements à transmettre dont l'heure est venue
CREATE INDEX event_to_forward_idx ON event (next_attempt_at)
  WHERE status = 'accepted' AND purpose = 'personalization';
