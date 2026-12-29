// Noms lisibles des événements du contrat (section 4), pour le back-office (#27, #30)
export const TYPE_NAMES: Record<string, string> = {
  page_viewed: 'Pages vues',
  product_viewed: 'Fiches produit',
  search_performed: 'Recherches',
  search_result_clicked: 'Résultats ouverts',
  cart_item_added: 'Ajouts au panier',
  cart_item_removed: 'Retraits du panier',
  recommendation_shown: 'Suggestions affichées',
  recommendation_clicked: 'Suggestions ouvertes',
  recommendation_added: 'Suggestions ajoutées',
  recommendation_dismissed: 'Suggestions ignorées',
  recommendation_dismissed_stat: 'Suggestions ignorées (statistique)',
  feature_used: 'Fonctions utilisées',
  order_paid: 'Commandes payées',
}

// Raisons de rejet d'un événement (contrat, section 4), en clair pour le back-office (#30, #33)
export const REJECT_REASONS: Record<string, string> = {
  invalid_schema: 'format invalide',
  unknown_type: 'type inconnu',
  unknown_product: 'produit inconnu',
  unknown_villager: 'villageois inconnu',
  consent_missing: 'sans consentement',
  too_old: 'trop ancien',
  consent_withdrawn: 'consentement retiré',
}
