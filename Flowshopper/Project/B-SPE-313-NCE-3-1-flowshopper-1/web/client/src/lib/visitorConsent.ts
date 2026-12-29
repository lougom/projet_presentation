// Choix d'un visiteur non connecté pour les statistiques (issue #21, contrat section 4).
// Gardé dans un cookie que le serveur revérifie à chaque lot d'événements : sans « analytics=1 », rien n'est gardé.
// Un visiteur n'a jamais de personnalisation : il n'a pas de compte.
const COOKIE = 'fs_consent'
// On redemande au bout de 6 mois (recommandation de la CNIL)
const MAX_AGE_S = 180 * 24 * 3600

/** true / false : choix fait ; null : pas encore choisi (le bandeau s'affiche) */
export function readVisitorAnalytics(): boolean | null {
  const entry = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`))
  if (!entry) return null
  return entry.slice(COOKIE.length + 1) === 'analytics=1'
}

export function writeVisitorAnalytics(granted: boolean) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${COOKIE}=analytics=${granted ? 1 : 0}; Max-Age=${MAX_AGE_S}; Path=/; SameSite=Lax${secure}`
}
