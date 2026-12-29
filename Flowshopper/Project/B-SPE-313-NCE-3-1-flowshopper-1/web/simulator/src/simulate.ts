// Lancement : N visites par minute (le débit), réparties entre les profils selon leur fréquence de visite.
import { ensureAccounts } from './accounts.ts'
import { PROFILES, type Profile, type ProfileName, accountsOf } from './profiles.ts'
import { runSession } from './session.ts'
import { Stats } from './stats.ts'

export interface SimulateOptions {
  siteUrl: string
  databaseUrl: string
  // Visites lancées par minute
  rate: number
  // Durée du lancement en secondes ; les visites en cours finissent ensuite
  duration: number
  profiles: ProfileName[]
  speed: number
  onProgress?: (stats: Stats) => void
}

// Tirage d'un profil : « toutes les semaines » sort deux fois plus que « toutes les 2 semaines »
function weightedPick(profiles: Profile[]) {
  const total = profiles.reduce((sum, p) => sum + p.visitsPerWeek, 0)
  let draw = Math.random() * total
  for (const profile of profiles) {
    draw -= profile.visitsPerWeek
    if (draw <= 0) return profile
  }
  return profiles[profiles.length - 1]
}

export async function simulate(options: SimulateOptions) {
  await ensureAccounts(options.databaseUrl)
  const stats = new Stats()
  const profiles = options.profiles.map((name) => PROFILES[name])
  // Un compte ne fait qu'une visite à la fois : deux visites ne se partagent pas un panier
  const busy = new Set<string>()
  const running = new Set<Promise<void>>()
  const interval = 60_000 / options.rate
  const end = Date.now() + options.duration * 1000

  while (Date.now() < end) {
    const profile = weightedPick(profiles)
    const villagerId = accountsOf(profile).find((id) => !busy.has(id))
    if (villagerId) {
      busy.add(villagerId)
      const session = runSession(profile, villagerId, { siteUrl: options.siteUrl, stats, speed: options.speed })
        .catch(() => undefined)
        .finally(() => {
          busy.delete(villagerId)
          running.delete(session)
          options.onProgress?.(stats)
        })
      running.add(session)
    }
    await new Promise((resolve) => setTimeout(resolve, Math.min(interval, Math.max(0, end - Date.now()))))
  }
  await Promise.all(running)
  return stats
}
