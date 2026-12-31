
UPDATE subscriptions

SET name = 'Premium++' WHERE id =(SELECT COUNT(id) FROM subscriptions );