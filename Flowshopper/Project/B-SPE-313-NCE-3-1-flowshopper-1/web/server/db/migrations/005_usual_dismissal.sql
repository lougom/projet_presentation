-- « Vos produits habituels » (issue #19) : une suggestion habituelle ignorée ne disparaît que de cette liste,
-- pas des produits populaires.
ALTER TABLE suggestion_dismissal DROP CONSTRAINT suggestion_dismissal_feature_check;
ALTER TABLE suggestion_dismissal ADD CONSTRAINT suggestion_dismissal_feature_check
  CHECK (feature IN ('trending', 'usual', 'dont_forget', 'similar', 'for_you', 'cold_start'));
