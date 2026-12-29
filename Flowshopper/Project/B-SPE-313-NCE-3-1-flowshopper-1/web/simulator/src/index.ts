// Simulateur de trafic (issue #27) : npm run simulate -- --debit 30 --duree 60. Détails : SIMULATOR.md.
import { parseArgs } from 'node:util'
import { PROFILES, type ProfileName } from './profiles.ts'
import { simulate } from './simulate.ts'

const { values } = parseArgs({
  options: {
    site: { type: 'string', default: process.env.SITE_URL ?? 'http://localhost:3000' },
    debit: { type: 'string', default: '30' },
    duree: { type: 'string', default: '60' },
    profils: { type: 'string', default: Object.keys(PROFILES).join(',') },
    vitesse: { type: 'string', default: '0.1' },
  },
})

const profiles = values.profils.split(',').map((p) => p.trim()) as ProfileName[]
const unknown = profiles.filter((p) => !(p in PROFILES))
const rate = Number(values.debit)
const duration = Number(values.duree)
const speed = Number(values.vitesse)
if (unknown.length > 0 || !(rate > 0) || !(duration > 0) || !(speed >= 0)) {
  console.error(`Usage : npm run simulate -- --debit <visites par minute> --duree <secondes> --vitesse <0 à 1> --profils ${Object.keys(PROFILES).join(',')}`)
  if (unknown.length > 0) console.error(`Profils inconnus : ${unknown.join(', ')}`)
  process.exit(1)
}
const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  console.error('DATABASE_URL manque (fichier web/.env) : il sert à créer les comptes de test V-S0001…')
  process.exit(1)
}

console.log(`Simulation : ${rate} visites par minute pendant ${duration} s sur ${values.site} (${profiles.join(', ')})`)
const stats = await simulate({
  siteUrl: values.site,
  databaseUrl,
  rate,
  duration,
  profiles,
  speed,
  onProgress: (s) => process.stdout.write(`\r${s.sessions} visites terminées, ${s.requests} requêtes, ${s.errors} erreurs`),
})
console.log('\n' + JSON.stringify(stats.summary(), null, 2))
