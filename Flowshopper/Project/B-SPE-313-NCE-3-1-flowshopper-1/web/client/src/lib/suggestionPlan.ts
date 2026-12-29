// Quelles suggestions montrer sur l'accueil du catalogue (issue #20) : un nouveau villageois n'a pas d'historique,
// il voit d'abord le cold start (à partir de ce qu'il a déclaré), puis les autres listes à mesure que ses commandes arrivent.

/** En dessous de ce nombre de commandes, le cold start reste affiché (à aligner avec la reco, contrat section 5) */
export const COLD_START_ORDERS = 3

export type SuggestionPlan = {
  coldStart: boolean
  dontForget: boolean
  usual: boolean
  forYou: boolean
}

export function suggestionPlan(orderCount: number | null, personalized: boolean): SuggestionPlan {
  // Visiteur : seulement les produits populaires (toujours affichés à part)
  if (orderCount === null) return { coldStart: false, dontForget: false, usual: false, forYou: false }
  const newcomer = orderCount < COLD_START_ORDERS
  return {
    coldStart: newcomer,
    // « Vos produits habituels » dès la première commande ; les listes qui demandent un vrai historique ensuite
    usual: personalized && orderCount > 0,
    dontForget: personalized && !newcomer,
    forYou: personalized && !newcomer,
  }
}
