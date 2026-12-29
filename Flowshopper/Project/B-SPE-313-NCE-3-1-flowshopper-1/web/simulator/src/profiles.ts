// Profils du simulateur de trafic : CONTRACT.md, section 3, « Profils du simulateur de trafic ».
// Valeurs de départ calées sur l'historique fourni ; ce sont des réglages, pas des mesures.

export type ProfileName = 'tortimer' | 'blathers' | 'gulliver' | 'resetti' | 'new_villager' | 'no_consent';

export interface Profile {
  name: ProfileName
  // Comptes de test V-S0001… : une tranche par profil, jamais un villageois de l'historique
  firstAccount: number
  // Visites par semaine : « toutes les semaines » pèse deux fois plus que « toutes les 2 semaines »
  visitsPerWeek: number
  productsPerOrder: [number, number]
  // Secondes passées par page, avant le facteur --vitesse
  secondsPerPage: [number, number]
  consents: { personalization: boolean; analytics: boolean }
  // Part des suggestions affichées qu'il ajoute, et qu'il ignore
  addsSuggestions: number
  dismissesSuggestions: number
  preferences?: { diets?: string[]; allergens?: string[]; favoriteCategories?: string[]; suggestionCount?: 3 | 5 }
  display?: { textSize: 125 | 150 | 200; highContrast: boolean }
}

export const ACCOUNTS_PER_PROFILE = 10

export const PROFILES: Record<ProfileName, Profile> = {
  // Lit la raison, ajoute peu, ignore souvent ; peu de pages, beaucoup de temps par page ; saute le premier passage
  tortimer: {
    name: 'tortimer', firstAccount: 1, visitsPerWeek: 0.5, productsPerOrder: [10, 15], secondsPerPage: [20, 60],
    consents: { personalization: true, analytics: true }, addsSuggestions: 0.15, dismissesSuggestions: 0.5,
  },
  // Ajoute ses produits habituels ; clavier, grand texte et fort contraste ; rayons favoris
  blathers: {
    name: 'blathers', firstAccount: 11, visitsPerWeek: 0.5, productsPerOrder: [15, 20], secondsPerPage: [10, 30],
    consents: { personalization: true, analytics: true }, addsSuggestions: 0.6, dismissesSuggestions: 0.05,
    preferences: { favoriteCategories: ['Bakery', 'Dairy & Eggs', 'Fruits & Vegetables'] },
    display: { textSize: 150, highContrast: true },
  },
  // « Refaire mon panier habituel » et « N'oubliez pas… » ; accueil puis panier
  gulliver: {
    name: 'gulliver', firstAccount: 21, visitsPerWeek: 1, productsPerOrder: [15, 20], secondsPerPage: [3, 10],
    consents: { personalization: true, analytics: true }, addsSuggestions: 0.8, dismissesSuggestions: 0.05,
  },
  // Ajoute depuis l'accueil, ignore le reste ; visite très courte ; listes de 3 suggestions
  resetti: {
    name: 'resetti', firstAccount: 31, visitsPerWeek: 1, productsPerOrder: [5, 10], secondsPerPage: [1, 4],
    consents: { personalization: true, analytics: true }, addsSuggestions: 0.9, dismissesSuggestions: 0,
    preferences: { suggestionCount: 3 },
  },
  // Première visite : premier passage complet (régime et allergie), suggestions de démarrage, puis recherche
  new_villager: {
    name: 'new_villager', firstAccount: 41, visitsPerWeek: 0.5, productsPerOrder: [7, 12], secondsPerPage: [5, 20],
    consents: { personalization: true, analytics: true }, addsSuggestions: 0.4, dismissesSuggestions: 0.1,
    preferences: { diets: ['vegetarian'], allergens: ['nuts'] },
  },
  // Refuse personnalisation et statistiques : aucun événement envoyé ; recherche et catalogue
  no_consent: {
    name: 'no_consent', firstAccount: 51, visitsPerWeek: 0.5, productsPerOrder: [15, 20], secondsPerPage: [5, 15],
    consents: { personalization: false, analytics: false }, addsSuggestions: 0.3, dismissesSuggestions: 0,
  },
}

export const accountId = (n: number) => `V-S${String(n).padStart(4, '0')}`

/** Comptes de test d'un profil : V-S0001 à V-S0010 pour tortimer, etc. */
export const accountsOf = (profile: Profile) =>
  Array.from({ length: ACCOUNTS_PER_PROFILE }, (_, i) => accountId(profile.firstAccount + i))
